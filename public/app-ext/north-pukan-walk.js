// Two tracks around the bend. Sample the stance point on the curve
// once per stride, including on the returning turns. Interpolate only
// from toe off to heel strike, so feet stay at their world contacts.
import {reach} from './north-pedestrian.js';
const {PI,cos,sin,hypot,floor,atan2,sqrt,min,max}=Math;
const radius=.748,run=48,turn=PI*radius;
export const length=2*(run+turn);
export function route(out,d,offset){
  const t=d-length*floor(d/length),r=radius+offset;
  let x,z,a,b;
  if(t<run){
    x=t-24;z=-r;a=1;b=0;
  }else if(t<run+turn){
    const m=(t-run)/radius;
    x=24+r*sin(m);z=-r*cos(m);a=cos(m);b=sin(m);
  }else if(t<2*run+turn){
    x=24-(t-run-turn);z=r;a=-1;b=0;
  }else{
    const m=(t-2*run-turn)/radius;
    x=-24-r*sin(m);z=r*cos(m);a=-cos(m);b=-sin(m);
  }
  const q=x-.05,h=hypot(q,1.64);
  z+=.183+.0668*(h-q);
  b+=.0668*(q/h-1)*a;
  const w=hypot(a,b);
  out.x=x;out.z=z;out.c=a/w;out.s=b/w;
  return out;
}

export function shoes(T,j,scale,track,offset,strides,phase,along=route,metres=length){
  const limb=reach(T),step=metres/strides;
  const A={},B={},kids=[-1,1].map(s=>({s,
    leg:j['leg'+s],shin:j['shin'+s],shoe:j['shoe'+s],ankle:new T.Vector3()}));
  function target(p,d,s){
    along(p,d,offset);
    p.x-=p.s*.091*s*scale;p.z+=p.c*.091*s*scale;
  }
  return (P,d,stop)=>{
    const beat=d/step+phase,swing=2*PI*beat;
    let hip=.862+.019*sin(swing*2-.917);
    for(const {s,shoe,ankle}of kids){
      const t=beat+(s<0?.5:0),q=t-floor(t);
      const start=d+(.306-q)*step,u=max(0,(q-.612)/.388);
      const a=u*u*(3-2*u),lift=sin(PI*u)*(1-stop);
      target(A,start,s);target(B,start+step,s);
      const x=A.x+a*(B.x-A.x),z=A.z+a*(B.z-A.z);
      const r=P.c*(x-P.x)+P.s*(z-P.z),v=P.c*(z-P.z)-P.s*(x-P.x);
      const c=A.c+a*(B.c-A.c),w=A.s+a*(B.s-A.s);
      const theta=atan2(w,c),dx=.089*cos(theta),dz=.089*sin(theta);
      const slope=atan2(track.crown(x+dx,z+dz)-track.crown(x-dx,z-dz),.178);
      shoe.position.set(r/scale,(track.crown(x,z)-P.h)/scale+.008+.109*lift*lift,v/scale);
      shoe.rotation.set(0,atan2(c*P.s-w*P.c,c*P.c+w*P.s),slope-.26*lift*cos(PI*u),'YXZ');
      ankle.set(0,.105,0).applyQuaternion(shoe.quaternion).add(shoe.position);
      hip=min(hip,ankle.y+sqrt(max(0,.801**2-ankle.x**2-(ankle.z-.094*s)**2)));
    }
    j.body.position.set(0,hip,.013*sin(swing));
    for(const {s,leg,shin,ankle}of kids){
      leg.position.set(0,hip,s*.094);
      limb(leg,shin,ankle,.412,.393,1,0,s*.088);
    }
    return swing;
  };
}
