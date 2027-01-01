import {shade} from './north-chongjin-shadows.js';
import {circuit} from './north-chongjin-circuit.js';
import {height,grip,width} from './north-chongjin-dray.js';
import {offset,radius} from './north-chongjin-rims.js';
import {sides} from './north-chongjin-yard-paint.js';
import {step,gait,lead} from './north-chongjin-stride.js';
import {reach} from './north-pedestrian.js';

const {atan2,cos,sin,PI,asin,hypot}=Math;
const shaft=hypot(height,grip),incline=atan2(height,grip);
function wheelbase(cart,j,s,t,grade,palm){
  const y0=grade(0,-offset),y1=grade(0,offset);
  cart.position.y=(y0+y1)*.5+radius;
  const roll=atan2(y0-y1,2*offset);
  const pitch=asin((palm-cart.position.y)/shaft)-incline;
  cart.rotation.set(roll,-t,pitch,'YXZ');
  for(const d of sides){
    const wheel=j['wheel'+d];
    wheel.position.set(0,0,d*offset);
    // For a bend of angle t, the inside wheel rolls offset*t less.
    wheel.rotation.z=-(s-d*offset*t)/radius-pitch;
  }
}
export function haul(T,j,ground){
  const solve=reach(T),{cart,chest,head}=j;
  const joint=(bone,u,y,v)=>{
    bone.position.set(u,y,v).applyQuaternion(chest.quaternion).add(chest.position);
  };
  return (s,hushed=false)=>{
    const [x,z,t]=circuit(s),c=cos(t),r=sin(t);
    const grade=(a,b)=>ground(x+a*c-b*r,z+a*r+b*c);
    const a=hushed?0:gait(s),w=sin(a),lean=.019*w;
    const y=grade(lead,0),yaw=PI/2-t;
    const palm=y+.829+.012*sin(a*2);
    cart.position.set(x,0,z);
    wheelbase(cart,j,s,t,grade,palm);
    const u=x+lead*c+r*lean,v=z+lead*r-c*lean;
    let pelvis=y+(hushed?.874:.85-.026*cos(a*2-.56));
    for(const d of sides){
      const foot=j['foot'+d];
      step(foot,ground,s,d,hushed);
      const p=foot.position;
      const l=hypot(p.x-u-d*.1*r,p.z-v+d*.1*c);
      pelvis=Math.min(pelvis,p.y+Math.sqrt(Math.max(.01,.793**2-l*l)));
    }
    chest.position.set(u,pelvis,v);
    chest.rotation.set(.15+.018*w,yaw+.055*w,.023*cos(a),'YXZ');
    joint(head,0,.571,.017);
    const turn=(circuit(s+1.51)[2]-t)*.692;
    head.rotation.set(.093+.037*sin(.5*a),yaw-turn+.112*sin(s*.47),.053*w,'YXZ');
    j.ties.position.set(0,-.11,-.157);
    j.ties.rotation.x=.196+.086*sin(a-.6);
    for(const d of sides){
      const arm=j['arm'+d],hip=j['hip'+d];
      const hand=j['hand'+d],foot=j['foot'+d];
      hand.position.set(grip,height,-d*width).applyQuaternion(cart.quaternion).add(cart.position);
      hand.rotation.set(-.168,yaw,-d*.178,'YXZ');
      joint(arm,d*.187,.407,.001);
      solve(arm,j['elbow'+d],hand.position,.301,.277,d*r*.528-c,-1.214,-d*c*.528-r);
      joint(hip,d*.1,0,0);
      solve(hip,j['knee'+d],foot.position,.412,.388,c+d*r*.158,0,r-d*c*.158);
    }
    shade(j,ground,x,z,t);
  };
}
