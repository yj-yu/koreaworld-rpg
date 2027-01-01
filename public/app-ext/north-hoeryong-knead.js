import {reach} from './north-pedestrian.js';
import {hipX,hipZ,sides,grip} from './north-hoeryong-chef.js';
import {die,hinge,fulcrum,water} from './north-hoeryong-kitchen.js';

const {sin,cos,PI,min,max}=Math;
const smooth=t=>{const a=min(1,max(0,t));return a*a*(3-2*a);};

// A single pin fixes the lever to the uprights at the end of the
// press. Its lower face touches the vertical pestle above the die.
// Follow the grip positions back to each elbow and shoulder.
export function knead(T,joints){
  const solve=reach(T),wrist=new T.Vector3();
  const {lever,pestle,coat,chef,strands}=joints;
  function pin(to,bone,x,y,z){
    to.position.set(x,y,z).applyQuaternion(bone.quaternion).add(bone.position);
  }
  lever.position.set(hinge,fulcrum,0);
  return seconds=>{
    const t=(seconds%6.41)/6.41;
    const push=smooth((t-.04)/.49)-smooth((t-.619)/.298);
    const a=.159-.372*push;
    const run=smooth((t-.074)/.293),cut=smooth((t-.555)/.133);
    lever.rotation.z=a;
    pestle.position.set(0,fulcrum-(hinge*sin(a)+.0345)/cos(a),0);
    strands.position.set(0,die-(die-water)*cut,0);
    strands.scale.y=max(.001,run-cut);
    coat.position.set(hipX-.017*push,.838-.025*push,hipZ+.011*push);
    coat.rotation.set(.076+.283*push,-.163+.097*push,-.029+.026*sin(t*2*PI));
    pin(chef,coat,0,.626,.026);
    chef.rotation.set(.374+.123*push,-.419+.057*cos(t*2*PI),-.031);
    for(const d of sides){
      const arm=joints['arm'+d],sleeve=joints['sleeve'+d];
      pin(arm,coat,d*.18,.416,.018);
      wrist.set(grip(d),.019,-.082).applyQuaternion(lever.quaternion).add(lever.position);
      solve(arm,sleeve,wrist,.312,.296,.942*d,-.774,-.179);
    }
  };
}
