import {reach} from './north-pedestrian.js';
import {sides} from './north-kumgol-blocks.js';
import {u,v,deck} from './north-kumgol-stand.js';
import {sweeping,serving} from './north-kumgol-chores.js';

const {sin,cos,atan,PI}=Math;
export const marks=[[u+.082,v,90],[46.584,-17.486,72]];
function shoes(j,height){
  for(const d of sides){
    const x=d*.136,z=d*.056;
    const ankle=j['foot'+d],yaw=.178*d;
    const dx=height(x+.1,z)-height(x-.1,z);
    const dz=height(x,z+.1)-height(x,z-.1);
    const pitch=atan(5*(dx*sin(yaw)+dz*cos(yaw)));
    const tilt=atan(5*(dx*cos(yaw)-dz*sin(yaw)));
    ankle.rotation.set(-pitch,yaw,tilt,'YXZ');
    ankle.position.set(x,height(x,z)+.11,z);
  }
}

export function pose(T,j,parent,i,read,walk){
  const [x,z,turn]=marks[i],a=turn*PI/180,c=cos(a),s=sin(a);
  const y=i?walk(x,z):deck(read);
  const height=(u,v)=>i?walk(x+c*u-s*v,z+s*u+c*v)-y:0;
  parent.rotation.y=-a;parent.position.set(x,y,z);
  shoes(j,height);
  const {head,chest}=j,limb=reach(T);
  const from=(p,x,y,z)=>p.set(x,y,z).applyQuaternion(chest.quaternion).add(chest.position);
  const act=i?sweeping(T,j,height):serving(j);
  return time=>{
    const phase=time*2.89;
    const bend=i?.5+.5*cos(phase*2):.5-.5*cos(time*1.46);
    const yaw=i?-.192*cos(phase):.109-.174*bend;
    chest.position.set(i?.055*cos(phase):.011,.911-.027*bend,i?.052:.047);
    chest.rotation.set(i?.274+.104*bend:.204-.082*bend,yaw,
      .041*sin(i?phase:time*1.386),'YXZ');
    from(head.position,0,.579,.03);
    head.rotation.set(i?.383-.077*bend:.158+.238*bend,yaw*1.164,
      .054*sin(time*1.576),'YXZ');
    act(time,bend);
    for(const s of sides){
      const arm=j['arm'+s],cuff=j['cuff'+s],hip=j['hip'+s];
      from(arm.position,.191*s,.411,.015);
      limb(arm,cuff,j['hand'+s].position,.303,.277,.487*s,-1,-.21);
      from(hip.position,.103*s,0,0);
      limb(hip,j['calf'+s],j['foot'+s].position,.434,.411,.277*s,0,1);
    }
  };
}
