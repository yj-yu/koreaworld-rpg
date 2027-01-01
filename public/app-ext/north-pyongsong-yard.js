import {line,crown} from './north-pyongsong-poplars.js';
import {sell} from './north-pyongsong-water.js';
import {roadster} from './north-pyongsong-cycle.js';
import {frame} from './north-kimchaek-kit.js';
import {rolling} from './north-pyongsong-tyres.js';
import {coach} from './north-pyongsong-body.js';
import {bay} from './north-pyongsong-bay.js';

const {sin,cos,atan,PI}=Math;
// The photograph shows a tall silver coach and two straighter
// fronts. Stand each body on a plane through its two axles.
const rows=[
  [-5.284,-3.34,-4.25,5.48,3.334,0xc3c6bc,0x172d47,0x968060],
  [.025,-4.48,1,5.22,3.176,0xf4efd8,0x923829,0xdfa954],
  [5.361,-3.95,3.2,4.86,2.963,0xeee9d6,0x27788a,0x22465e]
];
export function* fleet(k,{ground,block}){
  yield* bay(k,ground,rows);
  yield* roadster(k,{ground,block});
  yield* sell(k,{ground,block});
  for(const [i,[x,z,yaw,l,h,paint,band,trim]] of rows.entries()){
    const a=yaw*PI/180,c=cos(a),s=sin(a);
    const g=(u,v)=>ground(x+u*c-v*s,z+u*s+v*c);
    const axle=l-2.48,span=1.03;
    const front=g(span,axle)+g(-span,axle);
    const rear=g(span,-axle)+g(-span,-axle);
    const lean=g(span,axle)+g(span,-axle)-g(-span,axle)-g(-span,-axle);
    const floor=(front+rear)*.25;
    const b=frame(k,[x,floor+.041,z],yaw,atan((front-rear)/4/axle),atan(lean/4/span));
    const style={i,l,h,paint,band,trim,axle};
    yield* rolling(b,style);
    yield* coach(b,style);
    if(!i)block(x-1.37*c-(l-.874)*s,z-1.37*s+(l-.874)*c,
      .312,1.098,floor+2.663,floor-.211,yaw);
    block(x,z,2.496,2*l+.13,floor+h+.211,floor-.32,yaw);
  }
  const leaves=yield* line(k,{ground,block});
  const cut=k.count;
  yield* crown(k,leaves);
  return cut;
}
