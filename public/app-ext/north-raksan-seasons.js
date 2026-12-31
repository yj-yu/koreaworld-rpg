// The last two cuts separate foliage and drying produce. Derive the
// darker side of each tree from its position, not the frame count.
export function colors(mesh,first,bare,cut){
  const g=mesh.geometry,col=g.attributes.color,p=g.attributes.position;
  const last=g.index.array[cut],src=col.array.slice(first*3,last*3);
  let prior;
  return (phase,winter,dry)=>{
    g.setDrawRange(0,winter?bare:dry&&phase==='autumn'?g.index.count:cut);
    if(winter||phase===prior)return;
    prior=phase;
    const green=phase==='spring'?[.33,.542,.089]:[.167,.336,.071];
    for(let j=first;j<last;j++){
      const x=p.getX(j)*mesh.scale.x,z=p.getZ(j)*mesh.scale.z;
      const tones=phase==='autumn'?(Math.sin(x*.226+z*.098)>.18?
        [.741,.438,.076]:[.318,.368,.067]):green;
      const tint=.713+.214*Math.cos(x+z);
      for(let i=0;i<3;i++)col.array[3*j+i]=Math.round(src[3*(j-first)+i]*tones[i]*tint);
    }
    col.clearUpdateRanges();
    col.addUpdateRange(first*3,src.length);
    col.needsUpdate=true;
  };
}
