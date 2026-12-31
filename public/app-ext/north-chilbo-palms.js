import {radius,scale,touch,pulse} from './north-chilbo-rally.js';

// Local +z is the face of the palm, -y runs to the fingertips.
// Put the centre of the palm one ball radius and half a hand away.
export function contact(T,i,kind,d){
  const z=new T.Vector3(),y=z.clone(),x=z.clone();
  if(kind===0){
    z.set(-d*.368,.926,-.088);
    y.set(0,.109,-1);
  }else if(kind===1){
    z.set(-d*.789,.571,.274);
    y.set(-d*.516,-.824,.094);
  }else{
    z.set(.097,.114,1);
    y.set(-.11,-1,.148);
  }
  z.normalize();x.crossVectors(y,z).normalize();y.crossVectors(z,x);
  const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
  const wrist=new T.Vector3().fromArray(touch[kind]);
  wrist.addScaledVector(z,-radius/scale[i]-.029).addScaledVector(y,.054);
  return {q,wrist};
}
export function grip(T,i,j,d,kind){
  const palm=j['hand'+d],target=contact(T,i,kind,d);
  const p=palm.position,q=palm.quaternion;
  const ready=new T.Quaternion().setFromEuler(new T.Euler(-1.22,-.248*d,.253*d));
  const wound=new T.Quaternion().setFromEuler(new T.Euler(-2.937,-.157,.843));
  const back=new T.Vector3(.38,1.643,-.208),guide=new T.Vector3(-.39,1.564,.434);
  return (chest,hit,t,swing)=>{
    p.set(.242*d,-.236,.376).applyQuaternion(chest.quaternion).add(chest.position);
    p.y+=.416+swing*d*.036;
    q.copy(ready);
    if(kind===2){
      const pull=pulse(t,-.526,-.219)*(1-pulse(t,-.186,.072));
      if(d>0){
        p.lerp(back,pull);q.slerp(wound,pull);
        const snap=t<0?pulse(t,-.219,0):1-pulse(t,.009,.391);
        p.lerp(target.wrist,snap);q.slerp(target.q,snap);
      }else{
        p.lerp(guide,pull);
        p.x-=hit*.137;p.z+=hit*.049;
      }
    }else{
      p.lerp(target.wrist,hit);q.slerp(target.q,hit);
    }
  };
}
