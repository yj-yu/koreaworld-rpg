import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {rows,position,matches} from './north-chonsam-rows.js';
import {house} from './north-chonsam-house.js';

export default Object.assign(draw,homes);
function draw(...args){
  const {pts,k,hEst,flags}=args[0];
  if(k===2&&hEst&&pts.length===12){
    for(const [i,row]of rows.entries()){
      const [x,z,f]=row;
      if(flags!==f||Math.abs(pts[0]-x)>.024||Math.abs(pts[1]-z)>.024)continue;
      if(matches(pts,row)){
        house(mason(position(row),args),row[6],i);
        return true;
      }
    }
  }
  return homes(...args);
}
