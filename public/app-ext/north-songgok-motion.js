import {reach} from './north-pedestrian.js';
import {sides} from './north-songgok-palette.js';
import {pitch,span} from './north-songgok-cases.js';

const {sin,cos,atan}=Math;
// Two sorters stand just behind the three tiers of cases. Both
// coordinates sit above the gap between a pair of adjacent cases.
export const stations=[3.5,11.5].map(i=>[-18.79+i*span,-17.222]);
function grip(j,t,table){
  // Inspect the fruit over the gap. Pass it between the gloves at
  // the crest, then lower it into the next case. No hidden return.
  const f=sin(t),lift=1-f*f,x=.214*f;
  const h=table+.089+lift*.203,v=.56-.161*lift;
  j.fruit.position.set(x,h,v);
  j.fruit.rotation.set(.15*f,2.53*f,.14*sin(t*2));
  for(const d of sides){
    const a=Math.min(1,Math.max(0,-d*f*2.832-.247));
    const open=a*a*(3-2*a);
    const arm=j['hand'+d];
    arm.position.set(x+d*.081+open*(.186*d-x),h-.003+.042*open,
      v-.011+open*(.472-v));
    arm.rotation.set(-.119,.216*d,-d*(.381-.217*open));
  }
}
export function pose(T,j,parent,i,read){
  const [x,z]=stations[i],h=read(x,z);
  parent.position.set(x,h,z);
  const {chest,head}=j,solve=reach(T);
  for(const d of sides){
    const p=d*.136,q=d*.051;
    const foot=j['foot'+d];
    const a=read(x+p,z+q+.099)-read(x+p,z+q-.099);
    const b=read(x+p+.099,z+q)-read(x+p-.099,z+q);
    foot.rotation.set(-atan(a/.198),.087*d,atan(b/.198),'YXZ');
    foot.position.set(p,read(x+p,z+q)-h+.125,q);
  }
  const table=read(x,-16.587)-h+3*pitch-.023;
  const joint=(out,u,y,v)=>out.set(u,y,v).applyQuaternion(chest.quaternion).add(chest.position);
  return time=>{
    const t=time*(i?.967:1.075)+i*1.865;
    const f=sin(t),lean=f*f;
    chest.position.set(.071*f,.91-.046*lean,.013+.045*lean);
    chest.rotation.set(.143+.175*lean,.166*f,-.037*f,'YXZ');
    joint(head.position,0,.553,.017);
    head.rotation.set(.224+.147*lean,.261*f,.049*sin(2*t+.285),'YXZ');
    grip(j,t,table);
    for(const d of sides){
      const arm=j['arm'+d],leg=j['hip'+d];
      joint(arm.position,d*.189,.415,.012);
      solve(arm,j['cuff'+d],j['hand'+d].position,.288,.272,.685*d,-1,-.228);
      joint(leg.position,d*.102,0,0);
      solve(leg,j['calf'+d],j['foot'+d].position,.423,.405,.222*d,0,1);
    }
  };
}
