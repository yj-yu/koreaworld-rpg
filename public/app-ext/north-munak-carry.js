import {reach} from './north-pedestrian.js';
import {place,stride} from './north-munak-round.js';
import {stand,grip} from './north-munak-sheaves.js';

const {PI,sin,cos,atan2,sqrt,hypot,min,max,floor}=Math;
const sides=[-1,1],stance=.583;
function mark(u,d){
  const [x,z,t]=place(u);
  return [x+d*.107*sin(t),z-d*.107*cos(t),t];
}
function step(shoe,ground,dist,d,still){
  const phase=dist/stride+(d>0?.5:0)+.041;
  const t=phase-floor(phase);
  const start=still?dist+.083*d:dist+(.5*stance-t)*stride;
  let [x,z,a]=mark(start,d),rise=0,pitch=0;
  if(!still&&t>stance){
    const u=(t-stance)/(1-stance),blend=u*u*(3-2*u);
    const [next,v,b]=mark(start+stride,d);
    x+=blend*(next-x);z+=blend*(v-z);a+=blend*(b-a);
    rise=.089*sin(PI*u);pitch=.187*sin(2*PI*u)*sin(PI*u);
  }
  const c=cos(a),s=sin(a);
  const level=(u,v)=>ground(x+c*u+s*v,z+s*u-c*v);
  const slope=atan2(level(.151,0)-level(-.069,0),.22);
  const roll=atan2(level(0,.049)-level(0,-.049),.098);
  const h=max(level(0,0),level(-.064,0)+.064*slope,level(.158,0)-.158*slope);
  shoe.position.set(x,h+.096+rise,z);
  shoe.rotation.set(pitch-slope,PI*.5-a+d*.051,roll,'YXZ');
}

export function carry(T,j,ground){
  const {chest,head,fodder}=j,aim=reach(T);
  function anchor(b,a,h,v){
    b.position.set(a,h,v).applyQuaternion(chest.quaternion).add(chest.position);
  }
  return ({dist,lean,amount,still,point:[x,z,t]})=>{
    const p=still?0:2*PI*dist/stride;
    const w=sin(p),u=x+.017*w*sin(t),v=z-.017*w*cos(t);
    const yaw=PI*.5-t+lean*1.571;
    const g=ground(x,z),s=cos(yaw),c=sin(yaw);
    let y=g+(still?.859:.845-.027*cos(2*p-.66))-.06*lean;
    for(const d of sides){
      const shoe=j['shoe'+d];
      step(shoe,ground,dist,d,still);
      const b=shoe.position;
      const r=hypot(b.x-u-d*.093*sin(t),b.z-v+d*.093*cos(t));
      y=min(y,b.y+sqrt(max(.01,.789**2-r*r)));
    }
    chest.position.set(u,y,v);
    chest.rotation.set(.128+.546*lean,yaw+.03*w,.023*w,'YXZ');
    anchor(head,0,.579,.015);
    head.rotation.set(.063+.369*lean,yaw+.098*sin(p*.134),.034*w,'YXZ');
    // Bring the binding to the edge of the rack before letting go.
    const bundle=amount>0||lean>.002,offset=.409+lean*(stand-.409);
    const rack=ground(x+stand*c,z+stand*s);
    const level=(y+.154)*(1-lean)+(rack+1.028)*lean;
    fodder.position.set(x+c*offset,level,z+s*offset);
    fodder.rotation.set(0,yaw,.023*w*(1-lean),'YXZ');
    fodder.scale.setScalar(max(.0001,amount));
    for(const d of sides){
      const arm=j['arm'+d],hand=j['hand'+d],leg=j['leg'+d];
      anchor(arm,d*.177,.412,.004);
      const open=amount>0?0:1-min(1,lean*1.65);
      const travel=open*(.149*d*w-.392);
      const lateral=d*(grip+.054*open);
      hand.position.set(x+c*(offset+travel)+s*lateral,level-.093-.121*open,
        z+s*(offset+travel)-c*lateral);
      if(amount>0){
        hand.position.set(grip*d,-.093,0).applyQuaternion(fodder.quaternion).add(fodder.position);
      }
      hand.rotation.set(bundle?-.39:.144,yaw,-d*.128,'YXZ');
      aim(arm,j['elbow'+d],hand.position,.304,.284,d*s*.38-c,-1,-s-d*c*.38);
      leg.position.set(u+d*.093*sin(t),y,v-d*.093*cos(t));
      aim(leg,j['shin'+d],j['shoe'+d].position,.409,.387,cos(t),0,sin(t));
    }
  };
}
