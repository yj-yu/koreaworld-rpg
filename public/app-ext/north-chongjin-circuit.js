// Local measurements along the inner pavements of the two
// residential loops. Corners are intersections of the fitted lines.
const knots=[[-17.201,34.948,5.12],[13.396,33.948,5.08],
  [12.607,68.358,4.885],[-18.315,66.707,4.972]];
const {cos,sin,PI,tan,atan2,hypot,floor}=Math;
const tau=PI*2;
function turn([x,z,r],i){
  const [u,v]=knots[(i+3)%4],[a,b]=knots[(i+1)%4];
  const from=atan2(z-v,x-u)+(i===3?tau:0);
  const angle=(atan2(b-z,a-x)-from+tau*2)%tau;
  const d=r*tan(angle*.5),t=from+angle;
  const start=x-d*cos(from),back=z-d*sin(from);
  const cx=start-r*sin(from),cz=back+r*cos(from);
  return {r,from,angle,cx,cz,start,back,end:x+d*cos(t),front:z+d*sin(t)};
}
export const corners=knots.map(turn);
export const lap=corners.reduce((s,p,i)=>{
  const q=corners[(i+1)%4];
  p.at=s;
  p.endAt=s+p.r*p.angle;
  return p.endAt+hypot(p.end-q.start,p.front-q.back);
},0);
function sample(s){
  const n=floor(s/lap),s0=s-n*lap;
  let i=3;
  while(i>0&&s0<corners[i].at)i--;
  const p=corners[i],x=s0-p.endAt;
  const a=p.from+Math.min(p.angle,(s0-p.at)/p.r);
  if(x>0)return [p.end+x*cos(a),p.front+x*sin(a),a+n*tau];
  return [p.cx+p.r*sin(a),p.cz-p.r*cos(a),a+n*tau];
}
// A short symmetric filter eases into a bend. The angle continues
// through the seam to keep the tyre rotations continuous.
export function circuit(s){
  const a=sample(s-.57),b=sample(s+.57),[x,z]=sample(s);
  const angle=(a[2]+b[2])*.5;
  const t=atan2(b[1]-a[1],b[0]-a[0]);
  return [(a[0]+x*4+b[0])/6,(a[1]+z*4+b[1])/6,t+Math.round((angle-t)/tau)*tau];
}
