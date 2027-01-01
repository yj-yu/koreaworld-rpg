// Park on the unplanted strip beside the split rails. The front and
// rear hooves follow the ground separately. The yoke follows the
// animal's breath while the wheels remain still.
import {measures,fetlock} from './north-gaepung-cattle.js';
import {drive} from './north-gaepung-cart.js';
import {reach} from './north-pedestrian.js';

const {atan2,cos,sin,PI}=Math;
export const ox=[2.592,22.653],stake=[4.431,23.409];

export function rest(T,j,oxen,skull,nose,ground){
  const {back,left,right}=j,tail=j.switch;
  const [u,v]=ox;
  oxen.position.set(u,0,v);oxen.rotation.y=PI;
  const limb=reach(T),cart=drive(T,j);
  const h=(x,z)=>ground(u-x,v-z);
  const legs=[],beam=new T.Vector3(),ring=new T.Vector3();
  const axis=new T.Vector3(1,0,0),a=new T.Vector3(),b=new T.Vector3();
  const cord=Array.from({length:7},(_,i)=>j['latch'+i]);
  const lo=h(-.535,0),hi=h(.634,0);
  const pitch=atan2(hi-lo,1.169),roll=atan2(h(0,-.24)-h(0,.24),.48);
  for(const [end,m]of Object.entries(measures))for(const sign of [-1,1]){
    const fore=end==='front',key=end+sign;
    const x=m.x+sign*(fore?.063:-.093),z=m.z*sign;
    const hoof=j[key+'foot'];
    hoof.position.set(x,h(x,z)+.008,z);
    hoof.rotation.set(roll,0,atan2(h(x+.092,z)-h(x-.092,z),.184));
    const ankle=new T.Vector3(0,fetlock,0).applyQuaternion(hoof.quaternion).add(hoof.position);
    const hip=j[key+'high'],knee=j[key+'low'];
    legs.push({fore,sign,ankle,m,hip,knee});
  }
  const post=new T.Vector3(u-stake[0],ground(...stake)+.869,v-stake[1]);
  return t=>{
    const breath=.006*sin(2.624*t),bend=.5-.5*cos(t*.977);
    back.position.set(0,(lo+hi)*.5+breath,.014*sin(t));
    back.rotation.set(roll,.013*sin(t),pitch+.014*breath);
    tail.position.set(.857,1.21,0).applyQuaternion(back.quaternion).add(back.position);
    tail.rotation.set(.168*cos(2.81*t)+.43*sin(1.3*t)**7,.038*sin(t),.093+.079*cos(3.19*t));
    for(const {fore,sign,ankle,m,hip,knee}of legs){
      const length=m.upper+m.lower-(fore?.016:.04);
      hip.position.set(m.x,m.h,m.z*sign).applyQuaternion(back.quaternion).add(back.position);
      const {x,z}=hip.position;
      hip.position.y=ankle.y+Math.sqrt(length**2-(x-ankle.x)**2-(z-ankle.z)**2);
      limb(hip,knee,ankle,m.upper,m.lower,fore?-1:1,0,.081*sign);
    }
    beam.set(-.89,1.345,0).applyQuaternion(back.quaternion).add(back.position);
    cart(h,0,beam);
    skull.position.set(-1.009,1.055,0).applyQuaternion(back.quaternion).add(back.position);
    skull.rotation.set(.039*sin(1.741*t),.132*sin(1.21*t),pitch+.238+.375*bend);
    left.rotation.x=.08+.486*Math.max(0,cos(2.941*t))**13;
    right.rotation.x=-.06-.414*Math.max(0,sin(4.87*t))**11;
    ring.fromArray(nose).applyQuaternion(skull.quaternion).add(skull.position);
    a.copy(ring);
    for(let i=0;i<cord.length;i++){
      const u=(i+1)/cord.length,p=cord[i];
      b.lerpVectors(ring,post,u);b.y-=.439*u*(1-u);
      p.position.copy(a);a.subVectors(b,a);
      p.scale.x=a.length();p.quaternion.setFromUnitVectors(axis,a.normalize());
      a.copy(b);
    }
  };
}
