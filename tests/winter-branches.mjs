import assert from 'node:assert/strict';
import * as T from 'three';
import {branches} from '../public/winter/branches.js';
const p=new T.Vector3(), scene=new T.Scene(), st={pos:p,mode:'walk',onGround:true}, g={st,weather:{liveData:{tempC:-4}},streamer:{collider:{kindAt:()=>1}},surfaceAt:()=>0};
const ctx={p,scene,T,g,time:0,cover:1,burial:0,fall:1,at:()=>({snow:1,ice:true})};
let y=[];ctx.fx={add(x,h){y.push(h);}};g.streamer.boulevardTrees=[{x:1,y:0,z:2},{x:90,y:0,z:0}];g.weather.liveData.windSpeedMs=7;
const a=branches(ctx);a.update(.1);assert.equal(y.length,5);a.update(.1);assert.ok(y.at(-1)<y[4]);
console.log('PASS winter-branches');
