import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {matches,hall,wing,door,pillars,beams} from './north-mart-form.js';
import {frontage} from './north-mart-street.js';
import {returns} from './north-mart-returns.js';

export default Object.assign(draw,homes);
function draw(...args){
  if(!matches(args[0]))return homes(...args);
  const m=mason(hall,args);
  const base=Math.min(-3.4,args[4]-hall.y-.4);
  room(m,base);
  returns(m,args,base);
  frontage(m,base);
  return true;
}

// Keep a front room open to the road. Only the portion visible
// beyond the counters is furnished. The other doors stay shut.
function room({block,hit,face},base){
  const cream=0xe1e0d6,low=0xacb8b2,slab=0xd1cbc1;
  const stop=(x,z,w,d,h=4.37)=>hit(x,z,w,d,h);
  block(0,base,-11.89,32.22,-base,24.61,slab);
  block(0,0,-24.12,32.38,4.38,.24,cream);
  block(0,0,-23.977,32,1.14,.082,low);
  stop(0,-24.12,32.38,.24);
  for(const x of [-16.1,16.1]){
    block(x,0,-11.91,.2,4.38,24.12,cream);
    block(x*.992,0,-11.91,.089,1.14,24.12,low);
    stop(x,-11.91,.2,24.12);
  }
  for(const l of [-1,1]){
    const a=l<0?-54.06:16.2,b=l<0?-16.2:54.96;
    block((a+b)/2,base,-12,b-a,4.37-base,24,slab);
    stop((a+b)/2,-12,b-a,24,10.46);
  }
  block(0,4.36,-11.96,108.25,5.74,24.15,0xe7cb93);
  hit(0,-11.96,wing*2,24.15,10.39,4.35);
  face([[-16,4.334,.12],[-16,4.334,-24],[16,4.334,-24],[16,4.334,.12]],0xf1f2e9);
  for(const z of beams){
    block(0,4.06,z,32,.28,.468,cream);
    for(const x of pillars){
      block(x,0,z,.548,4.31,.548,cream);
      block(x,0,z,.59,.157,.59,0x848e88);
      stop(x,z,.57,.57);
    }
  }
  for(const x of pillars)block(x,4.115,-11.9,.41,.207,24,0xecece5);
  // Empty transom above the entrance, without a hit at street level.
  const h=3.24;
  hit(door,.14,6.56,.42,12.81,h);
  for(const [l,r] of [[-16,door-3.28],[door+3.28,16]])stop((l+r)/2,.137,r-l,.65,10.39);
}
