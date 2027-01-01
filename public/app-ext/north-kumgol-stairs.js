import {sides,plaster} from './north-kumgol-blocks.js';
import {stone,gravel} from './north-kumgol-paint.js';

const half=1.184,first=1.49,back=-1.47,tread=.309;
const cast=0xb8b4a9,cap=0xeee9dc;
export function flight(q,read){
  const u=q.x-7.92,z=q.z,y=q.y+.142;
  // Size the stair from the lower outer corner of the last tread.
  let count=3,drop,end;
  for(;count<=32;count++){
    end=first+tread*count;
    const ground=Math.min(read(u-half,z+end),read(u,z+end),read(u+half,z+end));
    drop=(y-ground-.056)/count;
    if(drop<.169)break;
  }
  return {u,z,y,drop,count,end};
}
function cheeks(k,block,a,lo){
  const {u,z,y,end,drop,count}=a;
  const high=.72,low=high-drop*count;
  for(const d of sides){
    const x=d*(half+.09);
    for(const t of sides){
      const b=x+t*.1;
      k.face([b,lo,end],[b,lo,first],[b,high,first],[b,low,end],cast,stone);
    }
    k.front(x,(lo+low)*.5,end,.2,low-lo,cast,stone);
    k.face([x-.122,low,end],[x+.122,low,end],
      [x+.122,high,first],[x-.122,high,first],cap);
    block(u+x,y+lo,z+(first+end)/2,.192,end-first,high-lo);
    for(const t of [first+.113,end-.119]){
      const h=high+(low-high)*(t-first)/(end-first);
      k.box(x,h-.11,t,.307,.511,.292,plaster);
      k.box(x,h+.173,t,.33,.079,.33,cast);
    }
    if(d>0)continue;
    k.box(x,(high+lo)/2,.01,.212,high-lo,first-back,cast,stone);
    k.box(x,high+.026,.01,.263,.073,first-back,cap);
    block(u+x,y+lo,z+.01,.197,first-back,high-lo);
  }
}
export function stairs(k,q,read,block){
  const a=flight(q,read),{u,z,y,end,count,drop}=a;
  k.place(u,y,z,0);
  const b=q.x-u-6.132,lo=Math.min(q.base-.71,read(u-1.51,z+end)-y-.67);
  k.box((b-half)*.5,lo*.5,.01,b+half,-lo,first-back,cast,stone);
  k.box((b-half)*.5,.29,back,b+half,.72,.201,cast,stone);
  k.box((b-half)*.5,.661,back,b+half+.067,.086,.242,plaster);
  block(u+(b-half)*.5,y+lo,z+back,b+half,.198,.72-lo);
  for(let i=0;i<count;i++){
    const v=first+tread*i,h=-(i+1)*drop,l=i===count-1?lo:h-drop;
    k.front(0,(h+l)*.5,v+tread,2*half,h-l,cast);
    k.face([-half,h,v+tread],[half,h,v+tread],[half,h,v],[-half,h,v],cap,gravel);
  }
  // Stop the cheeks one tread early, leaving space for the turn.
  cheeks(k,block,{...a,count:count-1,end:end-tread},lo);
  for(const d of sides){
    const b=d*half,h=-drop*count;
    k.face([b,lo,end],[b,lo,end-tread],[b,h,end-tread],[b,h,end],cast);
  }
  block(u+(half+b)*.5,y+lo,z+first,b-half,.118,.38-lo);
  k.box((half+b)*.5,.123,first,b-half,.507,.173,cast);
  return (x,v)=>{
    const t=v-z;
    if(t<back||t>end||x<u-half||x>u+(t>first?half:b))return;
    const j=Math.min(count,Math.max(0,Math.floor((t-first)/tread)+1));
    return Math.max(y-drop*j,read(x,v));
  };
}
