import {peaks} from './north-kumgol-peaks.js';
import {sides,plaster,snow} from './north-kumgol-blocks.js';
import {metal} from './north-kumgol-paint.js';

export function roof(k,q,frost){
  const {x,y,z,w,h,tin,i}=q;
  k.place(x,y+h,z,90);
  peaks(k,q,frost);
  const span=w*.5+.459;
  const e=frost?.193:.153,r=e+2.16;
  if(!frost){
    k.box(0,.01,0,2*span,.246,13.49,plaster);
    for(const d of sides){
      const u=d*span;
      k.face([u,.103,-6.74],[u,.103,6.74],[u,2.36,0],null,q.stucco);
      k.front(0,.081,6.767*d,w+.98,.14,0x5d5250);
      for(const j of sides){
        const t=j*6.779;
        k.face([u+.02*d,.111,t],[u+.02*d,2.28,0],
          [u+.02*d,2.46,0],[u+.02*d,.292,t],plaster);
      }
    }
    k.box(0,2.387,0,w+.997,.19,.243,tin);
    for(let j=0;j<3;j++){
      const u=(j-1)*w*.263+.36*(i%2);
      k.box(u,1.838,-1.96,.784,2.416,1.09,q.brick);
      k.box(u,3.047,-1.96,.794,.183,1.111,0x554640);
      k.box(u,3.202,-1.96,.993,.131,1.31,plaster);
    }
  }
  for(const d of sides){
    const p=(t,j)=>[t*span,j?r:e,j?0:d*6.781];
    k.face(p(-1,0),p(1,0),p(1,1),p(-1,1),frost?snow:tin,frost?null:metal);
  }
}
