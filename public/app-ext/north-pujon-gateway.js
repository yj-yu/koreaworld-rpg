import {plank,stone,siding,left,right} from './north-pujon-paint.js';
import {rod} from './north-moorings.js';
import {line,side} from './north-pujon-track.js';

const brick=0xa15440,cedar=0x5e4534,iron=0x413832;
function gate(k,block,g,s,c,v){
  const x=c+3.582*s,y=g(x,v);
  const b=(h,w,d,a,col,t)=>k.box(x,y+h,v,w,a,d,col,t);
  b(.082,.994,1.037,.438,0x9b9383);
  b(1.773,.832,.875,3.215,brick,stone);
  b(3.275,.912,.956,.131,0xa26146);
  b(3.484,1.095,1.103,.181,0x564c44);
  b(3.646,.853,.874,.157,0x67584b);
  k.front(x,y+1.881,v+.466,.427,1.792,0xa63224);
  k.front(x,y+1.86,v+.503,.313,1.571,0x742b20);
  block(x,y-.21,v,1.061,1.11,3.949);
  // Swing both leaves back against the yard side of the posts.
  const turn=80*s,a=turn*Math.PI/180,u=x-1.623*s*Math.cos(a);
  const z=v-1.624*s*Math.sin(a)-.574;
  k.place(u,y+.474,z,turn);
  k.box(0,1.365,0,3.21,2.042,.137,0x73635b,plank);
  for(const h of [.541,1.932]){
    k.box(0,h,0,3.24,.163,.217,cedar);
    for(const sign of side)k.box(1.441*sign,h,.111,.116,.086,.089,iron);
  }
  rod(k,[-1.46*s,.534,.112],[1.48*s,1.989,.112],.071,cedar);
  k.place(0,0,0,0);
  block(u,y-.174,z,3.26,.244,3.019,turn);
}

export function* entrance(k,block,g){
  const v=10.962,c=line(v);
  for(const s of side){
    gate(k,block,g,s,c,v);
    for(let i=0;i<9;i++){
      const a=c+s*(3.992+2.034*i),b=a+s*2.034;
      const ya=g(a,v),yb=g(b,v),x=(a+b)/2,y=(ya+yb)/2;
      const p=(u,h)=>[u,u===a?ya+h:yb+h,v];
      k.face(p(a,-.138),p(b,-.138),p(b,1.592),p(a,1.592),0xcac6b8,plank,.69);
      rod(k,p(a,1.559),p(b,1.559),.079,cedar);
      k.box(b,y+.679,v,.116,1.789,.19,cedar);
      block(x,y-.169,v,2.041,.225,1.828);
    }
    const u=c+s*9.578,h=g(u,v)+2.325;
    k.box(u,h,v+.084,7.856,1.009,.169,iron);
    k.front(u,h,v+.19,7.688,.874,0xffffff,s===-1?left:right);
    for(const t of side)k.box(u+t*3.341,h-.512,v+.056,.091,1.652,.126,cedar);
    yield;
  }
}
