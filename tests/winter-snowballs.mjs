import assert from 'node:assert/strict';
import * as T from 'three';
import {snowballs} from '../public/winter/snowballs.js';
const p=new T.Vector3(), scene=new T.Scene(), st={pos:p,mode:'walk',onGround:true}, g={st,weather:{liveData:{tempC:-4}},streamer:{collider:{kindAt:()=>1}},surfaceAt:()=>0};
const ctx={p,scene,T,g,time:0,cover:1,burial:0,fall:1,at:()=>({snow:1,ice:true})};
const a=snowballs(ctx);let pts=[];ctx.fx={add(...v){pts.push(v);}};ctx.throwSnow();ctx.time=1;ctx.throwSnow();a.update(.1);
assert.ok(pts[0][2]<-1);a.update(1);pts=[];a.update(1);assert.equal(pts.length,0);
// 일반 행인도 근거리 보행자 목록에서 맞고, 다음 프레임의 목록이 바뀌어도 답구한다.
ctx.people=[{x:0,z:-2,_gy:0}];g.npc={active:[]};st.camPitch=.45;
ctx.time=4;ctx.throwSnow();ctx.time=5;ctx.throwSnow();a.update(.25);
assert.equal(pts.length,12);
ctx.people.length=0;pts=[];ctx.time=6;a.update(.1);
assert.ok(pts.some(([x,y,z,r])=>r===.08&&z> -2&&z<0));
console.log('PASS winter-snowballs');
