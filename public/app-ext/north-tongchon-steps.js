import {reach} from './north-pedestrian.js';
import {route} from './north-tongchon-route.js';
import {drape} from './north-tongchon-skirt.js';

const {PI,sin,cos,atan2,sqrt,hypot,min,max,floor}=Math;
const sides=[-1,1],stance=.583;
function mark(u,d){
  const [x,z,t]=route(u);
  return [x+d*.107*sin(t),z-d*.107*cos(t),t];
}
function step(shoe,ground,dist,d,still){
  const phase=dist+(d>0?.5:0)+.041;
  const t=phase-floor(phase);
  const start=still?dist+.083*d:dist+(.5*stance-t);
  let [x,z,a]=mark(start,d),rise=0,pitch=0;
  if(!still&&t>stance){
    const u=(t-stance)/(1-stance),blend=u*u*(3-2*u);
    const [next,v,b]=mark(start+1,d);
    const moving=hypot(next-x,v-z)>.002||Math.abs(b-a)>.003;
    x+=blend*(next-x);z+=blend*(v-z);a+=blend*(b-a);
    rise=moving?.083*sin(PI*u):0;pitch=moving?.169*sin(2*PI*u)*sin(PI*u):0;
  }
  const c=cos(a),s=sin(a);
  const level=(u,v)=>ground(x+c*u+s*v,z+s*u-c*v);
  const slope=atan2(level(.151,0)-level(-.069,0),.22);
  const roll=atan2(level(0,.049)-level(0,-.049),.098);
  const h=max(level(0,0),level(-.064,0)+.064*slope,level(.158,0)-.158*slope);
  shoe.position.set(x,h+.096+rise,z);
  shoe.rotation.set(pitch-slope,PI*.5-a+d*.051,roll,'YXZ');
}

export function steps(T,j,mesh,ground){
  const aim=reach(T),skirt=drape(mesh,j),{jacket,parcel,head}=j;
  function anchor(b,a,h,v){
    b.position.set(a,h,v).applyQuaternion(jacket.quaternion).add(jacket.position);
  }
  return ({time,point:[x,z,t,turn,active],still})=>{
    const p=time*2*PI,m=still?0:active*(turn?.38:1);
    const w=sin(p)*m,u=x+.019*w*sin(t),v=z-.019*w*cos(t),yaw=PI*.5-t;
    let y=ground(x,z)+.852-.021*m*cos(2*p-.638);
    for(const d of sides){
      const foot=j['foot'+d];
      step(foot,ground,time,d,still);
      const b=foot.position,r=hypot(b.x-u-d*.09*sin(t),b.z-v+d*.09*cos(t));
      y=min(y,b.y+sqrt(max(.01,.787**2-r*r)));
    }
    jacket.position.set(u,y,v);jacket.rotation.set(.054,yaw+.039*w,.026*w,'YXZ');
    anchor(head,0,.574,.006);
    head.rotation.set(.126+.03*w,yaw-.138*sin(p*.057)+.349*(1-active),.038*w,'YXZ');
    for(const d of sides){
      const arm=j['upper'+d],hand=j['hand'+d],leg=j['thigh'+d];
      anchor(arm,d*.169,.399,.001);
      const loaded=d>0;
      anchor(hand,d*(loaded?.368:.263),loaded?-.104:-.064,.036+d*w*(loaded?.071:.179));
      hand.rotation.set(.017*w,yaw,-d*.104,'YXZ');
      if(loaded){
        parcel.position.copy(hand.position);
        parcel.rotation.set(.088*w,yaw+.074*w,.057,'YXZ');
      }
      aim(arm,j['sleeve'+d],hand.position,.298,.277,d*sin(t)*.37-cos(t),-1,-sin(t)-d*cos(t)*.37);
      leg.position.set(u+d*.09*sin(t),y,v-d*.09*cos(t));
      aim(leg,j['calf'+d],j['foot'+d].position,.399,.395,cos(t),0,sin(t));
    }
    skirt(yaw,.019*w);
  };
}
