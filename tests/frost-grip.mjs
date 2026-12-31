import assert from 'node:assert/strict';
import * as T from 'three';
import {winterField} from '../public/winter/field.js';
const p=new T.Vector3(),scene=new T.Scene(),st={pos:p,mode:'walk',onGround:true,yaw:0,camYaw:0};
const g={st,weather:{mode:'snow',liveData:{tempC:-5,windSpeedMs:0}},hour:12,streamer:{collider:{kindAt:()=>1}},surfaceAt:()=>0,heightAt:()=>0};
const c={g,T,scene,p,time:0,cover:1,fall:1,burial:0,at:()=>({snow:1}),fx:{add(){}}};
import {needsToolPose} from '../public/people/levels.js';
const worker={handTool:true,seen:true,distance:26,least:0};
assert(needsToolPose(worker,1));assert(!needsToolPose(worker,0));
for(const changed of [{seen:false},{handTool:false},{distance:50},{least:3}]){
  assert(!needsToolPose({...worker,...changed},1));
}
console.log('PASS frost-grip');
