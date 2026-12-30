// A few shoe vertices share the shin's rotation. During a deep squat that
// pulls the sole several centimetres off the planted foot. Keep the blend
// at the ankle, letting the foot take over below it. Both rigs supply the
// same bind-space heights but use different joint numbers and weight units.
export function soleWeights(names,bones) {
  const pairs=new Map();
  for (const side of ['L','R']) {
    const name='Foot.'+side,foot=names.indexOf(name),shin=names.indexOf('LowerLeg.'+side);
    const height=bones.find(b=>b.name===name)?.bindP[1];
    if (foot<0 || shin<0 || !(height>0)) continue;
    pairs.set(foot*256+shin,{height,first:true});
    pairs.set(shin*256+foot,{height,first:false});
  }
  return (pair,y,weight,total=1)=>{
    const leg=pairs.get(pair);
    if (!leg || y>=leg.height) return weight;
    const t=Math.min(1,4*(1-y/leg.height));
    return weight+((leg.first?total:0)-weight)*t*t*(3-2*t);
  };
}
