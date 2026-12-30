import {sides,plaster} from './north-kumgol-blocks.js';
import {sash} from './north-kumgol-bays.js';
import {seed,brick} from './north-kumgol-paint.js';

export function ends(k,q){
  const {x,y,z,h,n,w,i}=q,r=seed(2837+554843*i);
  for(const d of sides){
    k.place(x,y,z,d>0?0:180);
    const p=w*.5;
    k.front(0,h*.5,p+.051,5.56,h-.14,q.style%2?q.brick:q.stucco,brick,.75);
    for(const t of sides){
      k.front(t*2.79,h*.5,p+.072,.132,h-.18,plaster);
      k.front(t*5.17,h*.5,p+.091,.093,h-.05,0x69635b);
    }
    for(let j=0;j<n;j++){
      sash(k,3.86,j*2.91+1.506,p+.136,r,1.18);
      if(q.style%2===0)sash(k,-3.86,j*2.91+1.506,p+.136,r,1.18);
    }
  }
}
