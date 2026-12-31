import {reach} from './north-pedestrian.js';

export const period=7.4;
const {sin,cos,min,max}=Math;
function ease(t){
  const u=min(1,max(0,t));
  return u*u*(3-2*u);
}
export function serve(T,j){
  const limb=reach(T),{cup,ladle,chest,head}=j;
  const left=j['hand-1'],right=j.hand1;
  const from=(p,x,y,z)=>p.set(x,y,z).applyQuaternion(chest.quaternion).add(chest.position);
  for(const d of [-1,1]){
    const foot=j['foot'+d];
    foot.position.set(.125*d,.11,-.64+.062*d);
    foot.rotation.y=.139*d;
  }
  return t=>{
    const mix=(s,d,a,w)=>ease((t-s)/d)-ease((t-a)/w);
    const lift=mix(.944,.904,6.472,.902),pass=mix(1.625,1.031,4.22,.982);
    const pour=mix(2.833,.56,3.636,.511),offer=mix(4.588,1.007,6.138,.958);
    const fill=1-lift,sway=2*Math.PI*t/period;
    chest.position.set(-.026+.05*pass,.933+.009*lift,-.631+.05*fill);
    chest.rotation.set(.132+.173*fill+.088*offer,.142-.179*fill,.029*sin(sway),'YXZ');
    from(head.position,0,.579,.036);
    head.rotation.set(.326-.243*offer+.02*sin(3*sway),-.241+.356*pass,.06*sin(sway*2),'YXZ');
    cup.position.set(.047+.113*offer+.102*pass,1.284-.012*pass+.018*offer,-.225+.07*pass+.21*offer);
    right.position.copy(cup.position);right.position.x+=.072;
    right.rotation.set(.198,-.233,.11);
    ladle.position.set(-.243+.392*pass+.043*fill*sin(sway*6),
      1.277+.11*lift+.018*sin(Math.PI*pass)+.033*pour,.007-.15*pass+.017*fill*cos(sway*6));
    ladle.rotation.x=-.812*lift-.772*pour;
    left.position.set(-.162,.147,-.116).applyQuaternion(ladle.quaternion).add(ladle.position);
    left.rotation.set(-.061-.197*pour,.328,.133);
    for(const d of [-1,1]){
      const arm=j['arm'+d],hip=j['hip'+d];
      from(arm.position,.19*d,.405,0);
      limb(arm,j['cuff'+d],j['hand'+d].position,.303,.267,1.053*d,d>0?-.393:-.644,-.523);
      from(hip.position,.104*d,0,0);
      limb(hip,j['calf'+d],j['foot'+d].position,.44,.411,.181*d,0,1);
    }
  };
}
