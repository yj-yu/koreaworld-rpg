// Eroded stone and a short cap along the white courtyard wall.
// The marker is intentionally unlettered.
import {granite,lime,clay} from './north-pochon-print.js';

function marker(k){
  k.box(0,-.052,0,2.027,.174,1.512,0xb1a995,granite);
  k.box(0,.057,0,2.043,.054,1.529,0xd4cbb9);
  k.box(0,.094,0,1.88,.025,1.38,0x809749);
  k.box(0,.134,0,1.314,.064,.842,0xa6a397,granite);
  k.box(0,.198,0,1.179,.068,.696,0xb8b8ad,granite);
  for(const s of [-1,1]){
    const p=[s*.549,.23,.291],q=[s*.549,.23,-.291],r=[s*.463,.417,-.156],t=[s*.463,.417,.156];
    k.face(p,q,r,t,0xbbb8ae,granite);
    const m=([x,h,z])=>[-x,h,z];
    if(s===1){
      k.face(p,m(p),m(t),t,0xc4c1b2,granite);
      k.face(q,m(q),m(r),r,0xb7b3aa,granite);
    }
  }
  k.box(0,.961,0,.932,1.092,.335,0xc2beb3,granite);
  k.box(0,1.49,0,.918,.084,.326,0xd7d3c4,granite);
  k.box(0,1.55,0,.863,.049,.303,0xccc8b9);
}

function wall(k,x,z,w){
  k.box(x,-.392,z,w,.86,.188,0xb7a38c,clay);
  k.box(x,.366,z,w,.721,.126,0xf0eedf,lime);
  k.box(x,.758,z,w+.032,.087,.182,0x9a5535);
  k.box(x,.793,z,w+.04,.033,.196,0xba764d);
  for(let j=0;j<Math.ceil(w/.532);j++){
    const a=x-w*.5+w*j/Math.ceil(w/.532);
    k.box(a,.372,z,.026,.781,.138,0xb7a584);
  }
}
export function* court(k,block,ground){
  const y=ground(-2.35,9.79)+.061;
  k.place(-2.35,y,9.79,0);
  marker(k);
  block(-2.35,9.79,1.23,.802,y+1.574);
  yield;
  for(const [x,z,w] of [[-7.3,9.962,5.731],[-16.072,9.962,5.786]]){
    const h=-.558+(x+10)*.034;
    k.place(x,h,z,0);
    wall(k,0,0,w);
    block(x,z,w,.172,h+.81);
  }
  for(const x of [-18.927,-4.458]){
    const h=-.558+(x+10)*.034;
    k.place(x,h,12,90);
    wall(k,0,0,4.11);
    block(x,12,.159,4.11,h+.81);
  }
  k.place(0,0,0,0);
}
