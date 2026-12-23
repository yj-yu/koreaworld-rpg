// Street-facing furniture must stay behind its own opening and disappear
// on a quality switch. Exercise real meshes, including the instance data.
import assert from 'node:assert/strict';
import * as T from 'three';
import { STRIPS } from '../src/surface-highlights.js';
import { roomLayer } from '../src/window-interior.js';
import { createOfficeRooms, landmarkRooms, overlaps, reliefRooms, towerRooms } from '../public/props-ext/office-rooms.js';
import { officeGeometry, WIDTHS } from '../public/props-ext/office-furniture.js';

for (const k of WIDTHS.keys()) {
  const g = officeGeometry(T, k);
  g.computeBoundingBox();
  assert.equal(g.boundingBox.max.z, 0, 'no furniture protrudes through glass');
  assert.ok(g.boundingBox.min.z < -4);
  assert.ok(g.index.count > 2400 && g.index.count <= 6000);
  assert.equal(g.attributes.position.count, g.attributes.color.count);
  for (const i of g.index.array) assert.ok(i < g.attributes.position.count);
  g.dispose();
}

// Mirroring the U coordinates changes neither the outward normal nor the
// number of rooms in two floors of a five-bay tower.
for (const [a,b] of [[0,10],[10,0]]) {
  const rooms = [];
  towerRooms([-8,0,8,0,1,8,a,b,528,530,...Array(12).fill(0)],{x:0,z:7},(...q)=>rooms.push(q));
  assert.equal(rooms.length,10);
  assert.deepEqual(rooms.map(q=>+q[0].toFixed(5)).sort((x,y)=>x-y),[-6.4,-6.4,-3.2,-3.2,0,0,3.2,3.2,6.4,6.4]);
  assert.ok(rooms.every(q=>q[3]===1 && q[6]===3.5));
}
// At Daegak the underlying procedural tower is 20 cm behind the surveyed
// facade, and its storeys have a different pitch. Keep only one interior.
const bay={x:0,y:0,z:0,rx:1,rz:0,w:4.86,h:4.01};
assert.ok(overlaps({...bay,x:.5,z:-.2,h:3.71},bay));
assert.ok(!overlaps({...bay,x:bay.w},bay));
assert.ok(!overlaps({...bay,y:bay.h},bay));
assert.ok(!overlaps({...bay,z:-3},bay));
const relief = new T.Mesh();
relief.name = 'facade-relief-near';
relief.position.set(512,0,-256);
relief.geometry.instanceCount=1;
for (const [id, values] of Object.entries({
  iAt:[-513,256,2,0], iRise:[.75,3,.125,2], iUv:[0,528.25,1,529]
})) relief.geometry.setAttribute(id,new T.InstancedBufferAttribute(new Float32Array(values),4));
reliefRooms(relief,(...q)=>assert.deepEqual(q,[0,0,-.125,1,0,2,3,.25,1]));

const pane = new T.Mesh(new T.PlaneGeometry(22,64),new T.MeshBasicMaterial({map:new T.Texture()}));
pane.geometry.setAttribute('uv',new T.Float32BufferAttribute([291,2.5,430,2.5,291,441.5,430,441.5].map(x=>x/1024),2));
const iter=landmarkRooms(pane,STRIPS.crossing,false,T);
let step;
do step=iter.next(); while (!step.done);
assert.equal(step.value.length,64);
assert.ok(step.value.every(q=>q[5]===5.5 && q[6]===4));

const scene=new T.Scene(), camera=new T.PerspectiveCamera(60,1,.1,120);
scene.add(relief);
camera.position.set(0,1,6);
camera.updateMatrixWorld();
globalThis.__game={camera,streamer:{relief:{roomLayer}},env:{quality:'low'}};
let calls=0, target=null;
const renderer={
  isWebGLRenderer:true, autoClear:true, getRenderTarget:()=>target, setRenderTarget:v=>target=v,
  getClearAlpha:()=>1,getClearColor(){},setClearColor(){},clear(){},getDrawingBufferSize:v=>v.set(960,960),
  render(pass){
    assert.equal(pass.children.reduce((n,m)=>n+m.count,0),1);
    assert.equal(pass.children[0].instanceMatrix.array[14],-.125);
    calls++;
  }
};
const rooms=createOfficeRooms(T,scene,{});
const render=()=>scene.onBeforeRender(renderer,scene,camera);
render();
assert.equal(calls,0);
__game.env.quality='cinematic';
let compiles=0;
renderer.compile=(mesh,cam,pass)=>{
  assert.ok(target);
  assert.equal(mesh,pass.children[0]);
  assert.equal(cam,camera);
  compiles++;
};
camera.position.z=40;
camera.updateMatrixWorld();
render();
assert.equal(calls,0);
assert.equal(compiles,1);
assert.equal(target,null);
camera.position.z=6;
camera.updateMatrixWorld();
render();
assert.equal(calls,1);
assert.equal(target,null);
assert.ok(renderer.autoClear && roomLayer.uRooms.value?.isTexture);
render();
assert.equal(calls,1,'do not redraw a stationary camera');
camera.projectionMatrix.elements[8]+=.5/960;
render();
assert.equal(calls,1,'temporal jitter is a translation');
assert.equal(roomLayer.uRoomScale.value[2],.25/960);
camera.position.x=.45;
camera.updateMatrixWorld();
render();
assert.equal(calls,2,'a side step changes the perspective');
camera.position.z=42;
camera.updateMatrixWorld();
render();
assert.equal(calls,2);
assert.equal(roomLayer.uRoomScale.value[0],0);
__game.env.quality='low';
render();
assert.equal(roomLayer.uRooms.value,null);
rooms.dispose();
assert.equal(roomLayer.uRooms.value,null);
delete globalThis.__game;
console.log('[PASS] 3D office meshes, paired bays, recessed panes, camera range and quality');
