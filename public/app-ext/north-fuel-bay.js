import {mirror,curtain} from './north-fuel-glass.js';
const trim=0x347556,white=0xf1f2e3;
export function* sash(k,x,n){
  const z=.026,w=2.867;
  k.box(x,1.895,z,w,1.84,.136,0x244734);
  for(let i=-1;i<2;i++){
    const a=x+i*.902;
    k.front(a,1.671,z+.073,.869,1.253,0xf8ebd4,i===0||n%2===0?mirror:curtain);
    k.front(a,2.522,z+.078,.866,.366,0xc8e4cd,mirror);
    k.box(a-.447,1.894,z+.107,.06,1.69,.069,trim);
    k.box(a+.41,1.624,z+.113,.028,.21,.075,0xd4d2bf);
    if(i===0)yield;
  }
  for(const h of [1.016,2.314,2.762])k.box(x,h,z+.111,w,.078,.061,trim);
  k.box(x,.891,z+.133,w+.312,.097,.335,white);
  for(let i=0;i<13;i++){
    k.box(x+(i-6)*.204,1.771,z+.206,.016,1.606,.016,0x7a8c7c);
  }
  for(const y of [1.039,1.981,2.517])k.box(x,y,z+.216,w,.033,.034,0x667e6d);
  yield;
}
export function* door(k,x){
  k.box(x,1.597,.044,2.28,2.691,.135,trim);
  for(const i of [-1,1]){
    const a=x+i*.537;
    k.front(a,1.581,.123,.995,2.398,white,mirror);
    k.box(a,.596,.144,.996,.491,.087,0x4a8568);
    k.box(a,2.47,.134,.996,.087,.071,trim);
    const u=x+i*.113;
    k.box(u,1.445,.262,.037,.489,.046,white);
    for(const t of [1.227,1.668])k.box(u,t,.216,.038,.044,.127,white);
  }
  for(let i=0;i<2;i++){
    k.box(x,.077+i*.17,.64-i*.232,2.822-i*.151,.171,1.344-i*.469,0x969995);
  }
  k.box(x,2.985,.86,3.154,.123,1.97,white);
  k.box(x,3.053,.856,3.22,.127,2.037,trim);
  yield;
}
