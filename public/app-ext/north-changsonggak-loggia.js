import {frame} from './north-kimchaek-kit.js';
import {bicycle} from './north-parked-bike.js';
import {rod} from './north-moorings.js';

const milk=0xeee9dc,slate=0x6b7978,jade=0x5e9691,shade=0x325c5d;
function balcony(k,x,h,dry){
  k.box(x,h-.032,.402,2.981,.164,.897,slate);
  k.box(x,h+.156,.767,2.947,.405,.137,milk);
  k.box(x,h+.927,.785,2.996,.058,.073,shade);
  for(const s of [-1,1]){
    const a=x+1.435*s;
    k.box(a,h+.485,.385,.093,.946,.843,milk);
    k.box(a,h+.948,.397,.124,.086,.838,jade);
    for(let j=1;j<7;j++){
      k.box(a-s*j*.22,h+.634,.786,.032,.585,.035,slate);
    }
  }
  if(!dry)return;
  const cloth=[0x718f9c,0xdcc8a3,0x9b5057,0x788674];
  rod(k,[x-1.429,h+1.97,.483],[x+1.429,h+1.956,.483],.009,shade);
  for(let j=0;j<3;j++){
    const l=x-1.259+j*.842,r=l+.646;
    const y=h+1.973-.014*j,b=y-.573-.122*((j+dry)%3);
    k.face([l+.047,b,.644],[r+.077,b,.578],[r,y,.481],[l,y,.481],cloth[(j+dry)%4],null,.76);
    for(const u of [l+.066,r-.066])k.box(u,y,.473,.027,.077,.053,milk);
  }
}
function entrance(k,h){
  k.box(0,h+1.419,.007,2.093,2.841,.02,shade);
  k.box(0,h+.042,.16,2.369,.121,.292,slate);
  for(const s of [-1,1]){
    k.box(.508*s,h+1.633,.063,.872,1.787,.055,0x36484a);
    k.box(.516*s,h+1.444,.106,.831,.057,.068,slate);
    k.box(.114*s,h+1.004,.153,.032,.384,.122,0xc29765);
    k.box(.993*s,h+1.449,.068,.088,2.87,.103,milk);
  }
  k.box(0,h+1.485,.062,.079,2.935,.11,milk);
  k.box(0,h+2.541,.073,2.041,.064,.114,milk);
}
export function* street(k,land,block){
  for(const s of [-1,1]){
    const a=s>0?0:180,z=49.376+8.042*s;
    for(const x of [-26.155,-6.07]){
      const y=land(x,z+s*.5);
      entrance(frame(k,[x,0,z+s*.316],a),y);
      const f=frame(k,[x,0,z+s*.352],a);
      for(let i=0;i<3;i++)f.box(0,5.143+3.071*i,.053,.069,1.761,.089,milk);
    }
    const f=frame(k,[0,0,z],a);
    for(const x of [1.845,-10.036,-21.988,-30.23]){
      for(let j=1;j<4;j++)balcony(f,s*x,1.379+3.016*j,j===2&&x> -19?s+2:0);
      yield;
    }
    const v=50.604+7.152*s,y=land(23.653,v+.43*s);
    entrance(frame(k,[23.653,0,v+.199*s],a),y);
    const t=frame(k,[23.653,0,v],a);
    t.box(0,2.672,.625,3.535,.197,1.341,shade);
    t.box(0,2.547,1.23,3.53,.216,.156,milk);
  }
  const x=4.667,z=51.209;
  const f=frame(k,[x,0,z],-90);
  bicycle(f,u=>land(x,z-u),0,0,0x254848);
  block(x,land(x,z)-.141,z,1.773,.455,1.378,-90);
}
