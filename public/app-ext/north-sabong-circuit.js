// Follow the back tyre. The front travels a little farther on
// the turns. Curvature and handlebar deflection go to zero as the
// rider comes out of each corner.
const {sin,cos,hypot,atan,floor,PI}=Math;
export const speed=2.93,span=1.072;
const turn=6,straight=54,end=10.71,start=-33,v=5.536;
const n=96,arc=[];
function angle(t){return PI*.5*t*t*(3-2*t);}
let x=0,z=0;
for(let i=0;i<n;i++){
  arc.push({x,z});
  const a=angle((i+.5)/n);
  x+=cos(a);z+=sin(a);
}
arc.push({x,z});
const step=turn/x,distance=step*n;
function curvature(t){return 3*PI*t*(1-t)/distance;}
let extra=0;
for(let i=0;i<=n;i++){
  const p=arc[i];
  p.x*=step;p.z*=step;p.extra=extra;
  if(i<n)extra+=step*(hypot(1,span*curvature((i+.5)/n))-1);
}
const half=straight+end+2*distance;
export const loop=2*half;

export function ride(s){
  const times=floor(s/half),opposite=times%2!==0;
  let d=s-times*half,u=start,w=v,a=0,bend=0,front=s+2*times*extra;
  if(d<straight)u+=d;
  else{
    u+=straight;d-=straight;
    const last=d>=distance+end;
    if(d>=distance&&!last){
      u+=turn;w+=turn+d-distance;a=PI*.5;front+=extra;
    }else{
      if(last){d-=distance+end;front+=extra;}
      const t=d/distance,i=Math.min(n-1,floor(t*n)),f=t*n-i;
      const p=arc[i],q=arc[i+1];
      const x=p.x+(q.x-p.x)*f,z=p.z+(q.z-p.z)*f;
      a=angle(t);bend=curvature(t);
      front+=p.extra+(q.extra-p.extra)*f;
      if(last){u+=turn-z;w+=turn+end+x;a+=PI*.5;}
      else{u+=x;w+=z;}
    }
  }
  if(opposite){
    u=2*start+straight-u;w=2*v+2*turn+end-w;a+=PI;
  }
  return {u,v:w,a,front,steer:atan(span*bend),lean:atan(speed*speed*bend/9.81)};
}
