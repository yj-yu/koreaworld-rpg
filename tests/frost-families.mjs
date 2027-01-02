import assert from 'node:assert/strict';
import * as T from 'three';
import {winterField} from '../public/winter/field.js';
const p=new T.Vector3(),scene=new T.Scene(),st={pos:p,mode:'walk',onGround:true,yaw:0,camYaw:0};
const g={st,weather:{mode:'snow',liveData:{tempC:-5,windSpeedMs:0}},hour:12,streamer:{collider:{kindAt:()=>1}},surfaceAt:()=>0,heightAt:()=>0};
const c={g,T,scene,p,time:0,cover:1,fall:1,burial:0,at:()=>({snow:1}),fx:{add(){}}};
import {families} from '../public/winter/families.js';
const a={x:0,z:0,_gy:0,npc:{uuid:'p'}},b={x:1,z:0,_gy:0,npc:{age:8,guardianUuid:'p'}};
c.people=[a,b];g.streamer.collider.kindAt=()=>2;let n=0;c.fx.add=()=>n++;
const h=families(c);h.update();assert(a.st&&b.st);c.time=7;h.update();assert(n>=5);h.dispose();assert(!b.st);
// A parent and child walking north/south used to stand inside the base.
b.x=0;b.z=1.46;c.time=9;
let base;
c.fx.add=(x,y,z,r)=>{ if(!base&&r>0)base=[x,z]; };
const pair=families(c);pair.update();c.time=12;pair.update();
for(const person of [a,b]){
  const dx=base[0]-person.x,dz=base[1]-person.z;
  assert.ok(Math.hypot(dx,dz)>.55);
  assert.equal(person.st.yaw,Math.atan2(dx,dz));
  assert.ok(person.st.packSnow.height>.4);
}
const replacement=b.st={s:1};
pair.update();
assert.equal(b.st,replacement);
assert.equal(a.st,null);
pair.dispose();
console.log('PASS frost-families');
