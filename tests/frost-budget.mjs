import assert from 'node:assert/strict';
import * as T from 'three';
import {winterField} from '../public/winter/field.js';
const p=new T.Vector3(),scene=new T.Scene(),st={pos:p,mode:'walk',onGround:true,yaw:0,camYaw:0};
const g={st,weather:{mode:'snow',liveData:{tempC:-5,windSpeedMs:0}},hour:12,streamer:{collider:{kindAt:()=>1}},surfaceAt:()=>0,heightAt:()=>0};
const c={g,T,scene,p,time:0,cover:1,fall:1,burial:0,at:()=>({snow:1}),fx:{add(){}}};
import {pavement} from '../public/winter/pavement.js';
g.env={quality:'low'};let probes=0,visits=0;c.at=()=>{probes++;return {snow:1,wet:0,ice:false}};
const grid=g.streamer.frostGrid=new Float32Array(68),h=pavement(c);
for(let i=1;i<=8;i++){h.update(.016);assert.equal(probes,i*8);assert.equal(grid[3],+(i===8));}
g.npc={nearAv:{walkers(fn){visits++;fn({x:1,z:1,_gy:0},null,null)}}};
const w=winterField(T,scene,g);w.update(.1,p,1,1);assert.equal(visits,1);w.dispose();
console.log('PASS frost-budget');
