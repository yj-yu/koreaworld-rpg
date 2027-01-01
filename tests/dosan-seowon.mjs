import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';
import fs from 'node:fs';
await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
import assert from 'node:assert/strict';
import {Ray, Vector3} from 'three';
import {validateBytes} from 'gltf-validator';

const file='public/models/heroes/palace-kr-dosanseowon.glb';
const bytes=fs.readFileSync(file);
assert.ok(bytes.length<=190000);
const report=await validateBytes(bytes,{externalResourceFunction:async uri=>fs.readFileSync('public/models/heroes/'+uri)});
assert.equal(report.issues.numErrors+report.issues.numWarnings,0,JSON.stringify(report.issues.messages.slice(0,5)));
const root=(await io.read(file)).getRoot();
assert.deepEqual(root.listTextures().map(t=>t.getURI()),['tex/palace-atlas.jpg','tex/palace-giwa.jpg']);
const draws=root.listMeshes().flatMap(m=>m.listPrimitives());
assert.equal(draws.length,2);
assert.ok(draws.reduce((n,p)=>n+p.getIndices().getCount()/3,0)<=11000);
const node=root.listNodes().find(n=>n.getMesh()?.listPrimitives()[0].getMaterial().getName()==='Palace_Atlas.004');
const mesh=node.getMesh().listPrimitives()[0],position=mesh.getAttribute('POSITION');
const offset=node.getTranslation(),scale=node.getScale();
for(let i=0;i<3;i++){
  assert.ok(Math.abs(offset[i]-[.689916,4.931781,.301302][i])<.000001);
  assert.ok(Math.abs(scale[i]-51.033022)<.000001);
}
const vertices=Array.from({length:position.getCount()},(_,i)=>
  new Vector3(...position.getElement(i,[]).map((v,k)=>offset[k]+v*scale[k])));
const indices=mesh.getIndices().getArray();
// Probe the actual surfaces along the local depth axis, including backfaces.
function depth(x,z,a,u,y,v){
  const c=Math.cos(a),s=Math.sin(a);
  const origin=new Vector3(x+u*c-v*s,y,z+u*s+v*c);
  const ray=new Ray(origin,new Vector3(s,0,-c)),hit=new Vector3();
  let d=Infinity;
  for(let i=0;i<indices.length;i+=3){
    if(ray.intersectTriangle(vertices[indices[i]],vertices[indices[i+1]],vertices[indices[i+2]],false,hit))
      d=Math.min(d,hit.distanceTo(origin));
  }
  return d;
}
const hall=(x,y)=>depth(6.48,-21.96,.071,x,y,3.5);
assert.ok(hall(-3.62,6)<1);
for(const x of [-1.12,1.34,3.82])assert.ok(Math.abs(hall(x,6)-6.09)<.01);
assert.ok(Math.abs(hall(1.23,7.3)-.485)<.003);
for(const [x,z,floor] of [[11.73,-1.59,4.22],[-2.25,-2.53,1.29]]){
  const probe=u=>depth(x,z,.075,u,floor-.68,1.8);
  for(const u of [-2.14,0,2.14])assert.ok(Math.abs(probe(u)-.498)<.01);
  for(const u of [-1,1])assert.ok(probe(u)>3.4);
}
console.log('[PASS] Dosan Seowon hall openings, tablet, both library frames and mesh budgets');
