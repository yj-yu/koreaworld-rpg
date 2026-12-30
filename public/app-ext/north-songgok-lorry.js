import {frame} from './north-kimchaek-kit.js';
import {chassis} from './north-songgok-axles.js';
import {cabin} from './north-songgok-cab.js';
import {tray,consignment} from './north-songgok-flatbed.js';

function packedEarth(k,land,x,z){
  // A narrow, darker strip of compacted soil between the wheels.
  const p=(u,v,h)=>[x+u,land(x+u,z+v)+h,z+v];
  for(let i=0;i<8;i++){
    const a=i-4,b=a+1,t=i===0?.61:1,w=i===7?.64:1;
    k.face(p(a,-t,.036),p(a,t,.036),p(b,w,.036),p(b,-w,.036),
      0x92734d,[448,68,58,36]);
  }
  for(const u of [-2.979,1.711,3.021]){
    for(const d of [-1,1]){
      const v=d*1.028;
      k.face(p(u-.326,v-.174,.049),p(u-.263,v+.193,.049),
        p(u+.298,v+.188,.049),p(u+.278,v-.169,.049),0x745735);
    }
  }
}
export function* carrier(k,land,block){
  // Resolve both slopes over the wheelbase, then keep the body,
  // the sides of the bed and the stacked produce in the same frame.
  const x=21.967,z=-13.358,h=land(x,z);
  const pitch=Math.atan((land(x,z+1)-land(x,z-1))*.5);
  const roll=Math.atan((land(x+3,z)-land(x-3,z))/6);
  packedEarth(k,land,x,z);
  const cab=frame(k,[x,h+.017,z],0,pitch,roll);
  yield* chassis(cab);
  yield* cabin(cab);
  yield* tray(cab);
  block(x-.095,h-.216,z,8.448,2.535,3.221);
  return consignment(cab);
}
