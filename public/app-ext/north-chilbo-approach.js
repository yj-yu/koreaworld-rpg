import {formation,byPlayer,scale,period,since,lift,gravity,pulse} from './north-chilbo-rally.js';

const {sin,cos,PI,abs,sqrt,min,max}=Math;
export const sides=[-1,1];
export const mix=(a,b,t)=>a+(b-a)*t;
export function planted(T,p,j,i){
  const [x,z,turn]=formation[i],yaw=turn*PI/180,f=scale[i];
  const left=new T.Vector3(),right=left.clone(),spin=new T.Quaternion();
  const goal=byPlayer[i];
  p.scale.setScalar(f);
  const move={};
  function shoe(d,v,e,t){
    // One foot plants before the other. On the return the foot
    // that planted last leaves the ground first.
    const lead=d===1,off=lead?.321:0;
    const lo=(t<0?.427:.389)+off;
    const a=1-pulse(abs(t),lo,lo+.357);
    const h=(a>0&&a<1)?.113*sin(a*PI):0;
    const b=mix(yaw,e.a,a);
    const dx=f*d*mix(.228,.197,a),dz=f*d*mix(.103,e.kind===2?.046:.087,a);
    v.set(mix(x,e.x,a)+dx*cos(b)+dz*sin(b),.091+h,
      mix(z,e.z,a)+dz*cos(b)-dx*sin(b));
    return a;
  }
  return time=>{
    let e=goal[0],t=since(time,e);
    for(let n=1;n<goal.length;n++){
      const dt=since(time,goal[n]);
      if(abs(dt)<abs(t)){e=goal[n];t=dt;}
    }
    const a=shoe(-1,left,e,t),b=shoe(1,right,e,t),r=(a+b)*.5;
    const facing=mix(yaw,e.a,r);
    const attack=e.kind===2;
    const air=attack?max(0,lift-gravity*t*t*.5):0;
    p.position.set((left.x+right.x)*.5,air,(left.z+right.z)*.5);
    p.rotation.y=facing;
    spin.copy(p.quaternion).invert();
    for(const d of sides){
      const foot=j['foot'+d],v=d<0?left:right;
      foot.position.set((v.x-p.position.x)/f,v.y,(v.z-p.position.z)/f).applyQuaternion(spin);
      foot.rotation.set(air*.718+(v.y-.091)*.8,.116*d,0,'YXZ');
      foot.position.y+=air*.164;
    }
    const prep=attack?max(0,1-abs(abs(t)-sqrt(2*lift/gravity)-.046)/.238):0;
    const hit=1-pulse(abs(t),.013,t<0?.358:.389);
    const y=e.kind===0?.711:e.kind===1?.884:.896;
    const bounce=.792+.019*cos(i*2.19+time*(24*PI/period));
    move.height=mix(bounce,y,hit)-prep*.141;
    move.event=e;move.t=t;move.hit=hit;move.turn=facing;
    return move;
  };
}
