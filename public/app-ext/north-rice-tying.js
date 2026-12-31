import {motion,stands} from './north-rice-gesture.js';
import {reach} from './north-pedestrian.js';

const {cos,sin}=Math;
export function rig(T,i,body,j){
  const bend=reach(T),[x,z,yaw]=stands[i];
  body.position.set(x,0,z);
  body.rotation.y=yaw;
  for(const s of [-1,1]){
    const shoe=j['shoe'+s];
    shoe.position.set(.159*s,.071,s*(i?.103:-.103));
    shoe.rotation.y=.153*s;
  }
  return (seconds,fall)=>{
    const t=(i?2.489:1.861)*seconds+(i?2.57:.345);
    const p=motion(i,t,fall),{y,back,lean}=p,c=cos(lean),a=sin(lean);
    const stack=j.load;
    stack.position.set(p.x,p.up,p.z);
    stack.rotation.set(p.bend,p.turn,0,'YXZ');
    j.body.position.set(0,y,back);j.body.rotation.x=lean;
    j.head.position.set(0,y+.58*c,back+.58*a);
    j.head.rotation.set(.622*lean,.141*sin(t),.015,'YXZ');
    for(const s of [-1,1]){
      const hip=j['hip'+s],palm=j['hand'+s],arm=j['arm'+s];
      hip.position.set(.094*s,y,back);
      arm.position.set(.196*s,y+.399*c,back+.399*a);
      if(fall){
        // Both mittens and the tied waist follow the same lift.
        palm.position.set(.116*s,.442,-.027).applyQuaternion(stack.quaternion).add(stack.position);
        palm.rotation.set(-.461,p.turn-s*.641,-.26*s,'YXZ');
      }else{
        const plant=j['starts'+s];
        if(s<0)palm.position.set(p.x,p.up,p.z);
        else palm.position.set(.133,.356,.534);
        palm.rotation.set(-.142,-.338*s,0);
        plant.position.copy(palm.position);
        plant.position.z+=.051;
        plant.rotation.z=s<0?.089*sin(t):.144;
      }
      bend(hip,j['knee'+s],j['shoe'+s].position,.417,.416,.227*s,.046,1);
      bend(arm,j['elbow'+s],palm.position,.319,.303,s*.747,-.73,-.994);
    }
  };
}
