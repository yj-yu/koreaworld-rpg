import {reach} from './north-pedestrian.js';

const {sin,cos}=Math;
export function limbs(T,j){
  const limb=reach(T);
  const coat=j.jacket;
  function top(y,angle,down,look){
    const s=sin(angle),c=cos(angle);
    coat.position.set(0,y,0);coat.rotation.x=angle;
    j.head.position.set(0,y+.585*c,.585*s+.012);
    j.head.rotation.set(down,look,0,'YXZ');
    for(const side of [-1,1]){
      j['hip'+side].position.set(side*.098,y,0);
      j['arm'+side].position.set(side*.207,y+.388*c,.388*s);
    }
  }
  function side(s,back=-.33){
    limb(j['hip'+s],j['knee'+s],j['shoe'+s].position,.432,.42,s*.061,.038,1);
    limb(j['arm'+s],j['elbow'+s],j['hand'+s].position,.325,.302,s*.494,-.724,back);
  }
  return {top,side};
}
