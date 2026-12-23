import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import {terracePads} from '../src/korea-stream.js';

const {pads}=JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg;
const world=JSON.parse(readFileSync('public/data/world-static.json'));
const meta=JSON.parse(readFileSync('public/data/landmarks-meta.json')).meta;
const io=new NodeIO().registerExtensions([KHRMeshQuantization]);
for (const [id,x,z,level,tiles,boards] of [
  ['daegu-dodongseowon',122990,206990,33.97,4,[[5.41,-7.39],[5.66,6.11],[4.83,6.11]]],
  ['nonsan-donamseowon',17870,150600,38.54,1,[[4.57,-4.86]]],
]) {
  const config=meta.find(m=>m.id===id);
  assert.equal(config.yOff,.025);
  assert.equal(world.landmarkDemY[id],level);
  // The level yard at Donam reaches the mapped lecture hall in the south-east.
  const bounds=tiles===4 ? [-2,3,-3,2] : [-3,5,-3,3];
  const chunks=new Map();
  for(let j=bounds[2];j<=bounds[3];j++)for(let i=bounds[0];i<=bounds[1];i++){
    const X=x+10*i,Z=z+10*j,tx=Math.floor(X/1000),tz=Math.floor(Z/1000);
    const index=(u,v)=>(u-1000*tx+20)/10+105*(v-1000*tz+20)/10;
    const key=tx+','+tz;
    if(!chunks.has(key)){
      const heights=new Float64Array(105*105),cover=new Uint8Array(heights.length);
      heights[index(x,z)]=level;
      terracePads(tx,tz,heights,cover,cover,pads);
      chunks.set(key,heights);
    }
    assert.equal(chunks.get(key)[index(X,Z)],level,id+' terrace '+X+' '+Z);
  }
  assert.equal(chunks.size,tiles);
  const bytes=readFileSync('public/'+config.glb);
  assert.ok(bytes.length<340000);
  const root=(await io.readBinary(bytes)).getRoot();
  assert.equal(root.listMeshes().length,2);
  const points=[];
  for(const n of root.listNodes()){
    assert.deepEqual(n.getScale(),[.001,.001,.001]);
    const [prim]=n.getMesh().listPrimitives();
    const a=prim.getAttribute('POSITION');
    for(let i=0;i<a.getCount();i++){
      const p=a.getElement(i,[]).map(v=>v*.001);
      if(prim.getMaterial().getName().endsWith('_glow')){
        assert.ok(p[1]<5.2,id+' luminous roof or tablet');
      } else points.push(p);
    }
  }
  for(const [cy,cz] of boards){
    for(const side of [-1,1])for(const dy of [-.36,.36]){
      assert.ok(points.some(([x,y,z])=>Math.abs(x-side*(cy===4.83 ? .87 : 1.12))<.003 &&
        Math.abs(y-cy-dy)<.003 && Math.abs(z-cz)<.003),id+' tablet '+cy);
    }
  }
  if(tiles===4){
    for(const sign of [-1,1])assert.ok(points.some(([x,y,z])=>Math.abs(x-9.65*sign)<.01 &&
      Math.abs(z-10.4)<.01 && y>11),id+' full-width gable');
  } else {
    for(const sign of [-1,1])assert.ok(points.some(([x,y])=>Math.abs(x-8.75*sign)<.01 &&
      Math.abs(y-3.78)<.01),id+' gable shelter');
  }
}
console.log('[PASS] Dodong and Donam roofs, tablets, dark eaves and cross-tile terrace levels');
