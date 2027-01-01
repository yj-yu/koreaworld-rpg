// Use only the six outlines bordering the farm lane at Munak. As
// elsewhere in Manpo, the wall finish, storeys and doors are inferred.
import {ranges} from './north-munak-rows.js';
import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {house} from './north-munak-render.js';

// First point in the 500 m page, original flags and part indices.
// The L on the northwest side has two roof pitches and two contacts.
const ends=[
  [-58749.7,-404364.09,76,14,0,1], // w802736252
  [-58710.7,-404314.09,92,8,2],    // w802736247
  [-58729.5,-404371.69,156,8,3],   // w802736253
  [-58711.4,-404380,140,8,4],     // w802736248
  [-58700.3,-404398.41,156,8,5],  // w802736254
  [-58704.5,-404361.59,140,8,6]    // w802736251
];
export default Object.assign(building,homes);
function building(...args){
  const {hEst,k,pts:p,flags}=args[0];
  if(hEst&&(k===0||k===2))for(const end of ends){
    if(p.length!==end[3]||flags!==end[2]||
       Math.abs(p[0]-end[0])>.044||Math.abs(p[1]-end[1])>.044)continue;
    for(let j=4;j<end.length;j++){
      const i=end[j],r=ranges[i];
      const m=mason({x:-58712+r[0],y:r[1],z:-404337+r[2],angle:r[3]},args);
      house(m,r,i);
    }
    return true;
  }
  return homes(...args);
}
