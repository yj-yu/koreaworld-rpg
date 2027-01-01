import assert from 'node:assert/strict';
import * as T from 'three';
import {defrost} from '../public/winter/defrost.js';
const p=new T.Vector3(), scene=new T.Scene(), st={pos:p,mode:'walk',onGround:true}, g={st,weather:{liveData:{tempC:-4}},streamer:{collider:{kindAt:()=>1}},surfaceAt:()=>0};
const ctx={p,scene,T,g,time:0,cover:1,burial:0,fall:1,at:()=>({snow:1,ice:true})};
g.fleet={currentId:'sedan_c'};st.car={pos:p};const e=defrost(ctx);
e.update(120);assert.equal(ctx.frost(),1);st.mode='drive';e.update(8);assert.ok(ctx.frost()<.5);
e.update(12);assert.equal(ctx.frost(),0);
console.log('PASS winter-defrost');
