import {lap,north,south,radius} from './north-kumya-loop.js';

const {cos,sin,floor}=Math;
export const beam=.89,axle=2.317,hub=.523,rim=.767;
const span=beam+axle,run=south-north,n=224,half=lap*.5;

// Integrate the no-slip axle behind the yoke once for half a circuit.
// At each point the axle velocity must be parallel to the two rims.
// The other straight and bend are the same route turned by 180 degrees.
export function* steering(){
  const path=new Float32Array((n*2+1)*2);
  let loss=0,angle=0;
  for(let pass=0;pass<2;pass++){
    loss=0;
    for(let j=0;j<n*2;j++){
      const k=j>=n?1/radius:0;
      const ds=(j<n?run:half-run)/n;
      const mid=angle+.5*ds*(k-(sin(angle)+beam*k*cos(angle))/span);
      path[2*j]=angle;path[2*j+1]=loss;
      angle+=ds*(k-(sin(mid)+beam*k*cos(mid))/span);
      loss+=ds*(1-cos(mid)+beam*k*sin(mid));
      if(j%112===111)yield;
    }
  }
  path[n*4]=angle;path[n*4+1]=loss;
  return (d,state)=>{
    const h=floor(d/half),part=d-h*half;
    const t=part<run?n*part/run:n+n*(part-run)/(half-run);
    const a=Math.min(2*n-1,floor(t)),f=t-a;
    state.slip=path[2*a]*(1-f)+path[2*a+2]*f;
    state.rolled=d-h*loss-path[2*a+1]*(1-f)-path[2*a+3]*f;
  };
}
