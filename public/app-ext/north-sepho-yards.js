import standard from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {match} from './north-sepho-plans.js';
import {barn} from './north-sepho-barn.js';
import {house} from './north-sepho-house.js';

export default Object.assign(draw,standard);

function draw(...args){
  const q=match(args[0]);
  if(!q)return standard(...args);
  const m=mason(q,args),bottom=Math.min(-.67,args[4]-q.y-.161);
  if(q.house)house(m,q,bottom);
  else barn(m,q,bottom);
  return true;
}
