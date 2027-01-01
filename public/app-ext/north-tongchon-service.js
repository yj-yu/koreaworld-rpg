import {mason} from './north-rajin-masonry.js';
import {width,half,floor,bays,slot,inset,backDoor} from './north-tongchon-row.js';

export function service(args){
  const m=mason({x:80601.9,z:-153922.42,y:3.13,angle:33.864},args);
  const top=9.583;
  m.block(0,-.913,0,width,1.499,2*half,0x625e59);
  m.block(0,.58,0,width,top-.58,2*half,0xddd9cd);
  for(const h of [3.463,6.512,9.427]){
    m.block(0,h,0,width+.119,.105,2*half+.278,0x9a958a);
  }
  m.block(0,top-.11,0,width+.431,.197,2*half+.556,0x726f69);
  for(let i=0;i<bays;i++){
    const u=slot(i);
    if(i%3===1){
      m.block(u,top,.197,1.12,i%2?1.275:.871,1.107,0x877c70);
    }
    for(let j=0;j<3;j++){
      const h=j*floor;
      const recess=inset(j,i);
      const col=(i+j)%3===0?0x435355:0x545c63;
      if(!recess)m.pane(u,1.037+h,half+.064,1.146,1.914,col);
      else{
        m.pane(u,.811+h,half+.064,1.922,2.248,0x38403f);
        m.block(u,.091+h,half+.127,2.136,.901,.778,0xa8a393);
      }
      const door=!j&&backDoor(i);
      m.pane(u,door?.301:1.064+h,-half-.062,door?1.578:1.147,door?2.322:1.714,col,-1,0);
    }
  }
  m.hit(0,0,width,2*half+.062,top+.071);
}
