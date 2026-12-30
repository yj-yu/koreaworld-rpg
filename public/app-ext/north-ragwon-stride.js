import {reach} from './north-pedestrian.js';
import {path,loop} from './north-ragwon-track.js';
import {radius,axle} from './north-ragwon-barrow.js';
const {PI,atan2,cos,sin,hypot,sqrt,max,min,floor}=Math;
export {loop};
const stride=loop/144,hipX=-1.164,front=.412,shin=.393;
export function porter(T,frame,j,surface,offset){
  const solve=reach(T),P={},A={};
  const legs=[-1,1].map(s=>({s,shoe:j['shoe'+s],thigh:j['thigh'+s],shin:j['shin'+s],
    ankle:new T.Vector3(),arm:j['arm'+s],lower:j['elbow'+s],hand:j['hand'+s],
    wheel:j['wheel'+s]}));
  function foot(p,d,v){
    path(p,d);
    const {c,s:b}=p;
    const t=hipX*p.curve,h=hypot(1,t);
    p.c=(c-b*t)/h;p.s=(b+c*t)/h;
    p.x+=hipX*c-v*p.s;p.z+=hipX*b+v*p.c;
  }
  function height(u,v){
    return surface.walk(P.x+P.c*u-P.s*v,P.z+P.s*u+P.c*v);
  }
  const {head,coat}=j;
  let wheelAngle=0,centre=0,priorX,priorZ,priorYaw;
  return (d,pace=1)=>{
    path(P,d);
    const yaw=atan2(P.s,P.c);
    if(priorYaw!=null){
      centre+=hypot(P.x-priorX,P.z-priorZ);
      wheelAngle+=atan2(sin(yaw-priorYaw),cos(yaw-priorYaw));
    }
    priorX=P.x;priorZ=P.z;priorYaw=yaw;
    P.h=height(0,0);
    frame.position.set(P.x,P.h,P.z-offset);frame.rotation.y=-yaw;
    const beat=d/stride,phase=beat*2*PI;
    const lean=atan2(hipX*P.curve,1),sx=sin(lean)*.102,sz=cos(lean)*.102;
    let hip=height(hipX,0)-P.h+.87+pace*(.021*sin(phase*2-.57)-.013);
    for(const {s,wheel,shoe,ankle}of legs){
      const v=axle*s;
      wheel.position.set(0,height(0,v)-P.h+radius,v);
      wheel.rotation.z=-(centre-wheelAngle*v)/radius;
      // Stop the foot at one world point from heel strike to toe off.
      const t=beat+(s<0?.5:0),q=t-floor(t),start=d+(.296-q)*stride;
      const f=max(0,(q-.592)/.408),a=f*f*(3-2*f);
      const lift=pace*sin(PI*f);
      foot(A,start+stride*a,s*(.106+.024*sin(PI*f)));
      const {x,z,c,s:b}=A;
      const u=P.c*(x-P.x)+P.s*(z-P.z),w=P.c*(z-P.z)-P.s*(x-P.x);
      shoe.position.set(u,surface.walk(x,z)-P.h+.005+.103*lift*lift,w);
      shoe.rotation.set(0,atan2(c*P.s-b*P.c,c*P.c+b*P.s),-.21*lift*cos(PI*f),'YXZ');
      ankle.set(0,.103,0).applyQuaternion(shoe.quaternion).add(shoe.position);
      const reach=.801**2-(ankle.x-hipX+sx*s)**2-(ankle.z-sz*s)**2;
      hip=min(hip,ankle.y+sqrt(max(0,reach)));
    }
    coat.position.set(hipX,hip,.014*sin(phase));
    coat.rotation.set(0,-lean*.317,-.021-pace*(.02+.019*cos(phase*2)));
    head.position.set(.112,.602,0).applyQuaternion(coat.quaternion).add(coat.position);
    head.rotation.set(.023*cos(phase),.261*sin(8*2*PI*d/loop)-.183+lean*.336,-.043+.03*sin(phase));
    for(const {s,arm,lower,hand,thigh,shin:leg,ankle}of legs){
      thigh.position.set(hipX-s*sx,hip,s*sz);
      solve(thigh,leg,ankle,front,shin,sz,.002,sx+s*.009);
      arm.position.set(.089,.378,.172*s).applyQuaternion(coat.quaternion).add(coat.position);
      hand.position.set(-.775,.922,.274*s);
      solve(arm,lower,hand.position,.291,.276,-.086,-1,s*.376);
    }
    return P;
  };
}
