import {steering,hub,rim,beam,axle} from './north-kumya-draw.js';

const {atan2,sin,cos,PI}=Math;
export function* hitch(T,j){
  const guide=yield* steering(),state={};
  const a=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3(1,0,0);
  const {bed,yoke,back}=j;
  const pair=[-1,1].map(s=>({s,wheel:j['wheel'+s],pole:j['pole'+s]}));
  return (road,d,bearing,neck)=>{
    guide(d,state);
    const yaw=-state.slip,c=cos(yaw),s=sin(yaw);
    const x=(axle+beam)*c-beam,z=-(axle+beam)*s;
    const turn=bearing+yaw+PI*.5;
    // Roll the frame on the axle. Sample where the tilted wheel
    // really meets the bank, including the shift under the hub.
    let lean=0,height=0;
    for(let i=0;i<5;i++){
      const mid=-hub*sin(lean),edge=rim*cos(lean);
      const plus=mid+edge,minus=mid-edge;
      const right=road(x+plus*s,z+plus*c),left=road(x+minus*s,z+minus*c);
      const next=atan2(left-right,2*edge);
      height=(left+right)*.5+hub*cos(next);
      const converged=Math.abs(lean-next)<.000008;
      lean=next;
      if(converged)break;
    }
    const pitch=atan2(road(x+.857*c,z-.857*s)-road(x-.857*c,z+.857*s),1.714);
    bed.position.set(x,height,z);
    bed.rotation.set(lean,yaw,pitch,'YXZ');
    yoke.position.copy(neck);
    yoke.quaternion.copy(back.quaternion);
    for(const {s:side,wheel,pole} of pair){
      wheel.position.set(0,0,side*rim).applyQuaternion(bed.quaternion).add(bed.position);
      const angle=(state.rolled-side*rim*turn)/hub;
      wheel.rotation.set(lean,yaw,angle,'YXZ');
      a.set(0,-.13,.574*side).applyQuaternion(yoke.quaternion).add(neck);
      b.set(-.919,.166,.549*side).applyQuaternion(bed.quaternion).add(bed.position);
      pole.position.copy(a);
      b.sub(a);
      pole.scale.x=b.length();
      pole.quaternion.setFromUnitVectors(axis,b.normalize());
    }
  };
}
