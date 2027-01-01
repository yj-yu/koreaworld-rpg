import {footprint} from './north-display-kit.js';
import {sheaf} from './north-rice-sheaf.js';
import {flood} from './north-rice-tread.js';

const {PI,sin,cos}=Math;
const stacks=[
  [-3.053,.142,[[0,-.371],[-.191,.042],[.213,.011],[-.021,.411]]],
  [3.447,.25,[[-.203,-.182],[.21,-.177],[0,.228]]]
];

export function* loads(k,work){
  let n=0;
  for(const [x,z,offsets] of stacks){
    for(const [u,v] of offsets){
      const [a,y,b]=work.point(x+u,flood-.004,z+v);
      k.place(a,y,b,n*131);
      yield* sheaf(k,++n,.895+.136*sin(2.682*n)**2);
      yield;
    }
  }
  k.place(0,0,0,0);
}

export function stackBounds(site,work){
  const r=site.angle*PI/180,c=cos(r),s=sin(r);
  return stacks.map(([x,z],i)=>{
    const [u,,v]=work.point(x,0,z);
    const center={x:site.x+c*u-s*v,z:site.z+s*u+c*v,
      angle:site.angle+work.turn,y:site.y+flood};
    const end=i?.461:.611;
    return footprint(center,.427,-end,end,1.03);
  });
}
