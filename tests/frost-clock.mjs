import assert from 'node:assert/strict';
import * as T from 'three';
import {winterField} from '../public/winter/field.js';
const p=new T.Vector3(),scene=new T.Scene(),st={pos:p,mode:'walk',onGround:true,yaw:0,camYaw:0};
const g={st,weather:{mode:'snow',liveData:{tempC:-5,windSpeedMs:0}},hour:12,streamer:{collider:{kindAt:()=>1}},surfaceAt:()=>0,heightAt:()=>0};
const c={g,T,scene,p,time:0,cover:1,fall:1,burial:0,at:()=>({snow:1}),fx:{add(){}}};
g.weather.liveData.tempC=6;
const w=winterField(T,scene,g);w.update(0,p,1,0);w.at(3,0,0);
for(let i=0;i<30;i++){w.update(1,p,1,0);w.at(0,0,0);}
for(const x of [0,3,6])assert.equal(w.at(x,0,0).snow,0);
g.hour=0;g.weather.liveData.tempC=-5;w.update(1,p,1,0);
assert.ok(w.at(6,0,0).ice);w.dispose();
console.log('PASS frost-clock');
