import {reach} from './north-pedestrian.js';

const {sin,cos,PI,min,max}=Math;
const ease=t=>t*t*(3-2*t);
const phase=(t,a,b)=>ease(max(0,min(1,(t-a)/(b-a))));
export function service(T,q){
  const solve=reach(T),hip=.896;
  return seconds=>{
    const t=seconds%9.5;
    const show=phase(t,.93,3.25)-phase(t,5.814,8.01);
    const lift=phase(t,0,1.18)-phase(t,2.441,3.69)
      +phase(t,5.427,6.618)-phase(t,7.491,8.641);
    const a=.069+.212*show,b=sin(t*2*PI/9.5);
    q.body.position.set(0,hip,0);
    q.body.rotation.x=a;
    q.head.position.set(0,hip+.579*cos(a),.579*sin(a)+.025);
    q.head.rotation.set(.13+.201*lift,-.216+.326*b,.021*b,'YXZ');
    const x=-.072+.128*show,z=.391+.134*show;
    const y=.925+.177*lift;
    q.tray.position.set(x,y,z);
    for(const s of [-1,1]){
      const arm=q['arm'+s],fore=q['fore'+s],hand=q['hand'+s];
      arm.position.set(.173*s,hip+.387*cos(a),.387*sin(a));
      hand.position.set(x+.249*s,y+.039,z-.036);
      solve(arm,fore,hand.position,.292,.259,.68*s,-1,-.251);
    }
  };
}
