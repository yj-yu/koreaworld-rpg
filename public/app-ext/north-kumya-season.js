// Each stalk keeps its own summer height. Shorten only on changes
// of season. Bare weather exposes the ridges without rebuilding.
export function* crops(mesh,land,start,winter){
  const g=mesh.geometry,{color,position}=g.attributes;
  const greens=color.array.slice(start*3);
  const n=position.count-start;
  const summer=new Int16Array(n),spring=new Int16Array(n);
  const {x,y,z}=mesh.scale;
  for(let j=0;j<n;j++){
    const i=start+j,h=position.getY(i)*y,dirt=land(position.getX(i)*x,position.getZ(i)*z);
    summer[j]=position.array[i*3+1];
    spring[j]=Math.round((dirt+(h-dirt)*.231)*32767/y);
    if(j%2048===2047)yield;
  }
  let old;
  return key=>{
    const bare=key==='bare';
    g.setDrawRange(0,bare?winter:g.index.count);
    if(bare||key===old)return;
    const tint=key==='spring'?[.174,.338,.049]:key==='autumn'?
      [.535,.398,.118]:[.102,.235,.051];
    const heights=key==='spring'?spring:summer;
    for(let j=0;j<n;j++){
      const i=start+j;
      position.array[i*3+1]=heights[j];
      for(let q=0;q<3;q++){
        color.array[3*i+q]=Math.round(greens[3*j+q]*tint[q]);
      }
    }
    if((key==='spring')!==(old==='spring')){
      position.clearUpdateRanges();position.addUpdateRange(3*start,n*3);
      position.needsUpdate=true;
    }
    color.clearUpdateRanges();color.addUpdateRange(3*start,n*3);
    color.needsUpdate=true;old=key;
  };
}
