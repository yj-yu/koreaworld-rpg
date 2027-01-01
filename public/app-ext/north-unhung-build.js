import {rise} from './north-unhung-rise.js';
import {beds,strips} from './north-unhung-beds.js';
import {mulch,crown} from './north-unhung-seedlings.js';
import {tunnels} from './north-unhung-cover.js';
import {shed} from './north-unhung-shed.js';
import {paving} from './north-unhung-paving.js';
import {workshop} from './north-display-kit.js';
import {porch} from './north-unhung-porch.js';
import {white} from './north-unhung-paper.js';

export function* build(T,block,circle,steps,read){
  const k=workshop(T,256,white);
  steps.push(yield* porch(k,block,circle));
  steps.push(yield* paving(k));
  yield* shed(k,157,47.427,54.814,25.445,6.08,0,block);
  for(const z of [26.183,45.4])yield* shed(k,228.737,z,18.545,37.32,6.61,1,block);
  steps.push(yield* rise(k,read));
  for(const x of [-5.813,5.813])block(x,-.112,-130,.224,54,7.288);
  yield* tunnels(k,block);
  const plots=yield* beds(k,block);
  const trees=yield* mulch(k,block);
  const summer=k.count;
  yield* strips(k,plots);
  yield* crown(k,trees,plots);
  return {g:k.finish(),summer};
}
