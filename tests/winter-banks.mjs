import assert from 'node:assert/strict';
import * as T from 'three';
import {banks} from '../public/winter/banks.js';
const p=new T.Vector3(), scene=new T.Scene(), st={pos:p,mode:'walk',onGround:true}, g={st,weather:{liveData:{tempC:-4}},streamer:{collider:{kindAt:()=>1}},surfaceAt:()=>0};
const ctx={p,scene,T,g,time:0,cover:1,burial:0,fall:1,at:()=>({snow:1,ice:true})};
let n=0;ctx.fx={add(){n++;}};g.traffic={agents:[{active:true,slot:0,im:{winter:{slots:[{lift:0,load:1}]}},motion:[0,2,0,0,0,0,0,0,1,0]}]};
const a=banks(ctx);a.update(.05);assert.equal(n,1);p.x=80;n=0;a.update(.05);assert.equal(n,0);
console.log('PASS winter-banks');
