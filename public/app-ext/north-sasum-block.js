import {row} from './north-sasum-row.js';
// An unlabelled footprint on the wooded peninsula by Lake Kumsong.
// The function and placement of this branch school are estimates.
import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {hall} from './north-sasum-hall.js';

const pts=[-53281.2,-244819.2,-53276.2,-244803.7,-53268.3,-244806.09,-53273.3,-244821.5];
const court=[-53345.4,-244821.09,-53340.3,-244803.2,-53306.7,-244812.2,-53311.8,-244830.2,
  -53319.1,-244828.2,-53316.4,-244818.7,-53335.1,-244813.7,-53337.8,-244823.09];
export default Object.assign(build,homes);
function build(...args){
  const {k,h,hEst,flags,pts:p}=args[0];
  if(k===2&&h===4&&hEst&&flags===140&&p.length===8&&pts.every((v,j)=>Math.abs(v-p[j])<.033)){
    hall(mason({x:-53274.75,z:-244812.625,y:250,angle:72.12},args));
    return true;
  }
  if(k===0&&h===10.5&&hEst&&flags===12&&p.length===16&&court.every((v,j)=>Math.abs(v-p[j])<.033)){
    row(mason({x:-53326.05,z:-244816.6725,y:251.19,angle:74.66},args));
    return true;
  }
  return homes(...args);
}
