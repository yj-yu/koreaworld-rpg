// Single storey courtyards, short hipped pitches, timber heads and
// limewashed gables. The near layer adds the individual clay rolls.
import {plaster,bays,shape,flue} from './north-raksan-rows.js';

const glass=0x566269;
export function house(m,row,i){
  const [,,,,w,d,h,rise]=row;
  const {a,b,run,tile,shed}=shape(row,i);
  const wall=plaster[i%plaster.length],e=h+rise;
  const n=bays(w),step=w/n;
  m.block(0,-1.995,0,w,h+1.986,d,wall);
  m.block(0,-2.395,0,w+.131,2.429,d+.137,i%2?0x9b9183:0x968678);
  for(let j=0;j<n;j++){
    const x=step*(j-(n-1)*.5);
    if(j===1||n>4&&j===n-2){
      m.block(x,.017,d*.5,.969,2.073,.169,i%2?0x426568:0x65594d);
    }else{
      m.pane(x,.821,d*.5+.082,1.221,1.207,glass);
    }
    if(!shed&&j%2===1)m.pane(x,.997,-d*.5-.081,1.184,.958,glass,-1,0);
  }
  for(const dir of [-1,1]){
    const x=dir*a,v=dir*b,j=dir*run;
    if(i%3!==1)m.pane(dir*(w*.5+.072),1.059,0,.807,.839,glass,0,-dir);
    m.face([[-x,h,v],[x,h,v],[j,e,0],[-j,e,0]],tile);
    m.face([[x,h,v],[x,h,-v],[j,e,0]],run===a?wall:tile);
    if(dir===1)m.face([[x,h,v],[x,h,-v],[-x,h,-v],[-x,h,v]],0x5e5042);
    m.face([[-x,h-.134,v],[x,h-.134,v],[x,h,v],[-x,h,v]],0x605449);
    m.face([[x,h-.134,v],[x,h-.134,-v],[x,h,-v],[x,h,v]],0x5e564d);
  }
  if(!shed){
    m.block(0,e-.085,0,run*2+.272,.151,.23,0xe3dfd2);
    m.block(flue(a,i),h-.102,-.751,.429,rise+.839,.431,0x88837b);
  }
  m.hit(0,0,w+.131,d+.137,e);
}
