// Park the hour hand behind the minute hand. The game clock is
// already local time. Read it at rest as well as during the drill.
import {clock,steel} from './north-hyoksin-hall.js';
const tau=Math.PI*2;
export function hands(k,add){
  for(const name of ['hour','minute']){
    add(name);
    const short=name==='hour',w=short?.073:.047,r=short?.758:1.168;
    k.box(0,r*.356,0,w*1.655,r*1.103,.028,0x181922);
    k.face([-w,.254,.015],[w,.254,.015],[0,r,.015],null,0x201e24);
    k.box(0,-.208,0,w*1.94,.138,.035,steel);
  }
}
export function timekeeper(j){
  const [x,y,z]=clock;
  j.hour.position.set(x,y,z+.009);
  j.minute.position.set(x,y,z+.054);
  return hour=>{
    j.hour.rotation.z=-tau*hour/12;
    j.minute.rotation.z=-tau*(hour%1);
  };
}
