import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {Matrix4,Ray,Vector3} from 'three';
import {latLonToXZ,sampleDemPoints} from "../scripts/lib/heritage-park-kit.mjs";
const id='buyeo-neungsanri-tombs';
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
assert.ok(Math.hypot(east+2987.17,south-142931.19)<1);
const crowns=[[-38,8],[-3,7],[29,0],[-37,-19],[-1,-35],[21,-38],[1.5,-94]];
const path=Array.from({length:46},(_,i)=>[i*2-49,20.6-(i*2-49)*.071]);
const samples=sampleDemPoints([...crowns,...path].map(([x,z])=>[east+x,south+z]));
const top=(x,z)=>40-cast(new Vector3(x,40,z),new Vector3(x,-20,z));
assert.equal(meta.coll.length,7);
for(const [i,[x,z]] of crowns.entries()){
  const peak=top(x,z),rise=peak+world.landmarkDemY[id]-samples[i];
  assert.ok(rise>2.5&&rise<5,'mound '+i+' rise '+rise);
  assert.ok(top(x+5,z)<peak-.45&&top(x-5,z)<peak-.45);
  assert.ok(meta.coll.some(([l,r,n,s,h])=>l<x&&r>x&&n<z&&s>z&&Math.abs(h-peak)<.04));
}
for(const [i,[x,z]] of path.entries()){
  const gap=top(x,z)+world.landmarkDemY[id]-samples[crowns.length+i];
  assert.ok(gap>0&&gap<.4,'paving at '+x+' gap '+gap);
  assert.ok(!meta.coll.some(([l,r,n,s])=>l<x&&r>x&&n<z+1.5&&s>z-1.5));
}
console.log('[PASS] Buyeo Royal Tombs, seven crowns and 92 m visitor path');
