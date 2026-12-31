import {source} from './north-kimchaek-kit.js';
import {sides,edging} from './north-songgok-palette.js';
import {orchardTree} from './north-songgok-trees.js';

// The track enters at an angle, then runs between the two central
// rows. Leave the wedge to the east clear of the other village road.
function ridge(k,x,z,v,land,i){
  const p=(u,t,h)=>[u,land(u,t)+h,t];
  const w=1.528;
  for(const d of sides){
    const a=x+d*w;
    k.face(p(a,z,.036),p(a,v,.036),p(x,v,.106),p(x,z,.106),
      i%2?0x856446:0x8f6f51,null,.922);
    if(i<6){
      const s=x+d*(w+.105);
      k.face(p(a,v,.036),p(a,z,.036),p(s,z,.262),p(s,v,.239),0xdedeae,edging);
    }
  }
}
export function* grove(k,land,block,fruit){
  k.place(0,0,0,0);
  const rand=source(734867);
  for(const d of sides){
    for(let i=0;i<19;i++){
      const x=-3.649+d*(5.893+i*6.36),stop=Math.max(-170.134,(x-130)*1.33);
      const head=-20.825+(i%3)*.327;
      if(stop>=head-6)continue;
      const step=i<6?3.337:i<10?4.317:7.324;
      for(let z=head+2.152;z>stop+.024;z-=step){
        ridge(k,x,z,Math.max(z-step,stop),land,i);
        if(i<6)yield;
      }
      yield;
      for(let j=0;j<36;j++){
        const v=head-4.331*j;
        if(v<=stop+1.67)break;
        // Leave the same two breaks in all the rows for picking lanes.
        if(j===9||j===22)continue;
        const u=x+(rand()-.5)*.665,z=v+(rand()-.5)*.582;
        const level=i<3&&j<4?2:i<6&&j<9?1:0;
        const h=land(u,z),w=3.427+.871*rand();
        orchardTree(k,u,h,z,w,rand,level,fruit);
        if(level)block(u,h,z,.253,.254,1.843);
        if(level===2||j%7===5)yield;
      }
    }
  }
}
