import {reach} from './north-pedestrian.js';
import {gesture} from './north-onjong-gesture.js';
import {sides} from './north-onjong-plots.js';

const {sin,cos,atan,PI}=Math;
export const marks=[
  [1.304,17.321,65,1.024],[.192,19.932,114,.978],[-1.361,17.113,44,.996]
];
function shoes(j,height){
  for(const d of sides){
    const x=d*.148,z=d*.088;
    const ankle=j['foot'+d],yaw=.178*d;
    const dx=height(x+.1,z)-height(x-.1,z);
    const dz=height(x,z+.1)-height(x,z-.1);
    const pitch=atan(5*(dx*sin(yaw)+dz*cos(yaw)));
    const tilt=atan(5*(dx*cos(yaw)-dz*sin(yaw)));
    ankle.rotation.set(-pitch,yaw,tilt,'YXZ');
    ankle.position.set(x,height(x,z)+.11,z);
  }
}

export function pose(T,j,parent,i,read){
  const [u,v,turn,h]=marks[i],a=turn*PI/180;
  const y=read(u,v),c=h*cos(a),s=h*sin(a);
  parent.scale.setScalar(h);parent.rotation.y=-a;
  parent.position.set(u,y,v);
  shoes(j,(x,z)=>(read(u+c*x-s*z,v+c*z+s*x)-y)/h);
  const {head,chest}=j,limb=reach(T),move=gesture(T,i);
  return t=>{
    const q=t*(i===2?1.687:3.521)+i;
    const look=.157*sin(1.72*t+i),lean=.027*cos(q);
    const w=sin(q);
    chest.position.set(.026*w,i===2?.882:.858+.028*w,0);
    chest.rotation.set(.056+lean,look,.05*w,'YXZ');
    head.position.set(0,.587,.032).applyQuaternion(chest.quaternion).add(chest.position);
    head.rotation.set(.069+.063*w,look+.163*sin(.736*t+i),-.041*w,'YXZ');
    if(i===2)j.silk.rotation.y=.117*w;
    for(const d of sides){
      const arm=j['arm'+d],cuff=j['cuff'+d];
      arm.position.set(.191*d,.41,.018).applyQuaternion(chest.quaternion).add(chest.position);
      move(j,d,chest,t);
      limb(arm,cuff,j['hand'+d].position,.303,.282,.876*d,-1,-.421);
      if(i!==2){
        const hip=j['hip'+d],shin=j['calf'+d];
        hip.position.set(.106*d,0,0).applyQuaternion(chest.quaternion).add(chest.position);
        limb(hip,shin,j['foot'+d].position,.434,.411,.227*d,0,1);
      }
    }
  };
}
