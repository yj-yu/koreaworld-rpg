// Look over the head, turn it between the palms, then settle it
// back against the rim of the basket. The grips move with the plant.
import {reach} from './north-pedestrian.js';
const {sin,cos,atan2,PI}=Math;
export const position=[-.892,21.089,2.081];

export function sort(T,j,person,g){
  const [u,v,a]=position,c=cos(a),s=sin(a),y=g(u,v);
  person.position.set(u,y,v);person.rotation.y=-a;
  const ground=(x,z)=>g(u+x*c-z*s,v+x*s+z*c)-y;
  const {head,smock,harvest}=j;
  const limb=reach(T);
  const limbs=[-1,1].map(d=>{
    const x=d*.063,z=d*.154,boot=j['boot'+d];
    boot.position.set(x,ground(x,z)+.106,z);
    boot.rotation.z=atan2(ground(x+.158,z)-ground(x-.071,z),.229);
    return {d,boot,hip:j['hip'+d],shin:j['shin'+d],
      arm:j['arm'+d],cuff:j['cuff'+d],hand:j['hand'+d]};
  });
  function attach(p,x,h,z){
    p.position.set(x,h,z).applyQuaternion(smock.quaternion).add(smock.position);
  }
  return t=>{
    const p=2*PI*t/6.77,w=.5-.5*cos(p),up=w*w*(3-2*w);
    const turn=up*sin(2*p);
    smock.position.set(-.047+.069*(1-up),.743+.041*up,.008*sin(p));
    smock.rotation.set(.016*sin(p),.052*turn,-.427+.314*up,'YXZ');
    attach(head,.041,.58,0);
    head.rotation.set(.071*turn,.189*turn,-.472+.167*up+.102*sin(3*p));
    harvest.position.set(.463-.062*up,.891+.193*up,.052*turn);
    harvest.rotation.set(.171*turn,.625*turn,-.137+.239*up,'YXZ');
    for(const {d,boot,hip,shin,arm,cuff,hand}of limbs){
      hip.position.copy(smock.position);hip.position.z+=.095*d;
      limb(hip,shin,boot.position,.391,.374,1,0,.12*d);
      attach(arm,.018,.435,.178*d);
      hand.position.set(-.036,-.035,.158*d).applyQuaternion(harvest.quaternion).add(harvest.position);
      hand.quaternion.copy(harvest.quaternion);
      limb(arm,cuff,hand.position,.303,.285,-.36,-1,.49*d);
    }
  };
}
