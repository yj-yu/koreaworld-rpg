// node tests/sinchon-street.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {decodeChunk} from '../src/chunk-format.js';

const doc=await new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .read('public/models/heroes/sinchon-street.glb');
const root=doc.getRoot(), meshes=root.listMeshes();
assert.equal(meshes.length,2);
const chunk=decodeChunk(readFileSync('public/chunks/c_-8_2.bin'));
const road=chunk.roads[86];
let minClearance=Infinity, highest=-Infinity, total=0;
for(const [index,mesh] of meshes.entries()){
  const n=root.listNodes().find(node=>node.getMesh()===mesh);
  assert.equal(mesh.listPrimitives().length,1);
  const p=mesh.listPrimitives()[0], pos=p.getAttribute('POSITION');
  const base=[58048,1200][index]; // existing street props
  assert.ok(index?pos.getCount()===base:pos.getCount()>base);
  for(let j=base;j<pos.getCount();j++){
    const [x,y,z]=pos.getElement(j,[]).map((v,i)=>v*n.getScale()[i]+n.getTranslation()[i]);
    highest=Math.max(highest,y);
    assert.ok(z>=-38.5 && z<=50 && x<=10.8);
    for(let i=2;i<road.pts.length;i+=2){
      const [a,b,c,d]=road.pts.slice(i-2,i+2);
      const t=Math.min(1,Math.max(0,((x-3627-a)*(c-a)+(z+1096-b)*(d-b))/((c-a)**2+(d-b)**2)));
      minClearance=Math.min(minClearance,Math.hypot(x-3627-a-t*(c-a),z+1096-b-t*(d-b))-road.w/2);
    }
  }
  total+=p.getIndices().getCount()/3;
}
assert.ok(minClearance>.10);
// nothing painted over the shops behind: only pavers, gutter and rails were added to the older props
assert.ok(highest<2.5,`added part is ${highest} m high`);
assert.ok(total>34500 && total<35500);
console.log('Sinchon east pavement',total,'triangles, minimum road clearance',minClearance.toFixed(3),'m');
