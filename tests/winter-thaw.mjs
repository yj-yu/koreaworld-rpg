import assert from 'node:assert/strict';
import * as T from 'three';
import {thaw} from '../public/winter/thaw.js';
const p=new T.Vector3(), scene=new T.Scene(), st={pos:p,mode:'walk',onGround:true}, g={st,weather:{liveData:{tempC:-4}},streamer:{collider:{kindAt:()=>1}},surfaceAt:()=>0};
const ctx={p,scene,T,g,time:0,cover:1,burial:0,fall:1,at:()=>({snow:1,ice:true})};
g.weather.liveData.tempC=-1;
const e=thaw(ctx);ctx.fall=0;
function read(x){const s={snow:1,wet:0};e.sample(s,x,0,0);return s;}
read(0);g.streamer.collider.roofAt=()=>20;read(8);
ctx.time=10;g.streamer.collider.roofAt=()=>-Infinity;assert.ok(read(0).snow<1);
g.streamer.collider.roofAt=()=>20;assert.equal(read(8).snow,1);
ctx.time=20;g.hour=23;e.update();assert.equal(read(0).ice,true);
const s={clean:true,ice:false};e.sample(s,0,0,0);assert.equal(s.ice,false);
console.log('PASS winter-thaw');
