// The foliage is the last index range. The three trunks, branches
// and the relief over the balconies remain visible in the cold.
export function seasons(mesh,first,bare){
  const g=mesh.geometry,col=g.attributes.color;
  const pos=g.attributes.position,low=first*3;
  const value=col.array.slice(low);
  let prior;
  return (key,winter)=>{
    g.setDrawRange(0,winter?bare:g.index.count);
    if(winter||key===prior)return;
    prior=key;
    for(let j=first;j<col.count;j++){
      const i=3*j-low;
      const c=key==='spring'?[.267,.543,.087]:key==='autumn'?
        (pos.getY(j)>.617?[.819,.558,.087]:[.699,.371,.069]):
        (pos.getY(j)>.78?[.164,.356,.073]:[.097,.253,.076]);
      for(let n=0;n<3;n++)col.array[3*j+n]=Math.round(value[i+n]*c[n]);
    }
    col.clearUpdateRanges();
    col.addUpdateRange(low,value.length);
    col.needsUpdate=true;
  };
}
