import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
const {PI,sin,cos}=Math;

export function* hat(k){
  const n=24;
  for(let j=0;j<n;j++){
    const p=(i,r)=>{
      const a=i*PI*2/n,t=cos(a);
      const brim=.068+(r-.111)*(.167*cos(3*a+.2)-.163*t);
      return [r*t,brim,-.01+r*1.044*sin(a)];
    };
    const bands=[.099,.137,.148,.182,.189,.22,.235];
    for(let b=0;b<bands.length-1;b++){
      const r=bands[b],v=bands[b+1];
      const straw=b&1?0x927044:j%2?0xbc975f:0xc8a66c;
      k.face(p(j,r),p(j+1,r),p(j+1,v),p(j,v),straw);
    }
    rod(k,p(j,.235),p(j+1,.235),.0051,0x715737);
    if(j%6===5)yield;
  }
  rings(k,[[0,.039,-.01,.121,.139],[0,.084,-.01,.128,.14,0xb6976d],
    [0,.107,-.01,.125,.14,0x645138],[0,.156,-.013,.116,.131,0xba9059],
    [0,.163,-.012,.111,.128,0xa6824f],[0,.19,-.012,.101,.106,0xc4a065],
    [0,.177,-.008,.067,.064,0xaa8451]],16);
  for(const s of [-1,1]){
    rod(k,[.101*s,.055,.039],[.063*s,-.116,.028],.0026,0x805e35);
    rod(k,[.063*s,-.116,.028],[0,-.159,.059],.0026,0x805e35);
  }
  yield;
}
