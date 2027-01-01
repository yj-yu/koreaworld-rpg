// Leaves and grasses form the last draw range of the same mesh.
export function season(mesh,first,bare){
  const g=mesh.geometry,{color,position}=g.attributes;
  const tones=color.array.slice(first*3);
  let previous=null;
  return (key,snow)=>{
    const winter=key==='bare'||snow;
    g.setDrawRange(0,winter?bare:g.index.count);
    if(winter||previous===key)return;
    previous=key;
    const fall=key==='autumn',spring=key==='spring';
    const tree=fall?[.57,.25,.042]:spring?[.245,.478,.084]:[.099,.295,.063];
    const grass=fall?[.44,.391,.069]:spring?tree:[.202,.393,.08];
    for(let i=first;i<color.count;i++){
      const crown=position.getY(i)*mesh.scale.y>2.38;
      const palette=crown?tree:grass;
      for(let q=0;q<3;q++)color.array[i*3+q]=Math.round(tones[(i-first)*3+q]*palette[q]);
    }
    color.clearUpdateRanges();
    color.addUpdateRange(first*3,tones.length);
    color.needsUpdate=true;
  };
}
