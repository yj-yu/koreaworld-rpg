const {sin,cos,max,min}=Math;

// The cup rests on the sales counter between wipes. Move the rag
// along its rim, using the same pivot for the rim and both hands.
export function serving({cup,cloth,...j}){
  return (t,lift)=>{
    const a=t*5.6,wipe=.052*lift;
    cup.position.set(.07-.108*lift,1.061+.121*lift,.543-.115*lift);
    const right=j['hand1'],left=j['hand-1'];
    right.position.copy(cup.position);
    right.position.x+=.079;
    right.position.z-=.019;
    right.rotation.set(.287,.154,-.211);
    cloth.position.copy(cup.position);
    cloth.position.x+=wipe*cos(a)-.018;
    cloth.position.z+=wipe*sin(a)*.593;
    cloth.position.y+=.099;
    cloth.rotation.y=a*.791;
    left.position.copy(cloth.position);
    left.position.x-=.042;
    left.position.y+=.039;
    left.position.z-=.034;
    left.rotation.set(.37,.23,-.44);
  };
}

export function sweeping(T,j,level){
  const up=new T.Vector3(0,1,0),pole=new T.Vector3(),edge=new T.Vector3();
  const broom=j.broom,tip=broom.position;
  // Re-evaluate contact under the wide end as the broom changes
  // direction across the sloped pavement. Lift on the return stroke.
  function aim(turn){
    pole.set(.068+.074*turn,1.011,.333).sub(tip).normalize();
    broom.quaternion.setFromUnitVectors(up,pole);
  }
  return (t,turn)=>{
    const phase=t*2.89,x=-.487*cos(phase),z=.789-.162*x*x;
    const raised=.127*max(0,-sin(phase));
    tip.set(x,level(x,z),z);
    for(let step=0;step<3;step++){
      aim(turn);
      let gap=Infinity;
      for(let i=-8;i<=8;i++){
        const r=.125*i;
        edge.set(.221*r,.017*r*r,0).applyQuaternion(broom.quaternion).add(tip);
        gap=min(gap,edge.y-level(edge.x,edge.z));
      }
      tip.y+=raised+.011-gap;
    }
    aim(turn);
    for(const d of [-1,1]){
      const hand=j['hand'+d];
      hand.position.copy(tip).addScaledVector(pole,d>0?.935:1.263);
      hand.position.x+=d*.024;
      hand.quaternion.copy(broom.quaternion);
    }
  };
}
