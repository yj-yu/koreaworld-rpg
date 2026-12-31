import {homes as flats,store} from './north-changsonggak-blue.js';
import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {hall} from './north-changsonggak-hall.js';

// Keep the central recesses and both side wings of the mapped lot.
// The position within Changsong and the use of this building are estimates.
const court=[-155534.7,-319972.41,-155530.2,-319949.81,-155517.91,-319952,
  -155518.3,-319954.09,-155496.09,-319958.19,-155495.7,-319956.09,
  -155482.91,-319958.41,-155487.41,-319981,-155501.09,-319978.5,
  -155500.59,-319976,-155521.2,-319972.31,-155521.7,-319974.81];
const shop=[-155552.7,-320015.91,-155549.59,-320001.81,-155529.5,-320005.91,-155532.59,-320020];
const flat=[-155523.09,-320021.09,-155520,-320005.41,-155480.7,-320012.59,-155483.8,-320028.31];
const site={x:-155508.75,z:-319965.375,y:211,angle:169.544};

export default Object.assign(build,homes);
function build(...args){
  const {k,h,hEst,flags,pts}=args[0];
  const matches=p=>p.length===pts.length&&p.every((v,j)=>Math.abs(pts[j]-v)<.036);
  if(k===0&&h===6&&hEst&&flags===28&&matches(court)){
    hall(mason(site,args));
    return true;
  }
  if(k===0&&hEst&&flags===24){
    if(h===14.5&&matches(flat)){flats(mason(site,args));return true;}
    if(h===6&&matches(shop)){store(mason(site,args));return true;}
  }
  return homes(...args);
}
