import {rod} from './north-moorings.js';
import {porcelain} from './north-fuel-slabs.js';
import {lip} from './north-fuel-apron.js';

export const base=lip+.171;
const cream=0xe5e7d8,red=0xac3630,dark=0x494f4d;
function* column(k,x,z,h,tiled){
  const n=tiled?8:16,tau=Math.PI*2;
  k.box(x,base+.087,z,.662,.174,.662,dark);
  const r=tiled?.303:.263;
  const p=(i,y,d)=>[x+d*Math.cos(i*tau/n),y,z-d*Math.sin(i*tau/n)];
  for(let i=0;i<n;i++){
    for(let j=0;j<3;j++){
      const a=base+.167+(h-base-.208)*j/3,b=base+.167+(h-base-.208)*(j+1)/3;
      const d=j===2?.104:0;
      k.face(p(i,a,r),p(i+1,a,r),p(i+1,b,r+d),p(i,b,r+d),
        i%3===1?0xefeee5:0xfffdf6,tiled?porcelain:null,.904);
    }
    if(i%8===7)yield;
  }
  for(const [y,thick,col] of [[.204,.192,red],[.464,.133,dark],[.617,.071,0xe6b344]]){
    k.barrel(x,z,[[base+y,r+.019,col],[base+y+thick,r+.019]],n);
    yield;
  }
}
function guard(k,x,z){
  for(const s of [-1,1]){
    const v=z+s*.421;
    for(const [y,h,col] of [[0,.23,red],[.23,.153,cream],[.383,.16,red],[.543,.084,cream]]){
      rod(k,[x,lip+y,v],[x,lip+y+h,v],.049,col);
    }
    k.box(x,lip+.026,v,.182,.052,.182,dark);
  }
  k.box(x,lip+.631,z,.101,.103,.945,red);
  k.box(x,lip+.302,z,.073,.073,.811,cream);
}
export function* masts(k,{height,col,row,tiled},block){
  for(const side of [-1,1]){
    const z=row*side,a=col+1.111;
    k.box(0,lip+.082,z,2*a,.167,1.394,0x8e8778);
    k.box(0,base-.042,z,2*a+.117,.084,1.448,0xd9c6a1);
    block(0,z,2*a+.117,1.448,base);
    for(const s of [-1,1]){
      yield* column(k,col*s,z,height,tiled);
      block(col*s,z,.639,.639,height);
      guard(k,(a+.157)*s,z);
      block((a+.157)*s,z,.203,.978,lip+.694);
      yield;
    }
  }
}
