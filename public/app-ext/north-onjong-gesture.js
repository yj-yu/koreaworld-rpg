// Pose both beaters from the heads out to the hands. The chest
// carries the strap, both wooden shells and the lacing as one unit.
import {stick,ball,axis,head,depth,brass} from './north-onjong-drum.js';

const {sin,cos}=Math;
export function gesture(T,i){
  const forward=new T.Vector3(0,0,1),dir=new T.Vector3();
  return (p,d,body,t)=>{
    const hand=p['hand'+d];
    const u=hand.position,r=hand.quaternion;
    if(i===0){
      // Use the projection of the faceted tip at contact.
      const a=(1-cos(t*7.19+d*1.462))*.5;
      const b=.493-.224*a,q=.357-.836*a;
      dir.set(-d*sin(b),-cos(b)*sin(q),cos(b)*cos(q));
      u.set(d*(head+(d>0?ball*.89:.008)+.106*a),axis+.026+.186*a,depth+.023+.046*a);
      u.addScaledVector(dir,-stick);
      r.setFromUnitVectors(forward,dir);
    }else if(i===1){
      const lift=.36+.64*(.5-.5*cos(t*4.81));
      const beat=.5-.5*cos(t*6.201+.18);
      const x=-.153+.031*lift,y=.247+.111*lift;
      if(d<0){
        u.set(x,y,brass-.104);
        r.identity();
      }else{
        const q=.325-.114*beat,b=.019-.37*beat;
        dir.set(-cos(q)*cos(b),sin(b),-sin(q)*cos(b));
        u.set(x+.029+.123*beat,y+.017+.088*beat,brass+ball*.955+.079*beat);
        u.addScaledVector(dir,-stick);
        r.setFromUnitVectors(forward,dir);
      }
    }else{
      const w=sin(t*4.19);
      if(d<0){
        u.set(-.244,.242+.032*w,.452);
        hand.rotation.set(.124,-.346,-.198);
      }else{
        u.set(.36+.074*w,.674+.052*w,.239);
        hand.rotation.set(-.158,.064,-.341-.582*w);
      }
    }
    r.premultiply(body.quaternion);
    u.applyQuaternion(body.quaternion).add(body.position);
  };
}
