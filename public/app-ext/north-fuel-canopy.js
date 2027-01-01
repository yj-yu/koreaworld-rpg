import {bay,cage} from './north-fuel-truss.js';
import {ribs} from './north-fuel-dials.js';
import {title} from './north-fuel-signs.js';
import {rod} from './north-moorings.js';

export function* canopy(k,spans,block){
  const {width,depth,height,blue,arch,tiled}=spans;
  const curve=bay(spans);
  yield* cage(k,spans,curve);
  const {p,x,z0}=curve;
  for(let i=1;i<x.length;i++){
    const a=p(i-1,depth,1),b=p(i,depth,1),c=p(i,-depth,1),d=p(i-1,-depth,1);
    const lift=([x,y,z])=>[x,y+.173,z];
    k.face(lift(a),lift(b),lift(c),lift(d),tiled?0x7cc1d8:0x5596b9,ribs);
    k.face(d,c,b,a,0xd0d5d4,ribs);
    for(const [l,r] of [[a,b],[c,d]]){
      k.face(l,r,lift(r),lift(l),blue);
      rod(k,lift(l),lift(r),.044,blue);
    }
    block((x[i-1]+x[i])/2,0,x[i]-x[i-1],2*depth,
      Math.max(a[1],b[1])+.173,Math.min(a[1],b[1])-1.12,a[1]-b[1]);
    if(i%3===0)yield;
  }
  for(const s of [-1,1]){
    k.place(0,0,0,s===1?0:180);
    const d=arch?.16:tiled?.862:1.317;
    const y=z0+.108-d/2,col=tiled?0xdce8d7:blue;
    if(!arch)k.box(0,y,depth+.047,2*width+.14,d,.157,col,null,.86);
    k.box(width+.012,y,0,.143,d,2*depth+.064,col);
    k.box(width+.036,z0+.13,0,.139,.096,2*depth+.144,blue);
    if(arch){
      for(let i=-3;i<=3;i++){
        k.box(i*1.103,z0+.561,depth+.054,.063,1.358,.097,0x929a8f);
      }
    }else{
      k.box(0,z0+.137,depth+.084,width*2+.212,.089,.167,blue);
      k.box(0,y-d*.487,depth+.089,width*2+.173,.096,.097,tiled?blue:0x81a5b2);
    }
    const h=arch?z0+.526:y+.009;
    const w=arch?7.42:tiled?4.62:5.923;
    k.front(0,h,depth+.193,w,w*.191,0xfffefa,title);
    yield;
  }
  k.place(0,0,0,0);
}
