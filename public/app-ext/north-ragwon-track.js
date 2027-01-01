import {bend} from './north-ragwon-quay.js';
const {floor,hypot}=Math;
const span=57,turn=1.202,arc=3.75*turn;
export const loop=2*(span+arc);

// Fade the steering in and out. A half circle has a sudden change
// in angular speed where it meets the straight. The walker, a full
// pace behind the axle, would have to take a sideways jump there.
export function path(out,d){
  const r=d-loop*floor(d/loop),dir=r<span+arc?1:-1;
  const t=dir===1?r:r-span-arc,x0=dir===1?-15:42;
  let x,z,c,s,k=0;
  if(t<span){
    x=x0+dir*t;z=-turn*dir;c=dir;s=0;
  }else{
    const a=(t-span)/arc,w=a*(1-a),b=1-2*a;
    x=x0+dir*(span+arc*w*(1+w));
    z=dir*turn*(a*a*a*(20-30*a+12*a*a)-1);
    c=dir*b*(1+2*w);s=dir*16*w*w;
    k=32*w*(1-2*w-2*w*w)/(arc*hypot(c,s)**3);
  }
  const q=.00242*(x-5),h=hypot(c,s+q*c);
  out.x=x;out.z=z+bend(x)+18.882;
  out.c=c/h;out.s=(s+q*c)/h;
  out.curve=k*(hypot(c,s)/h)**3+.00242*out.c**3;
}
