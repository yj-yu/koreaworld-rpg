// Offline extract. Pass survey-3d from the data-hdmap branch. An A4
// footway is a polygon. Keep profiles in game metres and use the local
// ground at draw time. Absolute survey heights have an unverified datum.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';

const root=process.argv[2];
assert.ok(root && !root.startsWith('-'),'node scripts/build-sejong-kerbs.mjs /path/to/survey-3d [--write]');
const {format,origin,layers,tiles,source,licence}=JSON.parse(fs.readFileSync(join(root,'index.json')));
assert.equal(format,'KO-OP survey 1');
assert.deepEqual(origin,JSON.parse(fs.readFileSync('public/chunks/manifest.json')).origin);
assert.deepEqual(layers.A4.fields.slice(0,3),['id','subtype','name']);
// A4 is indexed by the owner of the entire polygon. The east pavement
// at Gwanghwamun gate belongs to the adjacent survey tile.
const surfaces=new Map(),hashes={};
function rows(tile) {
  const file=fs.readFileSync(join(root,'tiles',tile+'.jsonl.gz'));
  const hash=createHash('sha256').update(file).digest('hex');
  assert.equal(hash,tiles[tile].sha256);
  hashes[tile]=hash;
  return gunzipSync(file).toString().split('\n');
}
const wanted=new Set(['A423BF057003','A423BF057002','A424AH100002','A423BF057009',
  'A423BF057010','A423BF057011','A423BF057007','A423BF057008']);
for(const tile of ['-1_-1','0_-1'])for(const row of rows(tile)) {
  if(!row.startsWith('["A4",'))continue;
  const [,,bounds,flags,[id,type,name,,,,,,date],parts]=JSON.parse(row);
  if(!wanted.has(id))continue;
  assert.equal(tile,id==='A423BF057007'?'0_-1':'-1_-1');
  assert.ok(!flags && type==='3' && name==='보도' && parts.length===1 && parts[0].length===1);
  const p=parts[0][0],ring=[];
  for(let i=0,x=0,z=0,h=0;i<p.length;i+=3) {
    x+=p[i];z+=p[i+1];h+=p[i+2];
    assert.ok(x>=bounds[0] && x<=bounds[2] && z>=bounds[1] && z<=bounds[3]);
    assert.ok(h>2900 && h<3500);
    ring.push([x/100,z/100]);
  }
  assert.deepEqual(ring[0],ring.at(-1));
  assert.ok(!surfaces.has(id));
  surfaces.set(id,{id,date,ring});
}

const {min,max,abs,round}=Math;
function slice(ring,s,axis) {
  const offsets=[];
  for(let i=1;i<ring.length;i++) {
    const a=ring[i-1],b=ring[i],u=a[axis],v=b[axis];
    if((u>s)===(v>s))continue;
    offsets.push(a[1-axis]+(b[1-axis]-a[1-axis])*(s-u)/(v-u));
  }
  assert.ok(offsets.length>=2);
  return [min(...offsets),max(...offsets)].map(x=>round(x*100)/100);
}

// Sample the edge facing traffic every 50 cm, retaining every turn
// that would displace a sample by more than 10 cm.
function verge(key,side,start,end) {
  const {id,date,ring}=surfaces.get(key);
  const edge=z=>slice(ring,z,1)[side];
  function fit(a,b) {
    const x=edge(a),y=edge(b);
    let d=.1,k;
    for(let z=a+.5;z<b;z+=.5) {
      const h=abs(edge(z)-x-(y-x)*(z-a)/(b-a));
      if(h>d){d=h;k=z;}
    }
    return k?[...fit(a,k),...fit(k,b)]:[[a,x]];
  }
  return {id,date,profile:[...fit(start,end),[end,edge(end)]]};
}
const pavement=verge('A423BF057003',1,-735,-436);
// Keep the two eastern walks separate across the side road. The
// fourth lane emerges from a recess between -494 and -520 m.
const east=[verge('A423BF057010',0,-559,-438),verge('A423BF057011',0,-679,-578)];
// Both kerbs flare before the paired crossings opposite the square.
// The eastern edge turns into the side road. Stop at the last measured
// corner vertex, before the building-facing side of the polygon.
const north={west:verge(pavement.id,1,-925,-717),east:verge('A423BF057009',0,-861,-785)};
const rim=surfaces.get(north.east.id).ring;
const first=rim.findIndex(([x,z])=>x===-61.44 && z===-852.3);
const last=rim.findIndex(([x,z])=>x===-53.13 && z===-861.59);
assert.ok(first>0 && last>first);
north.east.corner=rim.slice(first,last+1);
assert.equal(north.east.corner.length,17);
assert.ok(north.east.corner.every(([x,z],i)=>!i ||
  x>rim[first+i-1][0] && z<rim[first+i-1][1]));
// The turn onto Jong-ro has two independently trimmed ends in the
// game. Keep the complete set of A4 kerb vertices between the trims.
const turn=surfaces.get(east[0].id).ring;
const start=turn.findIndex(([x,z])=>x===-52.82 && z===-428.28);
const end=turn.findIndex(([x,z])=>x===-60.45 && z===-443.41);
assert.ok(start>=2 && end>start);
const corner=turn.slice(start,end+1).reverse();
assert.deepEqual(corner[0],[-60.45,-443.41]);
assert.deepEqual(corner.at(-1),[-52.82,-428.28]);
assert.ok(corner.every(([x,z],i)=>!i || Math.hypot(x-corner[i-1][0],z-corner[i-1][1])<2.1));
east[0].corner=corner;
// The adjoining ramp is wider at the far end. Rejoin the existing
// kerb beyond the A4 endpoint instead of extrapolating its curve.
east[0].returnEdge=turn.slice(start-2,start+1).reverse();
assert.deepEqual(east[0].returnEdge.at(-1),[-48.66,-427.78]);
// The narrow refuges are monotone in X. Include edge samples on
// both sides of each crossing to lower the walking strip at the kerb.
function refuge(key,walk) {
  const {id,date,ring}=surfaces.get(key);
  const xs=ring.map(p=>p[0]),lo=min(...xs),hi=max(...xs);
  const stops=new Set([lo+.02,hi-.02,...walk,...xs.filter(x=>x-lo>.025 && hi-x>.025)]);
  const profile=[...stops].sort((a,b)=>a-b).map(x=>[round(x*100)/100,...slice(ring,x,0)]);
  return {id,date,profile};
}
const islands=[refuge('A423BF057002',[-103,-102,-93.5,-92.5]),
  refuge('A424AH100002',[-62.5,-61.8,-54,-53])];
const gate={east:verge('A423BF057007',0,-951,-885),
  island:refuge('A423BF057008',[-59.8,-58.8,-54.5,-53.5])};
const wall=surfaces.get(gate.east.id).ring;
const near=wall.findIndex(([x,z])=>x===-61.84 && z===-884.97);
const far=wall.findIndex(([x,z])=>x===-50.31 && z===-880.68);
assert.equal(near-far,14);
gate.east.corner=wall.slice(far,near+1).reverse();
const target='data/ngii/sejong-kerbs.json';
const data=JSON.stringify({source,licence,hashes,pavement,east,islands,north,gate},null,2)
  .replace(/\[\s*[-.0-9]+(?:,\s*[-.0-9]+)*\s*\]/g,s=>s.replace(/\s+/g,''))+'\n';
if(process.argv.includes('--write'))fs.writeFileSync(target,data);
else assert.equal(fs.readFileSync(target,'utf8'),data);
console.log('Checked plaza boundary, four east footways and three A4 pedestrian refuges');
