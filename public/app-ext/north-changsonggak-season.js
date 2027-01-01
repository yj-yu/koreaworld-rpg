// The trailing flower cutouts share the winter draw range but
// retain their original colours in the growing season.
export function tint(mesh,first,count,bare){
  const g=mesh.geometry,col=g.attributes.color;
  const source=col.array.slice(3*first,3*(first+count));
  let last=null;
  return (key,snow)=>{
    const bareNow=key==='bare'||snow;
    g.setDrawRange(0,bareNow?bare:g.index.count);
    if(bareNow||key===last)return;
    last=key;
    const top=key==='autumn'?[.798,.383,.053]:key==='spring'?
      [.263,.486,.091]:[.113,.318,.081];
    for(let i=0;i<source.length;i++){
      col.array[first*3+i]=Math.round(top[i%3]*source[i]);
    }
    col.clearUpdateRanges();
    col.addUpdateRange(first*3,source.length);col.needsUpdate=true;
  };
}
