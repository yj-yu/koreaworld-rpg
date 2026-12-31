// Distances follow the blade line. The change in heading through each
// semicircle is exactly pi. Bank the body a little before each bend.
const {sin,cos,PI,min,max}=Math;
export const cx=-51,cz=105,straight=20,level=.047;
export const radius=i=>11.15+3.26*i;
export const round=r=>4*straight+2*PI*r;
export const racers=[
  [0, .093,5.09,25,1.017],[0, .554,5.09,23,.964],
  [1, .103,5.56,26,.988],[1, .577,5.56,24,1.003],
  [2, .121,6.19,27,1.054],[2, .626,6.19,25,.945]
];
function entry(x){
  const t=max(0,min(1,.5+x/6));
  return t*t*(3-2*t);
}
export function at(out,r,d){
  const half=2*straight+PI*r;
  const lap=d-2*half*Math.floor(d/(2*half));
  const flip=lap>=half,s=flip?-1:1;
  const x=lap-(flip?half:0),y=x-2*straight;
  const a=y>0?y/r:0;
  out.x=cx+s*(y<=0?x-straight:straight+r*sin(a));
  out.z=cz-s*r*cos(a);
  out.yaw=PI*.5-a-(flip?PI:0);
  out.turn=y>0?1/r:0;
  out.bank=entry(y)+entry(-x)-entry(x-half);
  return out;
}
