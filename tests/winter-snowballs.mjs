import assert from 'node:assert/strict';
import * as T from 'three';
import {snowballs} from '../public/winter/snowballs.js';
const p=new T.Vector3(), scene=new T.Scene(), st={pos:p,mode:'walk',onGround:true}, g={st,weather:{liveData:{tempC:-4}},streamer:{collider:{kindAt:()=>1}},surfaceAt:()=>0};
const ctx={p,scene,T,g,time:0,cover:1,burial:0,fall:1,at:()=>({snow:1,ice:true})};
const a=snowballs(ctx);let pts=[];ctx.fx={add(...v){pts.push(v);}};ctx.throwSnow();ctx.time=1;ctx.throwSnow();a.update(.1);
assert.ok(pts[0][2]<-1);a.update(1);pts=[];a.update(1);assert.equal(pts.length,0);
console.log('PASS winter-snowballs');
