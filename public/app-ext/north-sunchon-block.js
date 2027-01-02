// Keep the normal house and contact if a footprint is resurveyed.
import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {rows} from './north-sunchon-rows.js';
import {build} from './north-sunchon-house.js';

export default Object.assign(draw,homes);
function draw(...args){
  const {pts:p,k,hEst,flags}=args[0];
  if(!hEst||p.length!==8)return homes(...args);
  for(const [i,row] of rows.entries()){
    const [a,b,kind,f,u,v,angle,w,d,y]=row;
    if(k!==kind||flags!==f||Math.abs(p[0]-a)>.024||Math.abs(p[1]-b)>.024)continue;
    const x=u-89557,z=v-207908,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    for(let j=0;j<8;j+=2){
      const l=p[j]-x,t=p[j+1]-z;
      if(Math.abs(Math.abs(l*c+t*s)-w*.5)>.124||
        Math.abs(Math.abs(t*c-l*s)-d*.5)>.124)return homes(...args);
    }
    build(mason({x,y,z,angle},args),row,i);
    return true;
  }
  return homes(...args);
}
