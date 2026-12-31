import {radius,round,racers,at} from './north-jangja-course.js';

const {PI,sin,cos,atan2,floor}=Math;
const cycle=2*PI;
export function advance(p,i,t){
  const [lane,start,speed,cycles,scale]=racers[i];
  const r=radius(lane),length=round(r),d=start*length+t*speed;
  at(p,r,d);
  const phase=d*cycles/length;
  p.phase=phase-floor(phase);
  p.lean=p.bank*atan2(speed*speed,9.81*r);
  p.rate=speed*cycles/length;
  p.speed=speed/scale;
  p.omega=p.turn*speed;
  p.bob=sin(cycle*(2*p.phase-.178));
  p.sway=sin(cycle*p.phase);
  p.hip=.803+.033*p.bob-.052*p.bank;
  p.cross=.121*p.sway-.583*p.lean;
  return p;
}

// Express blade travel in the moving frame of the oval. While in
// contact, the blade points along its own velocity, including the
// different distances the inside and outside skate have to cover.
export function skate(q,p,s){
  const {phase,rate,speed,lean}=p;
  const cycleAt=phase+(s<0?.5:0);
  const f=cycleAt-floor(cycleAt),a=cycle*f,b=a-.844;
  const lift=f>.551?sin(PI*(f-.551)/.449)**2:0;
  const x=s*(.252-.157*cos(b)-.266*lift),z=.21*cos(a)-.022;
  const sweep=f>.551?PI/.449*sin(cycle*(f-.551)/.449):0;
  const dx=s*(.157*sin(b)*cycle-.266*sweep)*rate,dz=-.21*sin(a)*cycle*rate;
  q.x=x;
  q.z=z;
  q.lift=lift;
  q.yaw=atan2(dx-p.omega*z,speed+dz+p.omega*x);
  q.pitch=lift*(.257-.103*sin(a));
  q.roll=lean+s*(.124-.185*cos(b));
  return q;
}
