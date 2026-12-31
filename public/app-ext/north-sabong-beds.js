import {rod} from './north-moorings.js';
import {earth} from './north-sabong-prints.js';

// Low white linked posts along the planted edge. One continuous
// footprint per bed keeps the space in front of the shops clear.
const lime=0xe7e3d0,grey=0xb5a998;
function edge(k,x,z,y,w,d,back=false){
  k.box(x,y+.012,z,w,.233,d,back?grey:lime);
  k.box(x,y+.151,z,w+.011,.056,d+.023,back?lime:0xece8da);
}
function* chain(k,a,b,h,v){
  const n=Math.round((b-a)*.463);
  for(let i=0;i<=n;i++){
    const w=(b-a)/n,x=a+i*w;
    k.box(x,h+.413,v,.136,.826,.136,lime);
    k.box(x,h+.793,v,.186,.058,.19,0xb8ad91);
    k.box(x,h+.854,v,.173,.076,.176,0xf3f1dd);
    k.box(x,h+.645,v,.213,.073,.097,0x938878);
    if(i===n)break;
    const at=t=>[x+w*t,h+.653-1.292*t*(1-t),v];
    for(let j=0;j<10;j++){
      rod(k,at(j*.1),at((j+1)*.1),.021,j%3===1?0xbfbcb1:lime);
    }
    if(i%3===1)yield;
  }
}
function plant(k,x,h,v,w){
  k.box(x,h-.046,v,w,.271,1.946,grey);
  const z=v+.966,r=v-.966;
  for(let j=0;j<w;j+=2){
    const a=x-w*.5+j,b=Math.min(a+2,x+w*.5),y=h+.118;
    k.face([a,y,z],[b,y,z],[b,y,r],[a,y,r],0xffffff,earth);
  }
  for(const s of [-1,1]){
    edge(k,x,v+s*.959,h,w+.093,.11);
    edge(k,x+s*w*.5,v,h,.113,1.846,true);
  }
}
export function* beds(k,block,west,east){
  const trees=[],shrubs=[];
  for(const [z,dir,read,plots] of [
    [8.14,1,west,[[-34,-28],[-21,-9],[-2,7],[17,23]]],
    [-31.86,-1,east,[[-19,-10],[-2,6]]]
  ]){
    for(const [a,b] of plots){
      const x=(a+b)/2,w=b-a;
      const h=Math.max(read(a,z),read(b,z));
      block(x,h,z,w+.21,2.304,.89);
      plant(k,x,h,z,w);
      yield* chain(k,a+.162,b-.162,h,z-dir*.904);
      const n=w<8?1:2;
      for(let i=0;i<n;i++){
        const u=x+(i-(n-1)/2)*w*.49;
        trees.push([u,h+.118,z+.059]);
        for(const s of [-1,1])shrubs.push([u+s*1.467,h+.118,z-.167*dir]);
      }
      yield;
    }
  }
  return {trees,shrubs};
}
