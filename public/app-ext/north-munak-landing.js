import {lime} from './north-munak-swatch.js';

const back=7.371,edge=9.282,level=.198,span=12.42,limit=15.98;
const {abs,ceil,max,min}=Math;
const stone=0xb0a79a;
// Four shutter bays in the long building that faces the eastern patch.
// Each ramp has its own toe height. The slope along the wall is enough
// for the steps at one end to have two more risers than at the other.
function ramp(k,d,land){
  const h=land(d*limit,(edge+back)*.5)+.068;
  const point=(i,j,dy=0)=>[d*(i?limit:span),(i?h:level)+dy,back+j*(edge-back)];
  for(let i=0;i<5;i++){
    const a=i*.2,b=a+.2,c=i%2?0xd0c8bb:0xbeb7ab;
    k.face(point(0,a),point(0,b),point(1,b),point(1,a),c,lime);
  }
  for(const j of [0,1])k.face(point(0,j,-.985),point(1,j,-.277),
    point(1,j),point(0,j),stone,lime);
  return x=>level+(abs(x)-span)/(limit-span)*(h-level);
}
function stair(k,u,land){
  const tread=.276,w=2.414;
  let n=2,step;
  for(;n<9;n++){
    const toe=edge+tread*n;
    step=(level-max(land(u-w*.5,toe),land(u+w*.5,toe))-.086)/n;
    if(step<=.187)break;
  }
  for(let j=0;j<n;j++){
    const x=edge+(j+.5)*tread,h=level-(j+1)*step;
    k.box(u,h-.272,x,w,.481,tread,0xad9f89,lime);
    k.box(u,h-.016,x,w+.036,.032,tread+.016,0xc0b9a8,lime);
  }
  return (x,z)=>{
    if(abs(x-u)>w*.5+.018||z>edge+n*tread+.008)return;
    return level-step*min(n,ceil((z-edge)/tread));
  };
}
export function landing(k,bays,land){
  k.box(0,level-.648,8.325,span*2,1.14,1.912,0x9f927f,lime);
  k.box(0,level-.043,8.325,span*2,.086,1.914,0xb9b09c,lime);
  for(let i=-7;i<=7;i++)k.front(i*1.639,level-.33,edge+.004,.023,.444,0x897e6f);
  const west=ramp(k,-1,land),east=ramp(k,1,land);
  const steps=bays.map(u=>stair(k,u,land));
  return (u,v)=>{
    if(abs(u)>limit||v<back)return;
    if(v>edge){
      for(const test of steps){
        const y=test(u,v);
        if(y!=null)return y;
      }
      return;
    }
    if(u>span)return east(u);
    if(u< -span)return west(u);
    return level;
  };
}
