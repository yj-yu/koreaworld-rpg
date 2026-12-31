import {reach} from './north-pedestrian.js';
import {sides,stop} from './north-insam-beds.js';
import {handle} from './north-insam-handling.js';

const {sin,cos,atan,PI}=Math;
export const marks=[[stop-.568,.102,-21,1.037],[stop+.593,.193,36,1.002]];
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

export function pose(T,j,parent,i,read){
  const [u,v,turn,h]=marks[i],a=turn*PI/180;
  const y=read(u,v),c=h*cos(a),s=h*sin(a);
  parent.scale.setScalar(h);parent.rotation.y=-a;
  parent.position.set(u,y,v);
  shoes(j,(x,z)=>(read(u+c*x-s*z,v+c*z+s*x)-y)/h);
  const {head,chest}=j,limb=reach(T),base=read(stop,0);
  const from=(p,x,y,z)=>p.set(x,y,z).applyQuaternion(chest.quaternion).add(chest.position);
  const act=handle(T,j,i,(out,p)=>{
    const x=p.x-u,z=p.z-v;
    out.set((x*c+z*s)/(h*h),(p.y+base-y)/h,(z*c-x*s)/(h*h));
  });
  return time=>{
    const turn=.5-.5*cos(time*.967);
    const look=Math.max(0,Math.min(1,(turn-.453)*2.36));
    const watch=look*look*(3-2*look);
    const yaw=i?.092-.281*turn:.089*turn-.151;
    chest.position.set((i?-.054:.047)*turn,.919-.034*turn,.018+.061*turn);
    chest.rotation.set(.112+.168*turn,yaw,.029*sin(time*1.69),'YXZ');
    from(head.position,0,.576,.033);
    head.rotation.set(.262-.171*watch+.027*sin(time*3.442),
      yaw+(i?-.216:.236)*watch,.064*sin(time*1.221),'YXZ');
    act(time,turn,watch);
    for(const s of sides){
      const arm=j['arm'+s],cuff=j['cuff'+s],hip=j['hip'+s];
      from(arm.position,.191*s,.411,.015);
      limb(arm,cuff,j['hand'+s].position,.303,.277,.537*s,-1,-.246);
      from(hip.position,.103*s,0,0);
      limb(hip,j['calf'+s],j['foot'+s].position,.434,.411,.277*s,0,1);
    }
  };
}
