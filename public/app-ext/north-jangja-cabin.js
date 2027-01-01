import {bridge} from './north-jangja-bridge.js';
import {upper,deck,roof,pivot,side} from './north-jangja-berth.js';
import {glass,white,steel,gold,red,blue} from './north-jangja-paint.js';

const zinc=0xeeeae1,mint=0x769b95,green=0x2c5151,brass=0xe9ba74;
function stripe(k,u,h,v,w,d,s,ink){
  const a=[u,h,v],b=[u+w,h,v],c=[u+w-.634,h+d,v],e=[u-.634,h+d,v];
  if(s>0)k.face(a,b,c,e,brass,ink);
  else k.face(b,a,e,c,brass,ink);
}

export function* cabin(k){
  yield* bridge(k);
  const left=-7.56,right=29.623,span=right-left,x=(left+right)*.5;
  for(const s of side){
    const v=pivot+s*4.156;
    k.box(x,upper+.282,v,span+.17,.584,.154,zinc);
    k.box(x,upper+2.584,v,span+.18,.377,.142,green);
    for(let j=0;j<20;j++){
      const l=left+j*span/20,r=l+span/20;
      k.box(l,upper+1.48,v,.106,1.987,.206,mint);
      const u=(l+r)*.5;
      const a=[l+.059,upper+.566,v],b=[r-.055,upper+.566,v];
      const c=[r-.055,upper+2.418,v],d=[l+.059,upper+2.418,v];
      if(s>0)k.face(a,b,c,d,0xcad5d8,glass);
      else k.face(b,a,d,c,0xc3d6d5,glass);
      k.box(u,upper+2.096,v+s*.032,1.791,.064,.082,green);
      k.box(u,upper+2.214,v+s*.036,1.65,.101,.046,0xf8eacc,j%3?white:gold);
      k.box(u,upper+.093,pivot+s*4.914,1.817,.088,.096,zinc,white);
      if(j%7===6)yield;
    }
    k.box(x,upper+2.821,pivot+s*4.683,span+.497,.067,.127,brass,gold);
    k.box(x,upper-.169,pivot+s*4.963,span+.506,.105,.125,mint,white);
    // The diagonal stripes stand on a narrow raked pillar between
    // the entrance and the central dining windows.
    k.box(7.427,upper+1.354,pivot+s*4.194,1.961,3.045,.266,green);
    k.box(8.073,deck+1.463,pivot+s*4.266,1.961,3.112,.312,green);
    for(let i=0;i<3;i++){
      const u=7.241+i*.428;
      stripe(k,u,upper-.187,pivot+s*4.346,.212,3.121,s,gold);
      stripe(k,u+.646,deck-.146,pivot+s*4.441,.212,3.132,s,gold);
    }
  }
  yield;
  for(let j=0;j<3;j++){
    const x=-1.722+j*6.355;
    k.box(x,roof+.61,pivot,2.459,.569,2.996,zinc,steel);
    k.box(x,roof+.938,pivot,2.618,.196,3.15,green);
    k.box(x,roof+1.05,pivot,2.546,.076,3.04,mint);
  }
  for(const s of side){
    k.box(25.713,roof+.223,pivot+3.395*s,.269,.614,.298,green);
    k.box(25.713,roof+.586,pivot+3.395*s,.237,.145,.283,
      s<0?0x257e74:0xeb3735,s<0?blue:red);
  }
}
