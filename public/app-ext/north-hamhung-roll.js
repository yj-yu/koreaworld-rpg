import {radius,track} from './north-hamhung-spokes.js';

const {cos,sin,atan2,PI,floor}=Math;
const half=22.419,r=2.412,near=4.241,wide=2*half,bend=PI*r;
const far=near+2*r;
export const lap=2*wide+2*bend;

// Keep the tangent unwrapped. The shaft and wheels make a full
// turn at different radii before the pair passes the same spot again.
export function lane(d){
  const cycle=floor(d/lap),a=2*PI*cycle;
  let u=d-cycle*lap;
  if(u<wide)return [u-half,near,a];
  u-=wide;
  if(u<bend)return [half+r*sin(u/r),near+r-r*cos(u/r),a+u/r];
  u-=bend;
  if(u<wide)return [half-u,far,a+PI];
  const t=(u-wide)/r;
  return [-half-r*sin(t),far-r+r*cos(t),a+PI+t];
}
export function axle(bed,wheels,ground){
  return d=>{
    const [x,z,a]=lane(d),s=sin(a),c=cos(a);
    const l=ground(x+s*track,z-c*track),r=ground(x-s*track,z+c*track);
    const roll=atan2(l-r,2*track),y=(l+r)*.5+radius;
    bed.position.set(x,y,z);
    bed.rotation.set(roll,-a,0,'YXZ');
    for(const j of [-1,1]){
      const q=wheels['wheel'+j];
      q.position.set(0,0,j*track);
      q.rotation.z=-(d-j*track*a)/radius;
    }
    return {x,z,a,s,c,y,roll};
  };
}
