// Reconstruct the same shop floors and roof planes used by the contact sheet and studio.
import assert from 'node:assert/strict';
import * as T from 'three';
import { studioBuildings } from '../scripts/project-atlas/bodies.mjs';
import { completeBuilding } from '../public/project/model-parts.js';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';

const plans = studioBuildings();
const crops = [];
let blocks = 0;
for (const [id, plan] of Object.entries(plans)) {
  let group = new T.Group();
  if (plan.crop) {
    crops.push(id);
    const meshes = await landmarkMeshes({id:plan.file,glb:'models/heroes/'+plan.file+'.glb'});
    group = meshes[0];
    while (group.parent) group = group.parent;
    assert(meshes.every(mesh => group.getObjectById(mesh.id)));
  }
  const before = new T.Box3().setFromObject(group,true);
  completeBuilding(T,group,plan);
  const solid = group.children.at(-1);
  assert.equal(solid.isMesh,true);
  const pos = solid.geometry.attributes.position;
  assert(pos.count>0 && pos.array.every(Number.isFinite),id);
  assert.equal(solid.geometry.attributes.normal.count,pos.count);
  const box = new T.Box3().setFromObject(solid,true);
  assert(Math.abs(box.min.y-Math.min(...plan.blocks.map(b=>b[0]))/1000)<.0001,id);
  assert(Math.abs(box.max.y-Math.max(...plan.blocks.map(b=>b[1]))/1000)<.0001,id);
  blocks += plan.blocks.length;
  if (plan.crop) {
    const {min,max} = new T.Box3().setFromObject(group,true);
    const [left,right,back,front] = plan.crop;
    assert(min.x>=left && max.x<=right && min.z>=back && max.z<=front,id);
    assert(before.max.x-before.min.x>max.x-min.x || before.max.z-before.min.z>max.z-min.z,id);
    let faces=0;
    group.traverse(node => {
      if (!node.isMesh || node===solid) return;
      const {attributes,index} = node.geometry;
      assert(attributes.uv && attributes.normal,id);
      const n = attributes.position.count;
      assert(Object.values(attributes).every(a=>a.count===n && a.array.every(Number.isFinite)),id);
      assert(index.array.every(i=>i<n),id);
      faces += index.count/3;
    });
    assert(faces>100 && max.y-min.y>60,id);
    console.log(id,faces,'surface triangles, roof',box.max.y.toFixed(3));
  }
  group.traverse(node=>node.geometry?.dispose());
}
assert(crops.includes('ara-tower') && crops.includes('pagoda-tower'));
assert(plans['jamsil-sds-west'] && plans['o2-tower']);
assert.equal(plans['gangnam-crossing'].blocks.length,14,'Meritz has a separate model');
assert(plans['gangnam-pagoda'].blocks.length >= 6);
console.log('Building backings',Object.keys(plans).length,'landmarks,',blocks,'outlines');
