import {reach} from './north-pedestrian.js';
import {ends,bearing,pose} from './north-sasum-pass.js';
import {level} from './north-sasum-yard.js';

export function throwing(T,bones,body,index){
  const limb=reach(T),goal=new T.Vector3(),p={};
  const get=k=>bones[index+k];
  const coat=get('coat'),face=get('face');
  const [x,z]=ends[index];
  body.position.set(x,level,z);
  body.rotation.y=bearing+Math.PI*index;
  return o=>{
    pose(o,index,p);
    const roll=p.tilt,leg=.679-p.dip;
    const dz=-p.dip*.541;
    const s=Math.sin(roll),c=Math.cos(roll);
    coat.position.set(0,leg,dz);coat.rotation.x=roll;
    face.position.set(0,leg+.395*c,dz+.395*s);
    face.rotation.x=-p.look*.643;
    for(const side of [-1,1]){
      const foot=get('shoe'+side),a=get('arm'+side),w=get('hand'+side);
      foot.position.set(.124*side,0,.106*side);
      foot.rotation.y=side*.119;
      const thigh=get('thigh'+side);
      thigh.position.set(.079*side,leg,dz);
      goal.set(foot.position.x,.078,foot.position.z);
      limb(thigh,get('knee'+side),goal,.328,.318,side*.145,0,1);
      a.position.set(.148*side,leg+c*.321,dz+s*.321);
      w.position.set(side*p.width,p.y,p.z);
      limb(a,get('fore'+side),w.position,.23,.218,side*.671,-.516,-.803);
    }
  };
}
