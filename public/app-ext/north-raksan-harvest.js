import {peppers,corn} from './north-raksan-braids.js';
import {rows} from './north-raksan-rows.js';
import {source} from './north-kimchaek-kit.js';

function strand(k,r,x,h,z,col,maize){
  const image=maize?corn:peppers;
  const a=maize?.152:.118,d=maize?.633+r()*.133:.96+r()*.391;
  k.box(x,h-.092,z,.012,.225,.016,0x876940);
  for(const t of [.08,1.235,2.387]){
    const e=Math.cos(t)*a,b=Math.sin(t)*a;
    k.face([x-e+.053,h-d,z-b],[x+e+.053,h-d,z+b],[x+e,h-.047,z+b],
      [x-e,h-.047,z-b],col,image,.778);
  }
}
export function* gather(k){
  const r=source(496);
  // Bright red on the short walls. The maize hangs in shorter
  // pairs with a wider space over the timber doors and each step.
  for(const [i,side,center,maize] of [
    [0,1,-1.788,false],[0,0,-5.811,true],[0,0,5.83,false],
    [1,-1,.165,false],[3,1,1.957,true],[4,1,.107,false],
    [5,0,4.16,true],[7,1,.046,false],[9,-1,-1.917,false],
    [10,1,1.12,true],[14,-1,-2,false],[15,1,1.71,false],
    [16,0,2.1,true],[2,0,-4.11,true],[12,-1,1.791,true]
  ]){
    const row=rows[i],[x,y,z,angle,w,d,h]=row;
    const v=(side?w:d)*.5+.248;
    const n=side&&i%3===1?11:7,l=(n+1)*.321;
    k.place(x,y-7.4,z,angle-side*90);
    k.box(center,h-.278,v,l,.066,.063,0x76513c);
    for(const dir of [-1,1]){
      const u=center+dir*l*.391;
      k.box(u,h-.264,v-.134,.064,.073,.377,0x70513b);
    }
    for(let j=0;j<n;j++){
      const u=center+(j-(n-1)*.5)*.317;
      strand(k,r,u,h-.287,v,r()<.5?0xf5e6d3:0xffffff,maize);
    }
    yield;
  }
  k.place(0,0,0,0);
}
