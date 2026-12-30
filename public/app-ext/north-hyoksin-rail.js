import {rod} from './north-moorings.js';
import {bicycle} from './north-parked-bike.js';
import {board} from './north-hyoksin-paint.js';
import {sides} from './north-hyoksin-hall.js';

const paint=[0x345962,0x4e473c,0x7e473b,0x313742];
export function* cycles(k,at,block){
  guide(k,at,block);
  let i=0;
  for(const d of sides){
    const z=21.473;
    for(const a of [13.19,15.286]){
      const x=a*d,b=z-.251;
      const h=at(x,z);
      for(const s of sides){
        const u=x+s*.716;
        rod(k,[u,at(u,b)-.08,b],[u,h+.768,b],.044,0x656067);
      }
      rod(k,[x-.725,h+.758,b],[x+.725,h+.758,b],.044,0x67656a);
      bicycle(k,at,x,z,paint[i++]);
      block(x,h-.157,z-.03,1.861,.724,1.419);
      yield;
    }
  }
}

// A folding board on the tree side of the footway. The lettering
// here is a station pointer, since the original text is cropped.
function guide(k,at,block){
  const x=-13.384,z=31.354,y=at(x,z),a=-30;
  k.place(x,y,z,a);
  const frame=0xd8d3bd;
  for(const d of sides){
    for(const s of sides)rod(k,[s*.297,-.094,.427*d],[s*.297,1.38,0],.044,frame);
    const p=(u,h)=>[u,h,d*(1.376-h)*.289];
    k.face(p(-.29,.137),p(.29,.137),p(.29,1.346),p(-.29,1.346),0xffffff,board);
    for(const h of [.117,1.351])rod(k,p(-.325,h),p(.325,h),.049,frame);
    rod(k,p(.295*d,.396),[.295*d,.396,-d*.278],.031,0x827b67);
  }
  k.place(0,0,0,0);
  block(x,y-.164,z,.685,.839,1.585,a);
}
