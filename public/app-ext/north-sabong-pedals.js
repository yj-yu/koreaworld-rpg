import {reach} from './north-pedestrian.js';
import {grips} from './north-sabong-roadster.js';
import {span} from './north-sabong-circuit.js';

const {sin,cos,atan}=Math;
const sides=[-1,1],radius=.341;
export function cycling(T,root,j,ground){
  const limb=reach(T),target=new T.Vector3();
  j.fork.add(j.front);
  j.fork.position.set(.536,radius,0);
  j.rear.position.set(-.536,radius,0);
  j.spindle.position.set(-.033,.286,0);
  return (s,{u,v,a,front,steer,lean},still)=>{
    const c=cos(a),d=sin(a);
    const back=ground(u,v),next=ground(u+span*c,v+span*d);
    const grade=atan((next-back)/span);
    root.position.set(u+.536*c,(back+next)*.5,v+.536*d);
    root.rotation.set(lean,-a,grade,'YZX');
    j.front.rotation.z=-front/radius;
    j.rear.rotation.z=-s/radius;
    j.fork.rotation.y=-steer;
    const turn=-s/.763;
    j.spindle.rotation.z=turn;
    const rock=still?0:.023*sin(turn);
    const rise=still?0:.009*sin(2*turn);
    j.chest.position.set(-.203,1.018+rise,rock*.51);
    j.chest.rotation.x=rock;
    j.head.position.set(.045,1.621+rise,rock);
    j.head.rotation.set(-lean*.566,-steer*.851+(still?0:.059*sin(s*.732)),
      .018+.031*sin(2*turn),'YZX');
    for(const k of sides){
      const leg=j['hip'+k],knee=j['knee'+k],shoe=j['foot'+k];
      leg.position.set(-.19,1.018+rise,.121*k);
      shoe.position.set(-.144+.156*k*cos(turn),.405+.156*k*sin(turn),.165*k);
      limb(leg,knee,shoe.position,.418,.406,1,0,k*.071);
      const arm=j['shoulder'+k],elbow=j['elbow'+k],hand=j['hand'+k];
      arm.position.set(-.062,1.427+rise,.195*k+rock);
      target.set(grips[0],grips[1],k*grips[2]).applyQuaternion(j.fork.quaternion);
      hand.position.copy(target).add(j.fork.position);
      hand.rotation.y=-steer;
      limb(arm,elbow,hand.position,.309,.269,-1,-1,k*.382);
    }
    root.updateMatrixWorld(true);
  };
}
