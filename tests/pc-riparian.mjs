// Vertical datum, winding, tile origin and exclusion checks for bank art.
import assert from 'node:assert/strict';
import {Document} from '@gltf-transform/core';
import {bankInstances} from '../tools/pc/world/riparian.mjs';
import {bankGroups,bankModel} from '../tools/pc/world/bank-art.mjs';
import {readModel} from '../tools/pc/gltf.mjs';
import {encodeMesh} from '../tools/pc/ue-mesh.mjs';

function landscape(kind='river',reverse=false,obstacles=false) {
  const doc=new Document(),scene=doc.createScene(),buffer=doc.createBuffer();
  scene.setExtras({tile:[138,192],anchor:[138000,0,192000],shore:{origin:[502,0,527]}});
  function quad(name,x,z,w,d,slope,uv,channel='TEXCOORD_0') {
    const a=(type,data)=>doc.createAccessor().setBuffer(buffer).setType(type).setArray(data);
    const points=[x,12-slope,z,x+w,12+slope,z,x+w,12+slope,z+d,x,12-slope,z+d];
    const prim=doc.createPrimitive().setAttribute('POSITION',a('VEC3',new Float32Array(points)))
      .setIndices(a('SCALAR',new Uint16Array(reverse?[1,2,0,2,3,0]:[0,2,1,0,3,2])));
    if (uv) prim.setAttribute(channel,a('VEC2',new Float32Array(uv)));
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
  }
  const m=kind==='mixed'?0:1;
  const valid=[2,1,-2,1,-2,1,2,1];
  quad('terrain',400,10,200,980,2,kind==='sea'?valid:undefined,'TEXCOORD_1');
  if (kind==='river' || kind==='mixed') quad('water',400,10,200,980,0,[2,m,-2,m,-2,m,2,m]);
  if (obstacles) {
    quad('road_bridge',452,100,120,50,0);
    quad('wall_shop',497,230,12,160,0);
    quad('glass_frame',499,810,10,110,0);
  }
  return scene;
}
const land=landscape(),assets=new Set(['nature/silvergrass','nature/sedge','nature/willow','nature/gravel']);
assert.deepEqual(bankInstances(landscape('none')),[]);
assert.deepEqual(bankInstances(landscape('mixed')),[]);
const baseline=bankInstances(land);
assert.deepEqual(bankInstances(land),baseline);
assert.ok(baseline.length>450 && baseline.length<=2048);
assert.deepEqual(new Set(baseline.map(r=>r.asset)),assets);
for (const reverse of [false,true]) {
  const existing=[{id:'test',location:[-65800,50200,1230]}],saved=structuredClone(existing);
  const sample=bankInstances(landscape('river',reverse,true),existing);
  assert.deepEqual(existing,saved);
  assert.ok(sample.length>100 && sample.length<baseline.length);
  for (const {asset,location:[north,east,up],scale,yaw} of sample) {
    const x=east*.01,z=-north*.01;
    assert.ok(assets.has(asset) && x>499.7 && x<508 && z>=0 && z<1000);
    assert.ok(scale.every(k=>k>0 && k<2.4) && yaw>=0 && yaw<=360);
    const sink=(asset==='nature/gravel'?.052:.025)*scale[0];
    assert.ok(Math.abs(12+(x-500)*.02-sink-up*.01)<.001);
    for (const [a,b] of [[100,150],[230,390],[810,920],[523,531],[654,662]]) assert.ok(z<a || z>b);
  }
}
const coastal=bankInstances(landscape('sea'));
assert.ok(coastal.length>0 && coastal.every(r=>!['nature/silvergrass','nature/willow'].includes(r.asset)));
const hashes=new Set();
const groups=await bankGroups(async(id,tier,entry,kind,bytes)=>{
  assert.equal(tier,'base');
  assert.equal(kind,'map');
  assert.deepEqual(bytes,await bankModel(id.split('/')[1]));
  hashes.add(entry.sha256);
  const doc=await readModel(bytes,id),node=doc.getRoot().listScenes()[0].listChildren()[0];
  const prim=node.getMesh().listPrimitives()[0],mesh=encodeMesh(node,prim);
  assert.equal(mesh.toString('ascii',0,4),'KWM1');
  for (const channel of ['POSITION','NORMAL','COLOR_0','TEXCOORD_0','TEXCOORD_1'])
    assert.ok(prim.getAttribute(channel).getArray().every(Number.isFinite));
  return {tier};
});
assert.equal(hashes.size,4);
assert.deepEqual(new Set(groups.map(g=>g.id)),assets);
console.log('[PASS] 4 reusable bank models, sloped channel, exclusion zones, dry banks, coast and reversed triangles');
