import shops from './north-fronts.js';
import {mason} from './north-rajin-masonry.js';
import {lots,wings} from './north-pegae-lots.js';
import {lodging} from './north-pegae-wings.js';
import {turret} from './north-pegae-turret.js';

export default Object.assign(build,shops);
function build(...args){
  const {pts:p,k,h,hEst,flags}=args[0];
  if(hEst)for(let i=0;i<lots.length;i++){
    const [type,height,tag,...pts]=lots[i];
    if(k!==type||h!==height||flags!==tag||p.length!==pts.length)continue;
    if(pts.some((x,j)=>Math.abs(x-p[j])>.034))continue;
    const r=5.33*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const local=(u,v,a)=>mason({
      x:117245.51+u*c-v*s,z:-470057.25+u*s+v*c,angle:5.33+a,y:1398
    },args);
    for(const [u,v,a,...data]of wings[i])lodging(local(u,v,a),null,...data);
    if(i===2){
      turret(local(75.371,-63.122,0));
      if(args[2]){
        const b=args[3].at(-1),p=[];
        for(let j=0;j<12;j++){
          const a=r-j*Math.PI/6,u=75.371,v=-63.122;
          p.push(117245.51+u*c-v*s+5.41*Math.cos(a),
            -470057.25+u*s+v*c+5.41*Math.sin(a));
        }
        b.pts=new Float32Array(p);
        b.x0-=1.11;b.x1+=1.11;b.z0-=1.11;b.z1+=1.11;
      }
    }
    return true;
  }
  return shops(...args);
}
