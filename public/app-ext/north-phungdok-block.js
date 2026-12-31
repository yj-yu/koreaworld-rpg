import houses from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {homes,marks,plaster,pitch} from './north-phungdok-plans.js';

export default Object.assign(build,houses);
const site={x:-95061,y:45,z:-199591,angle:-40.6};
function build(...args){
  const {k,h,hEst,flags,pts:p}=args[0];
  if(k===2&&h===5&&hEst&&p.length===8){
    for(const stamp of marks){
      if(flags!==stamp[1]||p.some((coord,j)=>Math.abs(coord-stamp[j+2])>.033))continue;
      const i=stamp[0];
      const [x,z,t,y]=homes[i],m=mason(site,args);
      m.block(x,y-1.19,z,12.8,1.22,6.36,0x807c74);
      m.block(x,y+.03,z,12.8,3.07,6.36,plaster[t]);
      for(const j of [-1,1]){
        const l=x-6.4*j,r=x+6.4*j,v=z+j*3.18;
        m.face([[l,y+3.1,v],[r,y+3.1,v],[r,y+4.49,z],[l,y+4.49,z]],pitch[t]);
        m.face([[r,y+3.1,v],[r,y+3.1,z-j*3.18],[r,y+4.49,z]],plaster[t]);
      }
      m.hit(x,z,12.8,6.36,y+4.49);
      return true;
    }
  }
  return houses(...args);
}
