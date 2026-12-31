import {soil,flowers} from './north-chilbo-beds.js';
import {racks} from './north-chilbo-crop.js';
import {workshop} from './north-display-kit.js';
import {plain} from './north-chilbo-paint.js';
import {home,house} from './north-chilbo-houses.js';
import {border} from './north-chilbo-wall.js';
import {bonnet} from './north-chilbo-porch.js';
import {stair,welcome} from './north-chilbo-steps.js';

export function* build(T,lots,read,steps,block){
  const k=workshop(T,256,plain);
  const row=lots.map(lot=>home(lot,read));
  for(const q of row){
    yield* house(k,q,block);
    if(q.n%3!==2)bonnet(k,q);
    steps.push(stair(k,q,read,block));yield;
    yield* border(k,q,read,block);
    yield* soil(k,read,q,false);
  }
  steps.push(yield* welcome(k,read,block));
  const first=k.count;
  for(const q of row)yield* soil(k,read,q,true);
  const harvest=k.count;
  for(const q of row)flowers(k,q,read);
  const dry=k.count;
  for(const q of row)yield* racks(k,q);
  return {g:k.finish(),first,harvest,dry};
}
