import {visitors} from './north-tongchon-neighbours.js';
import {corner} from './north-tongchon-walk.js';

const {min,hypot,max,round}=Math;
// The shopper is first and the four sets of door figures follow.
// Fade just the person the camera approaches. A close look at the
// shop notice should not erase the rest of the group.
export function sight(mesh){
  const g=mesh.geometry,{color,skinIndex}=g.attributes;
  const bones=mesh.skeleton.bones;
  const start=[0],old=[65535],centres=[];
  for(const [i,[x,z]] of visitors.entries()){
    const bone=bones.findIndex(b=>b.name==='reader'+i);
    let j=start.at(-1);
    while(j<skinIndex.count&&skinIndex.getX(j)!==bone)j++;
    start.push(j);
    old.push(65535);centres.push(corner(x,z));
  }
  start.push(color.count);
  function apply(i,a){
    const value=round(65535*max(0,min(1,a)));
    if(old[i]===value)return;
    old[i]=value;
    const p=start[i]*4,end=start[i+1]*4;
    for(let j=p+3;j<end;j+=4)color.array[j]=value;
    if(color.updateRanges.length>6){
      color.clearUpdateRanges();color.addUpdateRange(0,color.array.length);
    }else color.addUpdateRange(p,end-p);
    color.needsUpdate=true;
  }
  return (u,v,x,z,far)=>{
    apply(0,min(far,(hypot(u-x,v-z)-.493)/.574));
    for(let j=0;j<centres.length;j++){
      const [a,b]=centres[j];
      apply(j+1,min(far,(hypot(u-a,v-b)-.384)/.489));
    }
    mesh.visible=far>0;
  };
}
