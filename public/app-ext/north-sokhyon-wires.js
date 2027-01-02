import {shaft} from './north-pegae-tube.js';
import {ink,rubber,pearl} from './north-sokhyon-paint.js';

// Contact at t=4/11 is an actual vertex on each sagging wire.
export function power(k,ground,bus,solid){
  const pole=0x998f7d,strap=0x41484b;
  const x0=-9.631,x1=11.803,z=-3.773;
  const h=ground(x0,z)+6.13,H=ground(x1,z)+6.13;
  for(const x of [x0,x1]){
    const m=ground(x,z),v=m+6.13;
    solid(x,z,.169,.169,7.78);
    shaft(k,[x,m-.238,z],[x,v+1.57,z],.173,pole,9,.089,true);
    shaft(k,[x,m-.267,z],[x,m+.639,z],.211,0xada893,8,.203,true);
    for(let i=0;i<3;i++)shaft(k,[x,m+.635+i*.147,z],[x,m+.77+i*.147,z],.18,i===1?ink:pearl,8);
    for(const y of [v+.426,v+1.39])shaft(k,[x,y-.083,z],[x,y+.039,z],.141,strap,8);
    shaft(k,[x,v+.404,z+.164],[x,v+.404,-6.188],.055,strap,5);
    shaft(k,[x,v+1.354,z],[x,v+.405,-5.819],.035,strap,5);
    for(const w of [4.814,5.484]){
      shaft(k,[x,v,-w],[x,v+.427,-w],.02,strap,5);
      for(let i=1;i<=3;i++){
        const y=v+.096*i;
        shaft(k,[x,y,-w],[x,y+.055,-w],.082,0x9f6842,6,.041,true);
      }
    }
  }
  for(const d of [-1,1]){
    const w=-5.149+.335*d;
    let shoe,last;
    for(let i=0;i<=11;i++){
      const t=i/11;
      const a=[x0+t*(x1-x0),h*(1-t)+H*t-.636*t*(1-t),w];
      if(last)shaft(k,last,a,.018,ink,4);
      if(i===4)shoe=a;
      last=a;
    }
    const origin=bus(-.944,3.513,d*.343);
    const [x,y,a]=origin;
    k.box(x,y-.064,a,.547,.184,.15,strap);
    const [u,v]=shoe;
    shaft(k,origin,[u,v-.054,w],.053,0x475149,6,.027);
    shaft(k,[x+.376,y-.045,a],[x-.875,y+.362,a-.177],.047,rubber,6);
    k.box(u,v-.044,w,.262,.076,.071,0x6c5337);
    const back=bus(-5.701,3.003,d*.662);
    shaft(k,[u,v-.02,w],back,.016,rubber);
  }
}
