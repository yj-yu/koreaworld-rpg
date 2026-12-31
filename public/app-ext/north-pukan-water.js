// One hand tilts the can. The other holds the back grip. Locate
// the stream and both hands in the moving frame of the handle.
import {rod} from './north-moorings.js';
import {reach} from './north-pedestrian.js';
import {court} from './north-pukan-plots.js';
const {sin,cos,PI,min,max}=Math;
const handle=0x4e5b54,mint=0x6a958b,steel=0x94b1a6;
export function can(k,part){
  part('can');
  k.barrel(0,0,[[-.334,.128,handle],[-.318,.139,mint],[-.121,.142,steel],
    [-.096,.148,handle],[-.088,.12]],10);
  for(const s of [-1,1]){
    rod(k,[0,-.117,s*.124],[0,0,s*.098],.013,handle);
    rod(k,[-.086,-.242,s*.096],[-.17,-.19,s*.147],.012,mint);
  }
  rod(k,[0,0,-.109],[0,0,.109],.014,handle);
  rod(k,[-.17,-.19,-.147],[-.17,-.19,.147],.014,handle);
  rod(k,[.109,-.285,0],[.291,-.064,0],.026,mint);
  rod(k,[.277,-.074,0],[.327,-.052,0],.041,steel);
  part('water');
  for(const s of [-1,0,1])rod(k,[0,0,.017*s],[.024,-1,.056*s],.004,0xadd1db);
}

export function garden(T,j,group,site){
  const a=court.yaw*PI/180,c=cos(a),s=sin(a);
  const x=1.117,z=1.309,scale=.967;
  group.position.set(court.u+c*x-s*z,court.y-site.y+.035,court.v+s*x+c*z);
  group.rotation.y=-a;
  group.scale.setScalar(scale);
  const {can,body,head,water}=j;
  const limbs=[-1,1].map(r=>{
    const leg=j['leg'+r],shin=j['shin'+r],foot=j['shoe'+r],ankle=new T.Vector3();
    foot.position.set(.076*r,0,.112*r);
    foot.rotation.y=-.156*r;
    ankle.set(.076*r,.105,.112*r);
    return {r,leg,shin,ankle,arm:j['arm'+r],elbow:j['elbow'+r],hand:j['hand'+r]};
  });
  const limb=reach(T);
  return t=>{
    const a=t*1.293,f=.5-.5*cos(a);
    const h=f*f*(3-2*f);
    body.rotation.z=-.15-.169*h;
    body.position.set(-.011,.872-.034*h,0);
    function pin(obj,x,y,z){
      obj.position.set(x,y,z).applyQuaternion(body.quaternion).add(body.position);
    }
    pin(head,.009,.557,0);head.rotation.z=-.41-.19*h;
    can.position.set(.403+.079*h,1.211+.053*h,.031*cos(a));
    can.rotation.z=.179-.918*h;
    for(const {r,leg,shin,ankle,arm,elbow,hand}of limbs){
      pin(leg,0,0,.092*r);
      limb(leg,shin,ankle,.412,.393,1,0,r*.082);
      pin(arm,.021,.435,.188*r);
      hand.position.set(r<0?0:-.17,r<0?0:-.19,r<0?-.063:.124);
      hand.position.applyQuaternion(can.quaternion).add(can.position);
      limb(arm,elbow,hand.position,.305,.273,-.43,-1,.446*r);
    }
    water.position.set(.327,-.055,0).applyQuaternion(can.quaternion).add(can.position);
    const wet=min(1,max(0,8*(h-.68)));
    if(wet===0)water.position.copy(can.position);
    const size=Math.max(.0001,wet);
    water.scale.set(size,size*(water.position.y-.711+.033*sin(t*36)),size);
  };
}
