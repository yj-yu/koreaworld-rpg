import {boards,blocks} from './north-raksan-print.js';
import {bays} from './north-raksan-rows.js';

const enamel=[0x426462,0x4c6877,0x745e48,0x946c52];
const stone=0xb6ab98,white=0xd7d8cf;

function sash(k,x,y,z,w,h,paint,deep){
  for(const d of [-1,1]){
    k.front(x+d*(w*.5+.028),y,z,.088,h+.15,paint);
    k.front(x,y+d*h*.5,z,w,.092,paint);
  }
  k.front(x,y,z+.014,.055,h,white);
  k.front(x,y+.256*h,z+.017,w,.056,white);
  if(deep){
    k.box(x,y-h*.5-.021,z+.028,w+.223,.076,.171,stone);
    k.front(x-w*.245,y+.351*h,z+.018,.036,h*.24,paint);
    k.front(x+w*.245,y+.351*h,z+.018,.036,h*.24,paint);
  }
}

export function joinery(k,row,i){
  const [x,y,z,angle,w,d,h]=row;
  const tint=enamel[i%4],n=bays(w),v=d*.5;
  const color=i%2?0x75978a:0x876d56;
  for(let j=0;j<n;j++){
    const u=w*((j+.5)/n-.5);
    k.front(u,-.954,v+.101,w/n,1.961,stone,blocks,.736);
    if(j===1||n>4&&j===n-2){
      k.front(u,.929,v+.117,.887,1.759,color,boards);
      k.front(u,1.704,v+.129,.742,.457,0x425357);
      k.front(u,1.704,v+.146,.063,.457,tint);
      k.box(u+.311,1.017,v+.166,.042,.149,.077,0xcca968);
      k.box(u,.041,v+.173,1.171,.122,.34,0x9d927e);
    }else sash(k,u,1.426,v+.126,1.245,1.252,tint,true);
    k.front(u,-.951,-v-.093,w/n,1.937,stone,blocks,.77);
    if(j%2===1&&i!==6&&i<17)sash(k,u,1.474,-v-.126,1.211,.998,tint,false);
  }
  k.box(0,h-.118,v+.052,w+.403,.193,.134,tint);
  for(const dir of [-1,1]){
    k.place(x,y-7.4,z,angle-90*dir);
    for(const sign of [-1,1]){
      k.front(sign*d*.25,-.947,w*.5+.095,d*.505,1.965,stone,blocks,.714);
    }
    if(i%3!==1)sash(k,0,1.477,w*.5+.118,.86,.86,tint,false);
  }
}
