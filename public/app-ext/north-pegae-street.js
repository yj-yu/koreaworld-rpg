import {shaft,path} from './north-pegae-tube.js';
import {glow} from './north-pegae-print.js';

const jade=0x185747,milk=0xf4f2dc,seal=0x285663,gold=0xcfa969;
const iron=0x3b4951,board=0x97502c,pale=0xbb6b3a;

function lantern(k,x){
  k.barrel(x,0,[[3.77,.276,jade],[3.86,.27,milk],[3.99,.105,jade],[4.094,.072]],8);
  const rim=(j,r,h)=>[x+r*Math.cos(j*Math.PI/4),h,-r*Math.sin(j*Math.PI/4)];
  for(let i=0;i<8;i++){
    const a=rim(i,.133,3.543),b=rim(i+1,.133,3.543);
    k.face(a,b,rim(i+1,.245,3.774),rim(i,.245,3.774),0xffefbd,glow);
    k.face([x,3.489,0],b,a,null,milk,glow);
  }
}

// Shorter twin version of the curled arms on Samjiyon's streets.
function lamp(k){
  k.barrel(0,0,[[-.204,.246,0x9c9889],[.249,.183,jade],[.436,.132,jade],
    [.947,.11,milk],[3.381,.059,jade],[3.472,.08,gold],[3.579,.083,jade],
    [4.254,.053,milk],[4.379,.079,jade],[4.59,.033]],8);
  for(const s of [-1,1]){
    path(k,[[0,3.831,0],[s*.23,4.133,0],[s*.54,4.244,0],[s*.917,4.216,0],
      [s*1.078,4.148,0],[s*1.161,4.019,0]],.054,jade);
    path(k,[[.011*s,3.463,0],[.368*s,3.906,0],[.586*s,4.003,0],
      [.772*s,3.939,0],[.728*s,3.743,0],[.605*s,3.799,0]],.032,jade);
    lantern(k,1.161*s);
  }
}
export function seat(k){
  for(const j of [-1,1]){
    const x=.794*j;
    for(const s of [-1,1]){
      k.box(x,.18,.201*s,.092,.452,.102,iron);
      k.box(x,.015,.201*s,.187,.287,.172,0x7c776e);
    }
    k.box(x,.391,0,.107,.103,.621,seal);
    shaft(k,[x,.383,-.226],[x,1.032,-.355],.057,iron);
    k.box(x,.521,.203,.059,.369,.064,iron);
    k.box(x,.698,.013,.089,.069,.458,seal);
  }
  for(let j=0;j<4;j++){
    k.box(0,.469,.2-j*.136,2.045,.067,.12,j%2?board:pale);
  }
  for(let j=0;j<3;j++){
    k.box(0,.675+j*.146,-.193-.029*j,2.03,.129,.047,j%2?board:pale);
  }
}
function bin(k){
  k.barrel(0,0,[[-.123,.238,iron],[.143,.242,jade],[.693,.262,milk],
    [.744,.27,jade],[.81,.247]],8);
  k.box(0,.817,0,.33,.072,.183,iron);
  for(const s of [-1,1])k.box(s*.232,.842,0,.041,.381,.067,iron);
  k.box(0,1.031,0,.578,.073,.491,jade);
}

export function* rest(k,ground,block){
  for(const [u,v,a]of [[-5,-25.61,0],[10.39,-25.68,0],[24,-25.521,0],
    [39.33,-25.75,0],[55.98,-28.814,-48],[40,-8.41,90],[-2.28,7.41,90]]){
    const h=ground(u,v);
    k.place(u,h,v,a);lamp(k);
    block(u,h-.273,v,.366,.373,4.86,a);yield;
  }
  for(const [u,v,a]of [[8.331,-25.815,0],[21.548,-20.051,180],
    [37.155,-25.79,0],[44.446,-8.426,180],[-2.594,10.713,-90],[59.091,-31.668,131]]){
    const h=ground(u,v);
    k.place(u,h,v,a);seat(k);
    block(u,h-.148,v,2.048,.653,1.186,a);yield;
  }
  for(const [u,v,a]of [[12.451,-25.767,0],[18.806,-20.016,180],[43.6,-14.165,90]]){
    const h=ground(u,v);
    k.place(u,h,v,a);bin(k);
    block(u,h-.136,v,.516,.51,1.214,a);
  }
}
