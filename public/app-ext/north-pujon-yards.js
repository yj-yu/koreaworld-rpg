import standard from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {match} from './north-pujon-plots.js';
import {shed} from './north-pujon-sheds.js';
import {home} from './north-pujon-house.js';

export default Object.assign(draw,standard);

function draw(...args){
  const q=match(args[0]);
  if(!q)return standard(...args);
  const m=mason(q,args),bottom=Math.min(-1.54,args[4]-q.y-.203);
  if(q.shed)shed(m,q,bottom);
  else home(m,q,bottom);
  return true;
}
