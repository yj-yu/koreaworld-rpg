// Two roof lines beside the lane, each with its own return up the hill.
import {wall,panels} from './north-pochon-screens.js';
import {trim} from './north-pochon-detail.js';
import {roof} from './north-pochon-roof.js';
import {boards,lime} from './north-pochon-print.js';
import {frame} from './north-kimchaek-kit.js';

export function* houses(k,block){
  // Upper doors and fascia keep the darker stain of the near house.
  for(const [x,z,w,d,y,h,pale] of [
    [3.77,15.34,13.75,7.31,.39,2.891,false],
    [-11.671,17.89,14.63,7.25,-.146,2.661,true]
  ]){
    block(x,z,w+.13,d+.188,y+h+3.064);
    k.place(x,y,z,180);
    wall(k,w,d,h,pale);
    const brown=pale?0x965728:0x332820;
    const f=d*.5;
    if(pale){
      for(const s of [-1,1]){
        panels(k,s*3.57,f,3.39,2,true);
        k.box(s*5.84,1.27,f+.041,.135,2.57,.133,brown);
      }
      panels(k,0,f,2.36,1,true);
    }else{
      panels(k,-.556,f,7.968,4);
      for(const u of [-4.711,-.556,3.595])k.box(u,h*.5,f+.121,.146,h,.147,brown,boards);
      k.box(0,2.215,f+.093,w,.109,.138,brown);
    }
    yield;
    // The back looks into the yard. Window proportions are estimates.
    const g=frame(k,[0,0,0],180);
    for(const u of [-3.45,0,3.45]){
      g.box(u,1.319,f+.074,2.074,1.332,.144,brown);
      for(const s of [-1,1])g.box(u+.487*s,1.324,f+.15,.916,1.161,.025,0xd5e1dc,lime);
      g.box(u,1.25,f+.188,2.09,.045,.08,brown);
    }
    yield* trim(k,w,d,h,pale);
    yield* roof(k,w,d,h,pale?0x856756:0x535458,brown);
  }

  for(const [x,z,y,pale] of [[7.314,24.532,1.087,false],[-15.96,26.946,-.067,true]]){
    const w=9.61,d=6.168,h=2.471;
    k.place(x,y,z,x>0?90:-90);
    wall(k,w,d,h,pale);
    panels(k,-1.258,d*.5,2.89,1,pale);
    k.box(2.46,1.322,d*.5+.055,2,1.335,.135,0x614d39);
    k.box(2.46,1.322,d*.5+.147,1.836,1.195,.058,0xc3cbbd,lime);
    k.box(2.46,1.322,d*.5+.204,.073,1.202,.082,0x614d39);
    block(x,z,d+.114,w+.133,y+h+1.655);
    yield* roof(k,w,d,h,pale?0x7d6054:0x575256,0x4c392d);
  }
  k.place(0,0,0,0);
}
