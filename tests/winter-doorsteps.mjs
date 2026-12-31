import assert from 'node:assert/strict';
import * as T from 'three';
import {doorsteps} from '../public/winter/doorsteps.js';
const p=new T.Vector3(), scene=new T.Scene(), st={pos:p,mode:'walk',onGround:true}, g={st,weather:{liveData:{tempC:-4}},streamer:{collider:{kindAt:()=>1}},surfaceAt:()=>0};
const ctx={p,scene,T,g,time:0,cover:1,burial:0,fall:1,at:()=>({snow:1,ice:true})};
const a=doorsteps(ctx);ctx.enter(scene,3,p);p.z+=.53;a.update(.1);
assert.equal(scene.children[0].count,2);a.update(23);assert.equal(scene.children.length,0);
console.log('PASS winter-doorsteps');
