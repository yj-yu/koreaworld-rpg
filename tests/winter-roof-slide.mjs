import assert from 'node:assert/strict';
import * as T from 'three';
import {roofSlide} from '../public/winter/roof-slide.js';
const p=new T.Vector3(), scene=new T.Scene(), st={pos:p,mode:'walk',onGround:true}, g={st,weather:{liveData:{tempC:-4}},streamer:{collider:{kindAt:()=>1}},surfaceAt:()=>0};
const ctx={p,scene,T,g,time:0,cover:1,burial:0,fall:1,at:()=>({snow:1,ice:true})};
g.fleet={currentId:'sedan_c',currentSpec:{length:4.5,width:1.8}};
st.mode='drive';st.car={pos:p,yaw:0,speed:12};const zs=[];ctx.fx={add(x,y,z){zs.push(z);}};
const a=roofSlide(ctx);a.update(.1);st.car.speed=8;a.update(.1);assert.ok(zs[5]<zs[0]);
console.log('PASS winter-roof-slide');
