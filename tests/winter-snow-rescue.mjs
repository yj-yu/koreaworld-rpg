import assert from 'node:assert/strict';
import * as T from 'three';
import {rescue} from '../public/winter/snow-rescue.js';
const p=new T.Vector3(), scene=new T.Scene(), st={pos:p,mode:'walk',onGround:true}, g={st,weather:{liveData:{tempC:-4}},streamer:{collider:{kindAt:()=>1}},surfaceAt:()=>0};
const ctx={p,scene,T,g,time:0,cover:1,burial:0,fall:1,at:()=>({snow:1,ice:true})};
let stopped,done=false;const a={active:true,kind:'sedan',motion:[0,0,0,0,20,0,0,0,1,0,-.1]};
g.traffic={agents:[a],dispatch:{call(q){stopped=q.onStop;return {release(){done=true;}};}}};
const e=rescue(ctx);ctx.time=16;e.update();assert.ok(ctx.stranded(a));stopped();ctx.time=25;e.update();assert.ok(done);assert.ok(!ctx.stranded(a));
console.log('PASS winter-snow-rescue');
