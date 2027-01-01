import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {Matrix4,Ray,Vector3} from 'three';
import {latLonToXZ,sampleDemPoints} from "../scripts/lib/heritage-park-kit.mjs";
const id='buyeo-naseong-east-gate';
const read=key=>JSON.parse(readFileSync('public/'+key+'.json'));
const world=read('data/world-static'),hero=world.heroLandmarks.find(e=>e.id===id);
const meta=read('data/landmarks-meta').meta.find(e=>e.id===id);
assert.ok(meta.emissiveNight>0);
const doc=await new NodeIO().registerExtensions(ALL_EXTENSIONS).readBinary(readFileSync("public/"+meta.glb));
const tris=[];
for(const node of doc.getRoot().listNodes()){
  const matrix=new Matrix4().fromArray(node.getWorldMatrix());
  for(const p of node.getMesh()?.listPrimitives()||[]){
    const idx=p.getIndices(),pos=p.getAttribute('POSITION');
    const vertex=i=>new Vector3().fromArray(pos.getElement(idx.getScalar(i),[])).applyMatrix4(matrix);
    for(let i=0;i<idx.getCount();i+=3)tris.push([vertex(i),vertex(i+1),vertex(i+2)]);
  }
}
function cast(from,to){
  const ray=new Ray(from,to.clone().sub(from).normalize()),hit=new Vector3();
  let distance=Infinity;
  for(const [a,b,c] of tris)if(ray.intersectTriangle(a,b,c,false,hit))distance=Math.min(distance,from.distanceTo(hit));
  return distance;
}
const [east,south]=latLonToXZ(hero.lat,hero.lon);
assert.ok(Math.hypot(east+3305.5,south-142995.7)<1);
const top=(x,z)=>30-cast(new Vector3(x,30,z),new Vector3(x,-20,z));
const path=Array.from({length:31},(_,i)=>[i-17,0]);
const crests=meta.coll.map(([l,r,n,s])=>[(l+r)/2,(n+s)/2]);
const samples=sampleDemPoints([...path,...crests].map(([x,z])=>[east+x,south+z]));
assert.equal(meta.coll.length,26);
for(const [i,[x,z]] of path.entries()){
  const gap=top(x,z)+world.landmarkDemY[id]-samples[i];
  assert.ok(gap>-.02&&gap<.22,'path height at '+x+' is '+gap);
}
for(const [i,[x,z]] of crests.entries()){
  const [l,r,n,s,h]=meta.coll[i];
  assert.ok(s<=-3 || n>=3,'keep access open');
  assert.ok(r-l>9&&r-l<10&&s-n===4);
  const crest=top(x,z);
  assert.ok(Math.abs(crest-h)<.19,'bank top '+[z,crest,h]);
  const rise=crest+world.landmarkDemY[id]-samples[i+path.length];
  assert.ok(rise>1.1&&rise<3.8,'rise '+[z,rise]);
  // The exposed stone should meet the east side of the collision strip.
  const y=h-2.5;
  const face=r+2-cast(new Vector3(r+2,y,z),new Vector3(l,y,z));
  assert.ok(Math.abs(face-r)<.66,'wall face '+[z,face,r]);
}
assert.ok(crests[0][0]>crests[12][0]+8 && crests.at(-1)[0]>crests[13][0]+8);
const glow=doc.getRoot().listMaterials().find(m=>m.getName().endsWith('_glow'));
assert.ok(glow.getEmissiveFactor()[0]>glow.getEmissiveFactor()[2]);
console.log('[PASS] Buyeo Naseong, two 52 m banks and a 6 m opening');
