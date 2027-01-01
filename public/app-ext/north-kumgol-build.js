import {poles} from './north-kumgol-poles.js';
import {workshop} from './north-display-kit.js';
import {plain} from './north-kumgol-paint.js';
import {gardens,branches} from './north-kumgol-gardens.js';
import {stand,canvas} from './north-kumgol-stand.js';
import {hood} from './north-kumgol-entry.js';
import {grocer,canopy} from './north-kumgol-shop.js';
import {court} from './north-kumgol-court.js';
import {approach} from './north-kumgol-walk.js';
import {stairs} from './north-kumgol-stairs.js';
import {lots,rise} from './north-kumgol-blocks.js';
import {masonry} from './north-kumgol-stone.js';
import {bays} from './north-kumgol-bays.js';
import {ends} from './north-kumgol-end.js';
import {roof} from './north-kumgol-roof.js';

export function* build(T,read,steps,block){
  const k=workshop(T,256,plain);
  const row=lots.map((lot,i)=>rise(lot,i,read));
  for(const q of row){
    block(q.x,q.y+q.base,q.z,12.438,q.w,q.h+1-q.base);
    masonry(k,q);
    steps.push(stairs(k,q,read,block),approach(k,q,read));yield;
    yield* bays(k,q);
    ends(k,q);
    roof(k,q,false);
    hood(k,q,false);
    yield;
  }
  const square=yield* court(k,row[6],read);
  steps.push(square);
  steps.push(yield* grocer(k,row[6],read,block));
  yield* stand(k,read,block);
  const trees=yield* gardens(k,read,block);
  yield* poles(k,read,block);
  const first=k.count;
  for(const q of row){roof(k,q,true);hood(k,q,true);}
  canopy(k,row[6],true);canvas(k,read,true);
  yield* branches(k,trees,true);
  const g=k.finish();
  return {g,first,square};
}
