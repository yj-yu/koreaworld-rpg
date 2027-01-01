import {fittings} from './north-fuel-fittings.js';
import {bicycle} from './north-parked-bike.js';
import {rod} from './north-moorings.js';
import {base} from './north-fuel-masts.js';
import {lip} from './north-fuel-apron.js';
import {can} from './north-fuel-drums.js';

const red=0xbe2b23,brass=0xb89053,tar=0x272d2a;
function* bottle(k,x,z){
  k.barrel(x,z,[[base,.117,tar],[base+.064,.122,red],
    [base+.53,.122,red],[base+.589,.078,red],[base+.607,.038,brass],[base+.683,.032]],12);
  yield;
  k.box(x+.048,base+.708,z,.215,.026,.045,tar);
  rod(k,[x-.063,base+.699,z],[x+.136,base+.761,z],.013,red);
  const p=(a,b)=>[x+a,base+b,z+.047];
  rod(k,p(-.029,.669),p(-.126,.628),.014,tar);
  rod(k,p(-.126,.628),p(-.144,.541),.012,tar);
  rod(k,p(-.144,.541),p(-.164,.208),.011,tar);
  rod(k,p(-.164,.277),p(-.189,.132),.022,tar);
  k.front(x,base+.388,z+.125,.109,.202,0xe8dfca);
  for(let i=0;i<5;i++)k.front(x,base+.413-.021*i,z+.13,.081,.006,0x645f53);
  yield;
}

export function* kit(k,{row,tiled},block){
  k.box(0,base+.417,row-.164,.873,.835,.104,red);
  k.box(0,base+.03,row+.031,.887,.053,.514,0xa03627);
  for(const s of [-1,1]){
    yield* bottle(k,s*.204,row+.077);
    k.box(s*.426,base+.447,row,.031,.884,.44,red);
  }
  k.box(0,base+.877,row,.972,.077,.542,0xb73021);
  block(0,row,.989,.553,base+.92);
  if(!tiled)return;
  const x=-7.672,z=4.794;
  bicycle(k,()=>lip,x,z,0x3b5c4d);
  yield;
  yield* fittings(k,x,z);
  k.place(x-.534,lip+.799-base,z,0);
  k.box(0,base-.014,0,.462,.037,.513,0x8c6b4a);
  for(const s of [-1,1]){
    yield* can(k,0,s*.127,s>0);
    for(const v of [-1,1]){
      const start=[s*.15,base-.043,v*.228];
      const tip=[s*.081,base+.489,v*.087];
      rod(k,start,tip,.014,0x654824);
      rod(k,tip,[s*.081,base+.489,0],.014,0x634925);
    }
  }
  k.place(0,0,0,0);
  block(x,z,1.914,.551,lip+1.351);
}
