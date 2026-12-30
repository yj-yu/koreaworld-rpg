// One draw for both cattle and the returning farm worker. Fade only
// the one the camera approaches. Ranges follow the three rigid groups.
const {sin,cos,PI,hypot,min,max,round}=Math;
export function visibility(mesh,animals){
  const g=mesh.geometry,col=g.attributes.color,ids=g.attributes.skinIndex;
  const bones=mesh.skeleton.bones;
  const start=[0];
  for(const name of ['1/back','chest']){
    const joint=bones.findIndex(b=>b.name===name);
    let i=start.at(-1);
    while(i<ids.count&&ids.getX(i)!==joint)i++;
    start.push(i);
  }
  start.push(col.count);
  const tail=g.index.array.indexOf(start[2]),old=[65535,65535,65535];
  function apply(i,a){
    const value=round(65535*max(0,min(1,a)));
    if(value===old[i])return;
    old[i]=value;
    for(let j=4*start[i]+3;j<4*start[i+1];j+=4)col.array[j]=value;
    // Off-camera WebGL skips the upload. Bound the pending list
    // without losing work for any of the three groups on return.
    if(col.updateRanges.length>5){
      col.clearUpdateRanges();col.addUpdateRange(0,col.array.length);
    }else col.addUpdateRange(4*start[i],4*(start[i+1]-start[i]));
    col.needsUpdate=true;
  }
  return (u,v,far,path)=>{
    for(const {pos:[a,b,t,w],i}of animals){
      const co=cos(t*PI/180),si=sin(t*PI/180);
      const l=((u-a)*co+(v-b)*si)/w;
      const cross=((v-b)*co-(u-a)*si)/w;
      const e=hypot(cross,l-max(-1.528,min(l,.974)));
      apply(i,min(far,(e-.421)/.549));
    }
    const show=path&&hypot(u-path.point[0],v-path.point[1]);
    if(show)apply(2,min(far,(show-.456)/.604));
    g.setDrawRange(0,show>.456?g.index.count:tail);
    mesh.visible=true;
  };
}
