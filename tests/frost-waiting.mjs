import assert from 'node:assert/strict';
import * as T from 'three';
import {winterField} from '../public/winter/field.js';
const p=new T.Vector3(),scene=new T.Scene(),st={pos:p,mode:'walk',onGround:true,yaw:0,camYaw:0};
const g={st,weather:{mode:'snow',liveData:{tempC:-5,windSpeedMs:0}},hour:12,streamer:{collider:{kindAt:()=>1}},surfaceAt:()=>0,heightAt:()=>0};
const c={g,T,scene,p,time:0,cover:1,fall:1,burial:0,at:()=>({snow:1}),fx:{add(){}}};
import {stops,winterQueue} from '../public/winter/stops.js';
scene.userData.xsS=[{x:1,z:2,tx:0,tz:1}];const a=stops(c);a.update();assert(c.warmStop(1,2));assert(!c.warmStop(2,2));
const q=Array.from({length:8},(_,i)=>winterQueue(i));for(const [x,z] of q){assert(z<0);assert(x<3.55&&x>-3.55);}
assert.equal(new Set(q.map(String)).size,8);a.dispose();
console.log('PASS frost-waiting');
