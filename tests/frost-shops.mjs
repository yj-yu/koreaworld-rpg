import assert from 'node:assert/strict';
import * as T from 'three';
import {winterField} from '../public/winter/field.js';
const p=new T.Vector3(),scene=new T.Scene(),st={pos:p,mode:'walk',onGround:true,yaw:0,camYaw:0};
const g={st,weather:{mode:'snow',liveData:{tempC:-5,windSpeedMs:0}},hour:12,streamer:{collider:{kindAt:()=>1}},surfaceAt:()=>0,heightAt:()=>0};
const c={g,T,scene,p,time:0,cover:1,fall:1,burial:0,at:()=>({snow:1}),fx:{add(){}}};
import {shops} from '../public/winter/shops.js';
scene.userData.shopLandings=[{x:0,y:0,z:0,nx:0,nz:1}];
const a=shops(c,async()=>({obj:new T.Group(),push(){},dispose(){}}));
a.update(.1);await Promise.resolve();c.time=1;a.update(.1);
const s={};a.sample(s,0,0,1.6);assert(s.clean);const b={};a.sample(b,2,0,1.6);assert(!b.clean);a.dispose();

// A stair can stream in after work starts. Its side run extends across
// the next entrance, and the old job must not keep clearing that strip.
const door={x:0,y:0,z:0,nx:0,nz:1};
scene.userData.shopLandings=[door];
let retired=0;
const staff=[];
const jobs=shops(c,async()=>{
  const obj=new T.Group();
  staff.push(obj);
  return {obj,push(){return true},dispose(){retired++;obj.removeFromParent()}};
});
jobs.update(.03);await Promise.resolve();jobs.update(.03);
const sample=x=>{const s={};jobs.sample(s,x,0,1.5);return !!s.clean};
assert(sample(0));
scene.userData.shopStepRuns=[[1.6,0,0,12,1,0,-1.3,.6]];
jobs.update(.03);
assert.equal(retired,1);
assert(!sample(0));
scene.userData.shopLandings.push({...door,x:4});
c.time+=2.1;jobs.update(.03);await Promise.resolve();jobs.update(.03);
assert.equal(staff.length,2);
assert.equal(staff[1].position.x,4);
assert(sample(4));
// An A-board may be placed after the worker was assigned.
const board=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),1);
board.name='sidewalk-boards';scene.add(board);
board.setMatrixAt(0,new T.Matrix4().makeTranslation(4.48,0,1.64));
board.instanceMatrix.needsUpdate=true;
c.time+=2.1;jobs.update(.03);await Promise.resolve();jobs.update(.03);
assert.equal(retired,2);assert.equal(staff.length,2);assert(!sample(4));
board.setMatrixAt(0,new T.Matrix4().makeTranslation(4.48,4,1.64));
board.instanceMatrix.needsUpdate=true;
c.time+=2.1;jobs.update(.03);await Promise.resolve();jobs.update(.03);
assert.equal(staff.length,3);assert(sample(4));
jobs.dispose();
console.log('PASS frost-shops');
