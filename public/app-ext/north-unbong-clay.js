// Source space is only 512 by 192. Small stone flecks and the
// cracked earth at the edge of the lane have separate rectangles.
export const soil=[5,85,151,99],grit=[165,85,154,99];
const {round,sin,cos,abs,floor}=Math;
function noise(i,j){
  const a=sin(i*73.751+j*65.297)*172245.31;
  return a-floor(a);
}

function surface(u,v,g,bed){
  const x=3.142*u,y=6.283*v;
  const wave=11*sin(9*x+3*y)+6*cos(14*x-y)+10*cos(6*x-7*y);
  const ridge=bed?12*cos(4*x-.331*sin(y))+cos(21*x+y)*4:0;
  const a=round(u*18),b=round(v*11);
  const t=noise(a,b),r=noise(a+82,b);
  const dx=u*18-a+.456-t*.92,dy=v*11-b+.45-r*.88;
  const pebble=dx*dx+dy*dy*1.83<.036*t+.003;
  const scuff=pebble?(dy>0?-38:53)*r:0;
  const k=g*2.143+wave*.47+ridge+scuff+9*(t-r);
  if(bed)return [143+k,108+.805*k,76+.624*k];
  const line=abs((u-.5)*2);
  const rut=abs(line-.531+.017*sin(y*3))<.105?-12:0;
  return [202+k+rut,175+.92*k+rut,135+.738*k+rut];
}

export function* earth(paint){
  yield* paint(soil,(u,v,g)=>surface(u,v,g,true));
  yield* paint(grit,(u,v,g)=>surface(u,v,g,false));
}
