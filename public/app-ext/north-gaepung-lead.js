import {reach} from './north-pedestrian.js';
import {step} from './north-gaepung-gait.js';
import {thigh,shin,elbow,wrist} from './north-gaepung-handler.js';
const {PI,cos,sin,atan2}=Math;
const rhythm=1.101;
const offset=-1.209,lane=1.121;

export function lead(T,j){
  const limb=reach(T),swing=new T.Vector3(),goal=new T.Vector3();
  const cord=Array.from({length:7},(_,i)=>j['rein'+i]);
  const a=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3(1,0,0);
  const arms=[-1,1].map(s=>({
    s,hip:j['hip'+s],calf:j['calf'+s],shoe:j['shoe'+s],
    arm:j['arm'+s],sleeve:j['sleeve'+s],hand:j['hand'+s]
  }));
  const torso=j.jacket;
  return (road,d,ring)=>{
    const t=d/rhythm,p=2*PI*t;
    const floor=road(offset,lane);
    const centre=floor+.021*cos(2*p+2.38);
    torso.position.set(offset,centre,lane+.014*sin(p+.21));
    torso.rotation.y=.113*cos(p+.79)-.057;
    for(const {s,hip,calf,shoe,arm,sleeve,hand} of arms){
      step(swing,t+(s<0?.5:0),.619,rhythm,.089);
      const x=offset+swing.x,z=lane+.114*s;
      const pitch=atan2(road(x+.081,z)-road(x-.081,z),.162);
      shoe.position.set(x,road(x,z)+.009+swing.y,z);
      shoe.rotation.z=pitch+swing.z*.189;
      hip.position.set(offset+.096*swing.x,centre+.862,torso.position.z+.098*s);
      goal.set(0,.114,0).applyQuaternion(shoe.quaternion).add(shoe.position);
      limb(hip,calf,goal,thigh,shin,-1,0,s*.067);
      arm.position.set(-.036,1.322,s*.186).applyQuaternion(torso.quaternion).add(torso.position);
      if(s>0)hand.position.set(offset-.047-.207*sin(p-1.914),centre+.817+.03*sin(p),lane+.251);
      else hand.position.set(offset-.295+.048*cos(p),centre+.991+.034*sin(2*p+.327),lane-.344);
      goal.set(.019,.019,0).add(hand.position);
      limb(arm,sleeve,goal,elbow,wrist,1,0,.273*s);
    }
    const grip=goal.copy(arms[0].hand.position);
    grip.y-=.04;
    a.copy(ring);
    for(let i=0;i<cord.length;i++){
      const part=cord[i],u=(i+1)/cord.length;
      b.lerpVectors(ring,grip,u);
      b.y-=.159*4*u*(1-u);
      b.x-=.087*sin(PI*u);
      part.position.copy(a);
      a.subVectors(b,a);
      part.scale.x=a.length();
      part.quaternion.setFromUnitVectors(axis,a.normalize());
      a.copy(b);
    }
  };
}
