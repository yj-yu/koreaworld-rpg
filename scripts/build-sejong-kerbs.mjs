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
const file=fs.readFileSync(join(root,'tiles','-1_-1.jsonl.gz'));
const sha256=createHash('sha256').update(file).digest('hex');
assert.equal(sha256,tiles['-1_-1'].sha256);
const surfaces=new Map();
for(const row of gunzipSync(file).toString().split('\n')) {
  if(!row.startsWith('["A4",'))continue;
  const [,,bounds,flags,[id,type,name,,,,,,date],parts]=JSON.parse(row);
  if(!['A423BF057003','A423BF057002','A424AH100002'].includes(id))continue;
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

// East boundary facing Sejong-daero. Limit the fit to the part where
// the square overlaps the model road. Sample at 50 cm and keep every
// bend that would displace a sample by more than 10 cm.
const {id,date,ring}=surfaces.get('A423BF057003');
const edge=z=>slice(ring,z,1)[1];
function verge(a,b) {
  const x=edge(a),y=edge(b);
  let d=.1,k;
  for(let z=a+.5;z<b;z+=.5) {
    const h=abs(edge(z)-x-(y-x)*(z-a)/(b-a));
    if(h>d){d=h;k=z;}
  }
  return k?[...verge(a,k),...verge(k,b)]:[[a,x]];
}
const pavement={id,date,profile:[...verge(-735,-436),[-436,edge(-436)]]};
// The two narrow refuges are monotone in X. Include edge samples on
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
const target='data/ngii/sejong-kerbs.json';
const data=JSON.stringify({source,licence,sha256,pavement,islands},null,2)
  .replace(/\[\s*[-.0-9]+(?:,\s*[-.0-9]+)*\s*\]/g,s=>s.replace(/\s+/g,''))+'\n';
if(process.argv.includes('--write'))fs.writeFileSync(target,data);
else assert.equal(fs.readFileSync(target,'utf8'),data);
console.log('Checked plaza boundary and two A4 pedestrian refuges');
