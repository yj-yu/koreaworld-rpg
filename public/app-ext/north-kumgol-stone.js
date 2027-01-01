import {stone,brick,plate} from './north-kumgol-paint.js';
import {sides,plaster} from './north-kumgol-blocks.js';
import {shutter} from './north-kumgol-glass.js';

// Set the footing below the lowest corner and carry the stone facing
// down past the ankle line. The uphill side has only a narrow reveal.
export function masonry(k,q){
  const {x,z,h,base,stripe,y,w,style}=q;
  const tint=style===3?0xbbc0bd:0xd7c6b1;
  k.place(x,y,z,90);
  k.box(0,h*.5,0,w,h,9.46,q.stucco,null,.82);
  k.box(0,.036,0,w+.11,.21,12.61,plaster);
  k.box(0,-.207,0,w+.05,.31,12.52,tint);
  for(const d of sides){
    k.place(x,y,z,d*90);
    const bottom=base-.375;
    for(let i=0;i<3;i++){
      k.front(w*(i-1)/3,bottom*.5-.18,6.236,w/3,-bottom-.36,tint,stone,.73);
    }
    for(let i=0;i<5;i++){
      const a=(i-2)*w*.193;
      if(i===2)continue;
      k.front(a,-.79,6.265,.73,.427,0x8b8580,shutter);
    }
    k.place(x,y,z,d===1?0:180);
    k.front(0,bottom*.5-.18,w*.5,12.473,-bottom-.36,tint,stone,.74);
    k.front(0,1.494,w*.5+.012,9.44,2.682,stripe,brick);
    if(w>30&&d===1)k.front(1.93,1.99,w*.5+.128,1.12,.32,0xffffff,plate);
  }
}
