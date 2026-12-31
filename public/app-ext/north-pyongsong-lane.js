import {radius,track} from './north-pyongsong-barrow.js';
const {PI,sin,cos,floor,atan}=Math;
const half=6.05,r=2.104,turn=r*PI,width=2*half;
const first=5.704,last=first+2*r,lap=2*(turn+width);

// The axle follows a closed path between the buses and the road.
// Heading stays unwrapped so both wheels keep their own mileage.
export function circuit(d){
  const n=floor(d/lap),a=2*PI*n;
  let s=d-n*lap;
  if(s<width)return [s-half,first,a];
  s-=width;
  if(s<turn)return [half+r*sin(s/r),first+r-r*cos(s/r),a+s/r];
  s-=turn;
  if(s<width)return [half-s,last,a+PI];
  const v=(s-width)/r;
  return [-half-r*sin(v),last-r+r*cos(v),a+PI+v];
}
export function paving(ground){
  return (u,v)=>ground(u,v)+.036;
}
export function travel(j,base,ground){
  const y=paving(ground);
  j.wheel1.position.z=track;
  j['wheel-1'].position.z=-track;
  j['wheel-1'].rotation.y=PI;
  return d=>{
    const [x,z,a]=circuit(d),c=cos(a),s=sin(a);
    const L=y(x+s*track,z-c*track),R=y(x-s*track,z+c*track);
    const h=(L+R)*.5+radius;
    const tilt=atan((R-L)/(2*track));
    base.position.set(x,h,z);base.rotation.set(-tilt,-a,0,'YXZ');
    j.wheel1.rotation.z=-(d-a*track)/radius;
    j['wheel-1'].rotation.z=(d+a*track)/radius;
    return {x,z,a,h,tilt,c,s};
  };
}
