// Fourteen surveyed footprints and five neighbouring infill houses.
// A resurvey falls back to the common house renderer.
import {rows} from './north-raksan-rows.js';
import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {house} from './north-raksan-house.js';

const ends=[
  [283148.09,-505664.5,156], // w508942204
  [283122.81,-505658.19,156], // w508942205
  [283104.81,-505652.81,156], // w508942214
  [283145,-505700.59,148], // w508942220
  [283119.91,-505674.41,156], // w508942232
  [283190.81,-505712.19,156], // w508942207
  [283209.5,-505715,84], // w508942193
  [283245,-505720.59,156], // w508942194
  [283250.19,-505731.41,156], // w508942200
  [283241,-505705.19,148], // w508942243
  [283269.19,-505760.91,156], // w508942196
  [283251.31,-505792.41,156], // w508942199
  [283320.91,-505782.59,156], // w508942212
  [283322.5,-505793.59,140], // w508942222
  [283173.69,-505705.09,156],
  [283142.69,-505690.09,156],
  [283210.81,-505738.91,156],
  [283291.59,-505725.59,84],
  [283281.09,-505722.91,84],
];
export default Object.assign(build,homes);
function build(...args){
  const {k,pts:p,hEst,flags}=args[0];
  if(hEst&&k===2&&p.length===8){
    for(const [i,[x,z,f]] of ends.entries()){
      if(f!==flags||Math.abs(x-p[0])>.034||Math.abs(z-p[1])>.034)continue;
      const row=rows[i],[u,y,v,angle,w,d]=row;
      const r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
      for(let j=0;j<8;j+=2){
        const a=p[j]-283210-u,b=p[j+1]+505700-v;
        if(Math.abs(Math.abs(a*c+b*s)-w*.5)>.239||
          Math.abs(Math.abs(b*c-a*s)-d*.5)>.239)return homes(...args);
      }
      house(mason({x:283210+u,y,z:-505700+v,angle},args),row,i);
      return true;
    }
  }
  return homes(...args);
}
