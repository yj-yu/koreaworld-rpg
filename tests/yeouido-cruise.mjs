import assert from 'node:assert/strict';
import * as THREE from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import {createYeouido} from '../public/hanriver/yeouido.js';
import {circuitSeconds,cruisePose} from '../public/hanriver/yeouido-cruise.js';

let prev=cruisePose(0),maxHeight=0,clearance=Infinity;
for(let i=1;i<=Math.ceil(circuitSeconds*8);i++){
  const p=cruisePose(i/8);
  const moved=Math.hypot(p.x-prev.x,p.z-prev.z);
  assert(moved<=4.61/8);
  assert(Math.cos(p.yaw-prev.yaw)>.999,'heading jump');
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  for(const [u,v] of [[-17,3.1],[-17,-3.1],[0,4.55],[0,-4.55],[9,4.55],[9,-4.55],[19.35,0]]){
    const x=p.x+u*c+v*s,z=p.z-u*s+v*c;
    maxHeight=Math.max(maxHeight,heightAt(x,z));
    for(const [X,Z,a,w,d] of [[-3492,4509,-.82,19,17],[-3438,4606,-.8,25,14.5]]){
      const dx=(x-X)*Math.cos(a)-(z-Z)*Math.sin(a);
      const dz=(x-X)*Math.sin(a)+(z-Z)*Math.cos(a);
      clearance=Math.min(clearance,Math.max(Math.abs(dx)-w,Math.abs(dz)-d));
    }
  }
  prev=p;
}
assert(maxHeight<3.55);
assert(clearance>.3,'pier overlap '+clearance);
assert.deepEqual(cruisePose(0),cruisePose(circuitSeconds));
assert.equal(cruisePose(circuitSeconds-10).v,0);
const scene=new THREE.Scene(),api=createYeouido(THREE,scene);
const boat=scene.getObjectByName('yeouido-cruise-sailing');
const wake=scene.getObjectByName('yeouido-cruise-wake');
const shore={x:-3517,z:4630};
api.update(0,shore);
assert(boat.visible&&!wake.visible);
const origin=boat.position.clone();
api.update(50,shore);
assert(wake.visible&&wake.geometry.attributes.position.array.every(Number.isFinite));
assert(boat.position.distanceTo(origin)>145);
api.update(circuitSeconds-51,shore);
assert(!wake.visible&&Math.hypot(boat.position.x-origin.x,boat.position.z-origin.z)<.01);
api.update(1,{x:0,z:0});
assert(!boat.visible);
api.dispose();
assert.equal(scene.children.length,0);
console.log({circuitSeconds,maxHeight,clearance});
