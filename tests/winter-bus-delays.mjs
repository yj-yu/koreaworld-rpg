import assert from 'node:assert/strict';
import * as T from 'three';
import {busDelays} from '../public/winter/bus-delays.js';
const p=new T.Vector3(), scene=new T.Scene(), st={pos:p,mode:'walk',onGround:true}, g={st,weather:{liveData:{tempC:-4}},streamer:{collider:{kindAt:()=>1}},surfaceAt:()=>0};
const ctx={p,scene,T,g,time:0,cover:1,burial:0,fall:1,at:()=>({snow:1,ice:true})};
g.areaAt=()=>({sido:'서울'});const a=busDelays(ctx);a.update(1);
assert.ok(ctx.delay({isBus:true},true)>3);assert.equal(ctx.delay({sr:true},false),0);
g.areaAt=()=>({sido:'부산'});a.update(2);assert.equal(ctx.delay({isBus:true},true),0);
console.log('PASS winter-bus-delays');
