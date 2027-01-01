// Reach over the first hedge, pinch a tip, then withdraw the hand
// over the basket. The left and right pickers work at their own pace.
import {reach} from './north-pedestrian.js';
import {sides} from './north-tungam-dress.js';
import {row} from './north-tungam-hedge.js';

const {sin,cos,atan,PI}=Math;
export const marks=[[-.832,row(-.832,0)-.974,-23,.981],[.759,row(.759,0)-.953,28,1.044]];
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
  const {head,chest,creel,tea}=j,limb=reach(T),d=i?1:-1;
  const hold=j['hand'+d],pluck=j['hand'+(-d)];
  const from=(v,u,l,w)=>v.set(u,l,w).applyQuaternion(chest.quaternion).add(chest.position);
  const to=new T.Vector3();
  return t=>{
    const p=(t*(i?.302:.251)+i*.412)%1,cycle=2*PI*p;
    const lean=.5+.5*cos(cycle),lift=sin(cycle);
    const twist=d*(.249-.47*lean);
    chest.position.set(.029*d*(1-2*lean),.845-.065*lean,.014+.044*lean);
    chest.rotation.set(.086+.361*lean,twist,.047*d*lift,'YXZ');
    from(head.position,0,.581,.032);
    head.rotation.set(.354+.117*lean,twist*1.62,.081*d*lift,'YXZ');
    from(creel.position,.299*d,.046,.217);
    creel.rotation.y=twist;
    hold.position.set(d*.151,.034,.008).applyQuaternion(creel.quaternion).add(creel.position);
    hold.rotation.set(.16,0,.61*d);
    to.set(-d*(.191+.087*sin(5*t)),i?.918:.959,.639);
    pluck.position.copy(creel.position).lerp(to,lean);
    pluck.position.y+=.139-.118*lean+.151*lift*lift+.038*lift;
    pluck.position.z+=.136*lift*lift;
    pluck.rotation.set(-.547,d*.41,d*(.29-.8*lean));
    const drop=Math.max(0,(p-.444)*8.705);
    const scale=p<.444?1:Math.max(.001,1-drop*drop);
    tea.position.copy(pluck.position);
    tea.position.y-=.066+.233*Math.min(drop*drop,1);
    tea.scale.setScalar(scale);
    tea.rotation.y=4*p;
    for(const s of sides){
      const arm=j['arm'+s],cuff=j['cuff'+s],hip=j['hip'+s];
      from(arm.position,.191*s,.411,.015);
      limb(arm,cuff,j['hand'+s].position,.303,.277,.97*s,-1,-.277);
      from(hip.position,.103*s,0,0);
      limb(hip,j['calf'+s],j['foot'+s].position,.434,.411,.277*s,0,1);
    }
  };
}
