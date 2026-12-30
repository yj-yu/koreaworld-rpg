// Arms point straight up during a set. A direct rotation from the
// downward rest pose would spin a sleeve by half a turn near the
// top. Rotate out to the side first, then lift or lower the sleeve.
export function sleeves(T){
  const down=new T.Vector3(0,-1,0),axis=down.clone(),bend=down.clone();
  const rest=d=>{
    const v=new T.Vector3(d,0,0);
    return [v,new T.Quaternion().setFromUnitVectors(down,v)];
  };
  const left=rest(-1),right=rest(1);
  const upper=.313,lower=.282;
  function sleeve(joint,to,[side,q]){
    axis.subVectors(to,joint.position).normalize();
    joint.quaternion.setFromUnitVectors(side,axis).multiply(q);
  }
  return (arm,cuff,wrist,d,hit)=>{
    axis.subVectors(wrist,arm.position);
    const span=axis.length();
    axis.multiplyScalar(1/span);
    const along=.5*(span+(upper*upper-lower*lower)/span);
    bend.set(.696*d,-.896+hit*.573,-.556-hit*.551);
    bend.addScaledVector(axis,-bend.dot(axis)).normalize();
    cuff.position.copy(arm.position).addScaledVector(axis,along)
      .addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-along*along)));
    sleeve(arm,cuff.position,d<0?left:right);
    sleeve(cuff,wrist,d<0?right:left);
  };
}
