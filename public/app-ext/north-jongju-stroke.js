import {reach} from './north-pedestrian.js';
import {sleeves} from './north-chilbo-elbow.js';
import {sweet} from './north-jongju-racket.js';
import {centre} from './north-jongju-net.js';

const {PI,abs,sin,cos,hypot,sqrt,atan2,max,min}=Math;
const sides=[-1,1],mix=(a,b,u)=>a+(b-a)*u;
export const ends=[[-4.531,-.452,1.007],[4.273,.628,.951]];

// Each stroke starts from a bent knee recovery. The forefoot
// steps in, plants during the hit and lifts for the return.
function feet(j,step,low,high){
  const front=j['foot-1'],back=j.foot1;
  const toe=low?.215:high?-.167:.116;
  front.position.set(-.231-step*.043,.092+.061*sin(step*PI),.096+step*toe);
  back.position.set(.224,.092,-.131);
  front.rotation.y=-.26-.128*step;
  back.rotation.y=.524;
}

export function player(T,parent,j,i){
  const {head,chest,racket}=j,hand=j['hand-1'];
  const [x,y,z]=centre,[a,b,scale]=ends[i],d=i?-1:1;
  parent.scale.setScalar(scale);
  parent.position.set(x+a,y,z+b);parent.rotation.y=d*PI*.5;
  const limb=reach(T),arm=sleeves(T);
  const down=new T.Vector3(0,-1,0),v=down.clone(),p=v.clone();
  const set=(out,u,h,w)=>out.set(u,h,w).applyQuaternion(chest.quaternion).add(chest.position);
  function pose({kind,tilt,angle},t,rhythm){
    const low=kind===0,high=kind===2;
    const u=max(0,1-abs(t)/.594),hit=u*u*(3-2*u);
    const step=min(1,hit*1.235),s=t/sqrt(t*t+.005)*hit;
    const idle=rhythm*(1-hit);
    feet(j,step,low,high);
    chest.rotation.set(mix(.172,low?.238:high?-.068:.138,hit),
      .128*hit+.479*s,-.042*hit+.038*idle,'YXZ');
    chest.position.set(-.049*hit+.026*idle,
      mix(.812,low?.755:high?.872:.811,hit)+.02*idle,
      mix(.006,low?.126:high?-.031:.068,hit));
    for(const side of sides){
      const f=j['foot'+side].position;
      set(v,side*.101,0,0);
      const dist=hypot(f.x-v.x,f.z-v.z);
      chest.position.y=min(chest.position.y,f.y+sqrt(max(0,.844**2-dist*dist))-v.y+chest.position.y);
    }
    set(head.position,0,.583,.018);
    set(j.hand1.position,.278,-.018+.237*hit,.308-.124*s);
    j.hand1.rotation.set(-1.108-hit*.361,.226,s*.52,'YXZ');
    for(const side of sides){
      const hip=j['hip'+side],upper=j['arm'+side];
      set(hip.position,side*.101,0,0);
      limb(hip,j['calf'+side],j['foot'+side].position,.434,.411,side*.232,0,1);
      set(upper.position,side*.193,.413,.016);
    }
    const base=j['arm-1'].position;
    const h=high?.437:low?-.203:.05;
    v.set(mix(-.161,high?-.119:-.254,hit)+.183*s,
      mix(-.268,h,hit)+(low?.263:high?-.086:.146)*s,
      mix(.387,high?.326:.444,hit)+(high?.477:.244)*s);
    if(v.lengthSq()>.581**2)v.setLength(.581);
    hand.position.copy(base).add(v);
    for(const side of sides){
      const upper=j['arm'+side],cuff=j['cuff'+side],wrist=j['hand'+side];
      arm(upper,cuff,wrist.position,side,hit);
    }
    v.subVectors(hand.position,j['cuff-1'].position).normalize();
    hand.quaternion.setFromUnitVectors(down,v);
    racket.position.copy(hand.position).addScaledVector(v,.068);
    const roll=high?.271:low?2.137:1.14;
    racket.rotation.set(-tilt*hit+s*cos(roll)*1.231,
      angle*hit+s*.292,mix(.713+.054*idle,roll,hit)-.236*s,'YXZ');
  }
  function contact(shot){
    pose(shot,0,0);
    p.set(0,sweet,.015).applyQuaternion(racket.quaternion).add(racket.position);
    return p.clone().multiplyScalar(scale).applyQuaternion(parent.quaternion).add(parent.position);
  }
  function frame(shot,t,beat,bird){
    pose(shot,t,beat);
    p.subVectors(bird,parent.position).multiplyScalar(1/scale);
    const u=-d*p.z-head.position.x,w=d*p.x-head.position.z;
    const pitch=-atan2(p.y-head.position.y,hypot(u,w));
    head.rotation.set(max(-1,min(.773,pitch*.841)),atan2(u,max(.41,w))*.774,.029*beat,'YXZ');
  }
  return {contact,frame};
}
