import {drape} from './north-pukan-skirt.js';
import {reach} from './north-pedestrian.js';
import {route,shoes} from './north-pukan-walk.js';

const {sin,cos,atan2}=Math;
export function pupil(T,j,parent,track,index,lane){
  const offset=index?.297:-.297,scale=index?.771:.824;
  parent.scale.setScalar(scale);
  j.head.scale.setScalar(index?1.18:1.115);
  const path=lane?.route??route;
  const stride=shoes(T,j,scale,track,offset,lane?.strides[index]??(index?137:122),
    index?.67:.21,path,lane?.length);
  const P={},arms=[-1,1].map(s=>({s,
    arm:j['arm'+s],elbow:j['elbow'+s],hand:j['hand'+s]
  }));
  const limb=reach(T),{body,head}=j;
  return (d,stop)=>{
    path(P,d,offset);
    P.h=track.crown(P.x,P.z);
    parent.position.set(P.x,P.h,P.z);
    parent.rotation.y=-atan2(P.s,P.c);
    const swing=stride(P,d,stop);
    if(j.hem)drape(j);
    const t=swing+.681,rock=.116*cos(t)*(1-stop);
    body.rotation.y=rock+.036*index;
    head.position.set(.019,.557,0).applyQuaternion(body.quaternion).add(body.position);
    const look=.5+.5*cos(d*.819+.21*index);
    head.rotation.set(.051*sin(.51*d),rock+(index?-1:1)*(.11+.506*look),
      -.043+.061*cos(swing*.5)+.046*stop);
    for(const {s,arm,elbow,hand}of arms){
      arm.position.set(.011,.441,s*.183).applyQuaternion(body.quaternion).add(body.position);
      if(s===(index?1:-1)){
        hand.position.set(.171,.351,.117*s).applyQuaternion(body.quaternion).add(body.position);
        limb(arm,elbow,hand.position,.305,.273,-.28,-1,s*.37);
      }else{
        const wave=(1-stop)*cos(swing+.37);
        hand.position.set(.058+.188*s*wave,-.045+.035*wave*wave,.218*s).add(body.position);
        limb(arm,elbow,hand.position,.305,.273,-1,-.5,s*.319);
      }
    }
  };
}
