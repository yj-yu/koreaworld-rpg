import {setts,pebble} from './north-ragwon-paint.js';

const {max,abs}=Math;
export function bend(u){
  if(u<=95)return 58.5+.00121*(u-5)*(u-5);
  const t=Math.min(1,(u-95)/35);
  return 66+(1-t)**2*(2.301+12.225*t);
}
const riser=.139,drop=5*riser;
const cuts=[-42,0,21,47,77];
export const beachY=(ground,u)=>max(1.433,ground(u,bend(u)+15)+.117);

export const quayY=(ground,u)=>beachY(ground,u)-drop;

export function* quay(k,ground,surface){
  function pave(a,b,c,d,col,print){
    k.face(a,b,c,d,col,print,print?.943:.995);
    surface.top(a,b,c,d);
  }
  function step(x,t,h=0){
    const neck=max(0,(x-115)/15);
    const z=bend(x)+t*(1-.38*neck);
    const fade=max(0,Math.min(1,(-78-x)/5));
    const raise=h+.069*fade;
    return [x,ground(x,z)+raise,z];
  }
  function roadStrip(a,b,p,q,h,col,art){
    pave(step(a,p,h),step(a,q,h),step(b,q,h),step(b,p,h),col,art);
  }
  function wall(a,b,p,h,y,col){
    k.face(step(a,p,h),step(b,p,h),step(b,p,y),step(a,p,y),col);
  }
  function promenade(a,b){
    const left=beachY(ground,a),right=beachY(ground,b);
    const r=(x,t,h)=>[x,(x===a?left:right)+h,bend(x)+t];
    function slab(p,q,h,col){
      pave(r(a,q,h),r(b,q,h),r(b,p,h),r(a,p,h),col,setts);
    }
    slab(15,21.72,0,0xfaf0da);
    slab(21.72,22,0,0xb39c83);
    for(let i=0;i<5;i++){
      const p=22+i*.68,h=-riser*i;
      k.face(r(a,p,h-riser),r(b,p,h-riser),r(b,p,h),r(a,p,h),0xb19e85);
      slab(p,p+.68,h-riser,0xf0e6d8);
    }
    slab(25.4,29.73,-drop,0xe0dacc);
    slab(29.73,30,-drop,0xf1eadc);
    k.face(r(a,30,-5),r(b,30,-5),r(b,30,-drop),r(a,30,-drop),0x898482,pebble,.36);
    k.face(r(b,15,-1.22),r(a,15,-1.22),r(a,15,0),r(b,15,0),0xdacdb9);
    for(const x of [a,b]){
      if(abs(x+54)>.01&&abs(x-100)>.01)continue;
      k.face(r(x,15,-5),r(x,30,-5),r(x,30,-drop),r(x,15,0),0xb8ad9b,pebble);
      for(let j=0;j<6;j++){
        const t=22+j*.68,h=-riser*j;
        k.face(r(x,j?t-.68:15,-.83),r(x,t,-.83),r(x,t,h),r(x,j?t-.68:15,h),0xb1a69b);
      }
    }
  }
  const edge=[130,-89.5,-86,-82,-62,-58,-54,100,...cuts.flatMap(x=>[x-1.31,x+1.31])];
  const xs=new Set(edge);
  for(let u=-80;u<=128;u+=4)xs.add(u);
  const list=[...xs].sort((a,b)=>a-b);
  for(let i=1;i<list.length;i++){
    const a=list[i-1],b=list[i],u=(a+b)*.5;
    // Split the uphill asphalt where it crosses the relief grid.
    // A long diagonal spanning the crest lets the grass show through.
    const ridge=x=>max(-3.57,Math.min(3.57,60-bend(x)));
    for(const s of [-1,1]){
      const w=s*3.786,h=.103;
      pave(step(a,ridge(a),h),step(a,w,h),step(b,w,h),step(b,ridge(b),h),0x505458);
      roadStrip(a,b,s*3.786,s*4,.103,0xa59888);
      wall(a,b,s*4,.062,.136,0x928876);
      const p=s<0?-6.31:4.45;
      const cross=s<0&&(abs(u+21)<3.2||abs(u-21)<3.42||abs(u-73)<3.19);
      roadStrip(a,b,s*4,p,.136,cross?0x8f8e89:0xe4ddd1,s<0&&!cross?setts:null);
      wall(a,b,p,-.114,.136,0xc7bbab);
    }
    if(u>=-54&&u<=100){
      promenade(a,b);
      if(cuts.some(x=>abs(u-x)<1.31)){
        roadStrip(a,b,4.45,9.71,.124,0xe9e2d6,setts);
        pave(step(a,9.71,.124),[a,beachY(ground,a),bend(a)+15],
          [b,beachY(ground,b),bend(b)+15],step(b,9.71,.124),0xebe5d9,setts);
      }
    }
    if(i%5===0)yield;
  }
}
