import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {flats} from './north-sabong-flats.js';
import {row} from './north-sabong-row.js';

export default Object.assign(building,homes);
function building(...args){
  const {hEst,h,k,flags,pts:p}=args[0];
  if(hEst&&k===0&&flags===12&&h===10.5&&p.length===8&&
    Math.abs(p[0]-243628.5)<.04&&Math.abs(p[1]+465209.188)<.04){
    row(mason({x:243611.75,y:5,z:-465185.3125,angle:-66.020068},args));
    return true;
  }
  if(hEst&&k===1&&flags===16&&h===21.5&&p.length===16&&
    Math.abs(p[0]-243684.797)<.04&&Math.abs(p[1]+465166)<.04){
    flats(mason({x:243672.465,y:5.394,z:-465157.769,angle:112.308757},args));
    return true;
  }
  return homes(...args);
}
