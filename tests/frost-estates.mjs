import assert from 'node:assert/strict';
import * as T from 'three';
import {winterField} from '../public/winter/field.js';
const p=new T.Vector3(),scene=new T.Scene(),st={pos:p,mode:'walk',onGround:true,yaw:0,camYaw:0};
const g={st,weather:{mode:'snow',liveData:{tempC:-5,windSpeedMs:0}},hour:12,streamer:{collider:{kindAt:()=>1}},surfaceAt:()=>0,heightAt:()=>0};
const c={g,T,scene,p,time:0,cover:1,fall:1,burial:0,at:()=>({snow:1}),fx:{add(){}}};
import {estates} from '../public/winter/estates.js';
scene.userData.estateEntries=[{x:1,y:0,z:0,nx:1,nz:0}];
let n=0;const a=estates(c,async()=>{n++});a.update(.1);assert.equal(n,2);a.dispose();

// The wall coordinate is behind the sliding glass. The paving is 5 cm
// above the entrance elevation on this downhill side.
const staff=[];
const pair=estates(c,async()=>{
  const obj=new T.Group();staff.push(obj);
  return {obj,push(){return true},dispose(){obj.removeFromParent()}};
});
scene.userData.estateEntries=[{x:0,y:.3,z:0,nx:0,nz:1,end:5.55}];
pair.update(.03);await Promise.resolve();
for(let i=0;i<60;i++){
  c.time=i/30;pair.update(1/30);
  for(const {position:p} of staff){
    assert(p.z>1.58 && p.z<2.7);
    assert(Math.abs(p.y-.35)<1e-6);
  }
}
assert.equal(staff.length,2);
for(const x of [-.46,.46]){
  const back={},front={};pair.sample(back,x,.35,1);pair.sample(front,x,.35,3.1);
  assert(!back.clean && front.clean);
}
pair.dispose();
console.log('PASS frost-estates');
