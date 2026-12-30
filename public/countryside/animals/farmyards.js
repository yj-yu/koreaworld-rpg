// Cattle in the sheds of the mapped farmyards (public/grounds/farms/sheds.js): the same herds as at the guessed sheds of the fields, whose rails are at the same share of the width.
// ESTIMATED: which farms keep cattle, scripts/lib/grounds/farms/region.mjs.
import { store } from '../../grounds/farms/real.js';
import { shedHerd } from './sheds.js';

const BREEDS = [null, 'hanwoo', 'dairy'];
const herds = new WeakMap(); // shed -> its herd

/** The herds of the farmyards near a place */
export function farmHerds(x, z, r, env) {
  return store.near(x, z, r).filter(s => s.kind === 'cowshed' && s.herd).map(s => {
    if (!herds.has(s)) herds.set(s, shedHerd({ x: s.x, z: s.z, yaw: s.yaw, l: s.long, w: s.wide }, env, BREEDS[s.herd]));
    return herds.get(s);
  });
}
