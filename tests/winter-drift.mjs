import assert from 'node:assert/strict';
import * as T from 'three';
import {drift} from '../public/winter/drift.js';
const p=new T.Vector3(), scene=new T.Scene(), st={pos:p,mode:'walk',onGround:true}, g={st,weather:{liveData:{tempC:-4}},streamer:{collider:{kindAt:()=>1}},surfaceAt:()=>0};
const ctx={p,scene,T,g,time:0,cover:1,burial:0,fall:1,at:()=>({snow:1,ice:true})};
let n=0;ctx.fx={add(){n++;}};const e=drift(ctx);
g.weather.liveData.windSpeedMs=0;e.update(.2);assert.equal(n,0);
g.weather.liveData.windSpeedMs=5;e.update(.2);assert.equal(n,1);
console.log('PASS winter-drift');
