import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {rows} from './north-kumya-rows.js';
import {home} from './north-kumya-home.js';

export default Object.assign(build,homes);
function build(...args){
  const {k,pts:p,hEst,flags}=args[0];
  if(!hEst||p.length!==8)return homes(...args);
  for(const [i,row] of rows.entries()){
    const [kind,f,a,b,x,z,angle,w,d,n,base]=row;
    if(k!==kind||flags!==f||Math.abs(a-p[0])>.033||Math.abs(b-p[1])>.033)continue;
    const r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    for(let j=0;j<8;j+=2){
      const u=p[j]-x,v=p[j+1]-z;
      if(Math.abs(Math.abs(u*c+v*s)-w/2)>.225||
        Math.abs(Math.abs(v*c-u*s)-d/2)>.225)return homes(...args);
    }
    const m=mason({x,y:0,z,angle},args);
    const span=w/base.length;
    for(const [j,h] of base.entries()){
      home(m,(j+.5)*span-w/2,h,span,d,n,i*5+j,base.length===1);
    }
    return true;
  }
  return homes(...args);
}
