import assert from 'node:assert/strict';
import * as T from 'three';
import {depth} from '../public/winter/depth.js';
const p=new T.Vector3(), scene=new T.Scene(), st={pos:p,mode:'walk',onGround:true}, g={st,weather:{liveData:{tempC:-4}},streamer:{collider:{kindAt:()=>1}},surfaceAt:()=>0};
const ctx={p,scene,T,g,time:0,cover:1,burial:0,fall:1,at:()=>({snow:1,ice:true})};
let n=0;ctx.fx={add(){n++;}};
const a=depth(ctx);a.contact(0,0,0,0,1,1,.3);a.update(.02);assert.equal(n,4);
n=0;a.update(4);assert.equal(n,0);
console.log('PASS winter-depth');
