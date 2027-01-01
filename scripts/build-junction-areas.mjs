// Extract the four curved safety areas facing the Gangnam Station
// junction. Only use B2 531 markings with type 111 (single yellow).
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';

const root=process.argv[2];
assert.ok(root && !root.startsWith('-'),'node scripts/build-junction-areas.mjs /path/to/survey-3d [--write]');
const {format,cellCm,origin,layers,tiles,source,licence}=JSON.parse(fs.readFileSync(join(root,'index.json')));
assert.equal(format,'KO-OP survey 1');
assert.equal(cellCm,400000);
assert.deepEqual(origin,JSON.parse(fs.readFileSync('public/chunks/manifest.json')).origin);
assert.deepEqual(layers.B2.fields.slice(0,3),['id','kind','type']);
assert.deepEqual(layers.A2.fields.slice(8,11),['roadtype','roadno','linktype']);
const file=fs.readFileSync(join(root,'tiles','1_1.jsonl.gz'));
const sha256=createHash('sha256').update(file).digest('hex');
assert.equal(sha256,tiles['1_1'].sha256);

const {hypot,abs,max,min,round}=Math;
const cm=x=>round(100*x)/100;
const dist=([x,z],[a,b])=>hypot(x-a,z-b);
const parts=new Map(),traffic=[];
function decode(path) {
  const points=[];
  for(let i=0,x=0,z=0,h=0;i<path.length;i+=3) {
    x+=path[i];z+=path[i+1];h+=path[i+2];
    points.push([x/100,z/100,h/100]);
  }
  return points;
}
for(const line of gunzipSync(file).toString().split('\n')) {
  if(!line.startsWith('["B2",') && !line.startsWith('["A2",'))continue;
  const [k,id,[x,z,X,Z],flags,p,rings]=JSON.parse(line);
  if(flags&7 || x>447700 || X<427700 || z>770500 || Z<750500)continue;
  if(k==='B2' && p[1]==='531' && p[2]==='111' && rings.length===1) {
    parts.set(id,decode(rings[0]));
  }
  if(k==='A2' && p[8]==='1' && (p[10]==='1' || p[10]==='6')) {
    for(const path of rings) {
      const pts=decode(path);
      for(let i=1;i<pts.length;i++)traffic.push([pts[i-1],pts[i]]);
    }
  }
}
assert.ok(traffic.length>40);

// A corner is bounded by two straight arms and a surveyed arc.
// Gaps in the 531 chain near a stop bar are short. Intersect the fitted
// straight arms only within those gaps and never extend the outer arc.
function arm(a,ids) {
  const pts=[a];
  for(const id of ids) {
    const p=parts.get(id);
    assert.ok(p,'B2 '+id);
    const last=pts.at(-1),q=dist(last,p[0])<dist(last,p.at(-1))?p:p.slice().reverse();
    assert.ok(dist(q[0],last)<1.1 && abs(last[2]-q[0][2])<.18);
    pts.push(...q);
  }
  return pts;
}
function fit(outer,left,right) {
  const arc=parts.get(outer),a=arc[0],b=arc.at(-1);
  const l=arm(a,left),r=arm(b,right),L=l.at(-1),R=r.at(-1);
  const u=L[0]-a[0],v=L[1]-a[1],U=R[0]-b[0],V=R[1]-b[1],det=u*V-v*U;
  assert.ok(abs(det)>.97*hypot(u,v)*hypot(U,V));
  const t=((b[0]-a[0])*V-(b[1]-a[1])*U)/det;
  const c=[a[0]+u*t,a[1]+v*t];
  assert.ok(dist(L,c)<2.3 && dist(R,c)<2.3 && abs(L[2]-R[2])<.4);
  for(const [p,x,z] of [[l,u,v],[r,U,V]])for(const [X,Z] of p)
    assert.ok(abs((X-c[0])*z-(Z-c[1])*x)/hypot(x,z)<.35);
  // Sample each segment at 50 cm or closer. The surface datum may
  // differ from game terrain. Compare heights within the source only.
  for(const path of [l,r,arc])for(let i=1;i<path.length;i++) {
    const A=path[i-1],B=path[i],n=max(1,Math.ceil(dist(A,B)*2));
    for(let j=0;j<=n;j++) {
      const [x,z,h]=A.map((v,k)=>v+(B[k]-v)*j/n);
      let best=Infinity;
      for(const [[a,b,H],[X,Z,Y]] of traffic) {
        const dx=X-a,dz=Z-b;
        const t=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
        if(abs(h-H-t*(Y-H))>.65)continue;
        best=min(best,hypot(x-a-t*dx,z-b-t*dz));
      }
      assert.ok(best>1.25 && best<6,'lane clearance '+[outer,x,z,best]);
    }
  }
  return {outer,left,right,corner:c.map(cm),curve:arc.map(([x,z])=>[x,z])};
}
const areas=[
  fit(2214900,[2216221,2216222],[2216513]),
  fit(2215025,[2216016,2216493,2216014],[2216505,2216504]),
  fit(2215030,[2216258,2216259],[2216017,2216015]),
  fit(2215022,[2216510,2216511,2216509],[2216246,2216245])
];
const data=JSON.stringify({source,licence,sha256,areas},null,2)
  .replace(/\[\s*[-.0-9]+(?:,\s*[-.0-9]+)*\s*\]/g,s=>s.replace(/\s+/g,''))+'\n';
const target='data/ngii/gangnam-safety.json';
if(process.argv.includes('--write'))fs.writeFileSync(target,data);
else assert.equal(fs.readFileSync(target,'utf8'),data);
console.log('Checked four B2 safety areas and their A2 clearances');
