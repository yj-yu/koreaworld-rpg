import {step} from './north-pyongsong-march.js';
import {limbs} from './north-pyongsong-pose.js';

const {sin,cos}=Math;
// The two sets of hand targets come from the handle bars at the
// axle tilt. The feet are planted in the world as the cart turns.
export function porter(T,i,j,body,ground){
  const feet=step(i,ground),pose=limbs(T,j);
  const bar=i?.825:.574,forward=i?.492:-.223;
  return (d,p,still)=>{
    const hip=feet(body,j,d,p,still),tilt=p.tilt;
    const look=still?0:sin(1.117*d+i);
    const lean=i?.191:.102;
    pose.top(hip,lean,.05+.096*look,.074*sin(1.43*d+i));
    if(j.pack){
      j.pack.position.copy(j.jacket.position);
      j.pack.rotation.copy(j.jacket.rotation);
    }
    for(const s of [-1,1]){
      const side=s*.219;
      const h=p.h+bar*cos(tilt)-side*sin(tilt)-body.position.y;
      const u=side*cos(tilt)+bar*sin(tilt);
      const grip=j['hand'+s];
      grip.position.set(u,h,forward);
      grip.rotation.set(i?-.39:.71,0,tilt);
      pose.side(s,i?-.38:-.86);
    }
  };
}
