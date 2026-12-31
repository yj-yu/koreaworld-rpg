import {reach} from './north-pedestrian.js';
import {period,byPlayer,scale,radius} from './north-chilbo-rally.js';
import {grip} from './north-chilbo-palms.js';
import {mix,sides,planted} from './north-chilbo-approach.js';
import {sleeves} from './north-chilbo-elbow.js';

const {cos,sin,atan2,hypot,min,max,sqrt}=Math;
export function stance(T,j,p,i){
  const {head,chest}=j,kind=byPlayer[i][0].kind,limb=reach(T),arm=sleeves(T);
  const feet=planted(T,p,j,i),to=new T.Vector3();
  const left=grip(T,i,j,-1,kind),right=grip(T,i,j,1,kind);
  const set=(v,x,y,z)=>v.set(x,y,z).applyQuaternion(chest.quaternion).add(chest.position);
  const local=to.clone(),away=to.clone(),palm=to.clone();
  return (time,ball)=>{
    const {turn,t,height,hit}=feet(time);
    const dx=ball.x-p.position.x,dz=ball.z-p.position.z;
    const u=dx*cos(turn)-dz*sin(turn),v=dx*sin(turn)+dz*cos(turn);
    const swing=sin(time*(16*Math.PI/period)+i*3.21);
    const yaw=max(-1.287,min(1.287,atan2(u,max(.894,v))));
    const lean=kind===0?.354:kind===1?.024:.105;
    const h=sin(time*(12*Math.PI/period)+i*1.271)*(1-hit);
    chest.rotation.set(mix(.186+.036*swing,lean,hit),yaw*.368*(1-hit),h*.045,'YXZ');
    chest.position.set(h*.045,0,.01*(1-hit));
    let y=height;
    for(const d of sides){
      const foot=j['foot'+d].position;
      set(to,d*.101,0,0);
      const reach=hypot(foot.x-to.x,foot.z-to.z);
      y=min(y,foot.y+sqrt(max(0,.844**2-reach**2))-to.y);
    }
    chest.position.y=y;
    set(head.position,0,.583,.016);
    const dy=(ball.y-p.position.y)/scale[i]-head.position.y;
    head.rotation.set(max(-.879,min(.666,-atan2(dy,hypot(u,v))*.884)),yaw*.763,h*.047,'YXZ');
    // During the last few centimetres of the swing follow the ball
    // surface. The ball can arrive between two displayed frames.
    local.set(u,ball.y-p.position.y,v).multiplyScalar(1/scale[i]);
    left(chest,hit,t,swing);right(chest,hit,t,swing);
    for(const d of sides){
      const upper=j['arm'+d],hip=j['hip'+d],wrist=j['hand'+d].position;
      set(upper.position,.193*d,.413,.016);
      if(hit>.5){
        palm.set(0,-.054,0).applyQuaternion(j['hand'+d].quaternion).add(wrist);
        away.subVectors(palm,local);
        const reach=radius/scale[i]+.029;
        if(away.lengthSq()<reach*reach)wrist.addScaledVector(away,reach/away.length()-1);
      }
      to.subVectors(wrist,upper.position);
      if(to.lengthSq()>.593**2)wrist.copy(to.setLength(.593)).add(upper.position);
      arm(upper,j['cuff'+d],wrist,d,hit);
      set(hip.position,d*.101,0,0);
      limb(hip,j['calf'+d],j['foot'+d].position,.434,.411,d*.221,0,1);
    }
  };
}
