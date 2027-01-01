import {lattice} from './north-pegae-lattice.js';
import {shaft} from './north-pegae-tube.js';
import {way} from './north-pegae-route.js';

const steel=0x939fa5,edge=0xc3c5c2,bolt=0x4b5360;
function support(k,h,open){
  k.box(0,.04,0,1.134,.927,.986,0x97928b);
  k.box(0,.534,0,.776,.116,.741,bolt);
  if(open)lattice(k,h);
  else shaft(k,[0,.57,0],[0,h-.931,0],.364,steel,8,.198);
  k.box(0,h-1.067,0,4.385,.161,.246,bolt);
  k.box(0,h-.923,0,4.412,.154,.276,edge);
  for(const j of [-1,1]){
    const u=j*way.radius;
    shaft(k,[0,h-2.128,0],[u,h-1.082,0],.113,steel);
    k.box(u,h-.57,0,.123,.714,.238,steel);
    k.box(u,h-.232,0,.149,.108,1.625,bolt);
    for(const v of [-.694,0,.694]){
      shaft(k,[u-.119,h-.142,v],[u+.119,h-.142,v],.129,steel,6,.129,true);
    }
  }
}

export function* line(k,path,ground,block){
  const {curve,headings}=path;
  k.place(0,0,0,0);
  for(let j=1;j<curve.length;j++){
    const a=curve[j-1],p=curve[j];
    shaft(k,[a.x,a.y,a.z],[p.x,p.y,p.z],.022,0x454d54,4);
    if(j%38===0)yield;
  }
  for(let i=2;i<way.stops.length-2;i++){
    const [x,z,,top]=way.stops[i],h=ground(x,z);
    const a=-headings[i]*180/Math.PI;
    k.place(x,h,z,a);
    support(k,top-h,i>=way.stops.length-7);
    block(x,h-.49,z,1.137,.988,top-h+.49,a);
    yield;
  }
}
