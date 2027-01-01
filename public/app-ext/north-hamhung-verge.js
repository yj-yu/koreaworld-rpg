import {frame} from './north-kimchaek-kit.js';
import {slabs} from './north-hamhung-sheet.js';

function grille(k){
  k.box(0,.005,.303,.722,.06,.016,0x656463);
  k.box(0,-.018,0,.729,.055,.574,0x353432);
  for(let j=-4;j<=4;j++)k.box(.078*j,.021,0,.029,.037,.566,0x6b6761);
  for(const s of [-1,1])k.box(0,.015,.281*s,.729,.037,.046,0x817c70);
}

export function* verge(k,{ground}){
  const strips=[];
  for(let u=-34;u<34;u++){
    const x=u+.5,z=11.794;
    const h=ground(x,z),pitch=Math.atan(ground(x+.498,z)-ground(x-.498,z));
    const q=frame(k,[x,h,z],0,0,pitch);
    const gap=Math.abs(x)<2;
    strips.push({base:h,slope:Math.tan(pitch),gap});
    q.box(0,gap?.036:.071,0,1,gap?.113:.159,1.413,gap?0x968d82:0x828346);
    if(!gap){
      for(const a of [-1,1])q.box(0,.052,a*.688,.985,.216,.171,0xb6b1a6);
      for(let j=0;j<9;j++){
        const v=.432*Math.sin(u*167+j*58.12),w=(j-4)*.107;
        q.face([w-.052,.133,v],[w+.057,.133,v],
          [w+.123,.284+.042*Math.cos(j*38),v+.019],[w,.219,v],j%3?0x948445:0x6d7c40);
      }
    }else{
      q.face([-.5,.096,-.72],[-.5,.096,.72],[.5,.096,.72],[.5,.096,-.72],0xfff5e8,slabs);
      if(x===-1.5)grille(frame(q,[0,.095,0]));
    }
    if(u%3===0)yield;
  }
  return strips;
}
