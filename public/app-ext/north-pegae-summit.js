import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {parcels,lodges} from './north-pegae-parcels.js';
import {chalet} from './north-pegae-chalet.js';
import {lodge} from './north-pegae-lodge.js';

export default Object.assign(build,homes);
function build(...args){
  const {k,h,flags,hEst,pts}=args[0];
  if(hEst)for(const [i,[type,H,f,...p]]of parcels.entries()){
    if(type!==k||H!==h||f!==flags||p.length!==pts.length)continue;
    if(p.some((n,j)=>Math.abs(n-pts[j])>.034))continue;
    const [u,v,a,w,d,y,door,tone]=lodges[i];
    const r=5.33*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const m=mason({x:117245.51+c*u-s*v,y:y+1398,
      z:-470057.25+s*u+c*v,angle:5.33+a},args);
    if(i===0)chalet(m,null,w,d,tone);
    else lodge(m,null,w,d,tone,i,door);
    return true;
  }
  return homes(...args);
}
