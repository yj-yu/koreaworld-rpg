// Shared coordinates let the visitor feel the far root while the
// grower holds its narrow end. Offset the second bunch as he turns.
import {stop} from './north-insam-beds.js';

const {sin,cos}=Math;
export function handle(T,j,i,local){
  const point=new T.Vector3();
  const reach=(u,h,v,b)=>local(b.position,point.set(stop+u,h,v));
  const left=j['hand-1'],right=j.hand1;
  return (time,turn,watch)=>{
    const x=-.139+.133*turn,h=1.119+.196*turn+.012*sin(5*time),z=.493+.102*turn;
    if(i===0){
      reach(x,h,z,right);
      reach(-.794-.103*turn,1.11+.24*(1-turn),.523+.027*sin(2*time),left);
      for(const d of [-1,1]){
        const hand=j['hand'+d],root=j['root'+d];
        hand.rotation.set(-.157,.35*d,-.447*d);
        root.position.copy(hand.position);
        root.position.z+=.055;
        root.rotation.set(.108*cos(2.36*time+d),.024*watch,.113*sin(3*time+d));
      }
    }else{
      reach(.726,.976+.04*sin(time*1.67),.575+.042*(1-turn),right);
      reach(.237*(1-watch)+(x+.078+.021*sin(3*time+1))*watch,1.019*(1-watch)+(h-.2)*watch,
        .535*(1-watch)+(z+.052-.019*cos(2.36*time+1))*watch,left);
      left.rotation.set(-.644,-.148,-.927);
      right.rotation.set(.14,.16,.31);
    }
  };
}
