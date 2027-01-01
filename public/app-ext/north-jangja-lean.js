import {reach} from './north-pedestrian.js';
import {racers,level} from './north-jangja-course.js';
import {advance,skate} from './north-jangja-stroke.js';

const {cos,PI}=Math;
const both=[-1,1];

export function pacer(T,group,j,i){
  const p={},blade={},ankle=new T.Vector3(),solve=reach(T);
  const scale=racers[i][4];
  const {coat,head}=j;
  group.scale.setScalar(scale);
  return t=>{
    advance(p,i,t);
    group.position.set(p.x,level,p.z);
    group.rotation.y=p.yaw;
    const {hip,cross,sway,bob,phase,lean}=p;
    const swing=cos(2*PI*(phase-.044));
    const bend=.481+.057*(i%3)+.04*bob;
    coat.position.set(cross,hip,-.061);
    coat.rotation.set(bend,.171*swing-.27*lean,lean+.048*sway,'ZXY');
    head.position.set(0,.561,.082).applyQuaternion(coat.quaternion).add(coat.position);
    head.rotation.set(.146-.04*bob,-.64*lean+.066*sway,lean*.56,'YXZ');
    for(const s of both){
      const foot=j['boot'+s],thigh=j['leg'+s],shin=j['calf'+s];
      skate(blade,p,s);
      foot.position.set(blade.x,.12*blade.lift,blade.z);
      foot.rotation.set(blade.pitch,blade.yaw,blade.roll,'YXZ');
      ankle.set(0,.132,0).applyQuaternion(foot.quaternion).add(foot.position);
      thigh.position.set(cross+.097*s,hip,-.061);
      solve(thigh,shin,ankle,.428,.421,.133*s-.716*lean,0,1);

      const arm=j['arm'+s],cuff=j['cuff'+s],hand=j['glove'+s];
      const push=-s*swing;
      arm.position.set(.205*s,.391,.012).applyQuaternion(coat.quaternion).add(coat.position);
      hand.position.copy(arm.position);
      hand.position.x+=s*(.166-.094*push);
      hand.position.y+=-.309+.117*push+.059*push*push;
      hand.position.z+=.095+.401*push;
      solve(arm,cuff,hand.position,.305,.289,1.22*s,-.756,-1.151);
      hand.quaternion.copy(cuff.quaternion);
    }
  };
}
