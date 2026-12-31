import assert from 'node:assert/strict';
import * as T from 'three';
import {salt} from '../public/winter/salt.js';
const p=new T.Vector3(), scene=new T.Scene(), st={pos:p,mode:'walk',onGround:true}, g={st,weather:{liveData:{tempC:-4}},streamer:{collider:{kindAt:()=>1}},surfaceAt:()=>0};
const ctx={p,scene,T,g,time:0,cover:1,burial:0,fall:1,at:()=>({snow:1,ice:true})};
g.streamer.collider.extra=[{agrit:1,top:.8,x0:0,x1:1,z0:0,z1:1}];st.camYaw=0;
const a=salt(ctx);ctx.salt();p.x=6;ctx.salt();const s={ice:true};a.sample(s,6,0,-1);assert.equal(s.ice,false);
ctx.time=120;a.update(.1);assert.equal(scene.children[0].count,0);a.dispose();
console.log('PASS winter-salt');
