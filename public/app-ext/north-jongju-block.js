// OpenStreetMap way 220786862, between the river and the station.
// This sports hall used to receive the tall apartment preset.
import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {hall} from './north-jongju-hall.js';

const site={x:-156099.55,z:-235497.195,y:9.8,angle:102.707};
export default Object.assign(build,homes);

function build(...args){
  const {k,h,hEst,flags,pts:p}=args[0];
  if(k!==1||!hEst||h!==33||flags!==24||p.length!==8||
    Math.hypot(p[0]+156141.9,p[1]+235486.7)>.059)return homes(...args);
  const r=site.angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  for(let j=0;j<8;j+=2){
    const a=p[j]-site.x,b=p[j+1]-site.z;
    if(Math.abs(Math.abs(a*c+b*s)-19.55)>.113||
      Math.abs(Math.abs(b*c-a*s)-38.697)>.396)return homes(...args);
  }
  hall(mason(site,args));
  return true;
}
