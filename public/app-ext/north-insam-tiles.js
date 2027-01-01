import {main} from './north-insam-bays.js';

export const slate=0x626568,edge=0x343435;
const courses=[
  [-.274,.157,.477], [0,0,.514], [.098,.046,.389],
  [.47,.331,.161], [.791,.718,.048], [1,1,0]
];
// The horizontal eaves and the top of the hip curve in opposite
// directions. Sample the same corners for the close tile caps.
export function point(q,side,t,i){
  const [p,r,lift]=courses[i];
  const over=q===main?1.254:.798;
  const radius=q.w+over-.234;
  const w=q.w+over-Math.max(0,p)*radius;
  const d=q.d+over-Math.max(0,p)*Math.max(.4,radius-.724);
  const u=t*2-1,k=side===1||side===2?1:-1;
  const h=q.h+(i===0?-.191:r*q.rise)+lift*Math.pow(u,6)*(q===main?1:.634);
  return [q.x+(side%2?k*w:-k*u*w),h,q.z+(side%2?-k*u*d:-k*d)];
}
export function hip(m,q){
  for(let side=0;side<4;side++){
    const n=q===main?(side%2?18:12):10;
    for(let j=0;j<n;j++)for(let i=0;i<5;i++){
      const at=(b,r)=>point(q,side,(j+b)/n,i+r);
      m.face([at(0,0),at(1,0),at(1,1),at(0,1)],i===0?edge:i===1?0x5a5852:slate);
    }
  }
  const ridge=point(q,0,0,5)[2]-q.z;
  m.block(q.x,q.h+q.rise-.081,q.z,.573,.255,2*ridge+.118,edge);
  for(const s of [-1,1]){
    m.block(q.x,q.h+q.rise+.151,q.z+ridge*s,.396,.221,.438,slate);
  }
}
