// Porcelain insulators above the service lane. A few of the
// shorter service poles carry a lamp over the cross street.
import {rod} from './north-moorings.js';
import {alley,side} from './north-pujon-track.js';
const ink=[501,68,0,0],steel=0x384040,clay=0xc1bca8;

export function lamps(T){
  const a=new Uint8Array(64*28*4);
  for(let i=61;i<64;i++)for(let j=7;j<=9;j++){
    a.set([246,169,83,255],4*((27-j)*64+i));
  }
  const m=new T.DataTexture(a,64,28);m.needsUpdate=true;
  return m;
}
export function* poles(k,g,block){
  let last;
  for(const x of [-97.2,-70.2,-43.7,-16.3,10.3,37.6,62.9,85.7]){
    const z=alley(x)+2.833,y=g(x,z),h=y+6.24;
    k.barrel(x,z,[[y-.25,.147,0x61584b],[y+.764,.124,0x9a9080],
      [h,.088,0x9d998e],[h+.122,.086,steel]],6);
    k.box(x,h-.22,z,.208,.109,1.162,steel);
    for(const s of side)k.box(x,h-.084,z+.427*s,.121,.206,.121,clay);
    block(x,y-.183,z,.301,.31,6.72);
    if(x===-16.3||x===37.6||x===-70.2){
      rod(k,[x,h-1.513,z],[x,h-1.121,z-.967],.054,steel);
      k.barrel(x,z-.943,[[h-1.309,.212,steel],[h-1.149,.089,steel]],8);
      k.box(x,h-1.32,z-.943,.17,.119,.17,0xffebc4,ink);
    }
    if(last)for(const s of side){
      const q=[x,h,z+s*.427],p=last[s>0?0:1];
      for(let i=1,a=p;i<=6;i++){
        const d=i/6,b=[p[0]+(q[0]-p[0])*d,
          p[1]+(q[1]-p[1])*d-2.738*d*(1-d),p[2]+(q[2]-p[2])*d];
        rod(k,a,b,.016,0x312d28);a=b;
      }
    }
    last=[[x,h,z+.427],[x,h,z-.427]];
    yield;
  }
}
