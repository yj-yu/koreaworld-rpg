// One utility bicycle and its rider. The host owns the road, local frame
// and clock. Distance is measured in metres along the direction of travel.
import {reach} from './north-pedestrian.js';
import {bicycle,R,arm,crank,hub,axle} from './north-kilju-cycle.js';
import {jacket,trousers,hip,inseam,shin} from './north-kilju-coats.js';
export {axle};
const {cos,sin}=Math,both=[-1,1];
export function* rider(T,k,groups,key,parcel,palette){
  const group=new T.Object3D();
  const part=name=>groups.push([key+'/'+name,[0,0,0],k.count,group]);
  part('frame');
  jacket(k,parcel,palette);
  yield;
  bicycle(k,part,parcel,palette?.bag,palette?.frame);
  yield;
  trousers(k,part);
  const limb=reach(T),goal=new T.Vector3();
  yield;
  return joints=>{
    const bone=n=>joints[key+'/'+n],pedals=bone('pedals');
    pedals.position.set(hub,crank,0);
    const riders=both.map(side=>{
      const thigh=bone('thigh'+side),leg=bone('shin'+side),foot=bone('shoe'+side),wheel=bone('rim'+side);
      thigh.position.set(hip[0],hip[1],hip[2]*side);
      wheel.position.set(axle*side,R,0);
      return {side,thigh,leg,foot,wheel};
    });
    return {group,spin(d){
      const roll=-d/R,phase=roll*.421;
      pedals.rotation.z=phase;
      for(const {wheel,side,thigh,leg,foot} of riders){
        wheel.rotation.z=roll;
        const x=hub+side*arm*cos(phase),h=crank+side*arm*sin(phase);
        foot.position.set(x-.094,h+.013,side*.149);
        goal.set(x-.094,h+.122,side*.149);
        limb(thigh,leg,goal,inseam,shin,1,0,side*.082);
      }
    }};
  };
}
