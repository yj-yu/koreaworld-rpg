// Where people work in the woods above a village: shiitake logs, native bees, maple sap, chestnut groves. Pure rules.
// ESTIMATED: distances to the village, slopes, and which place of a county has what (shares in regions.js).
import { hash } from '../../nature/kit.js';
import { createGrid } from '../grid.js';
import { FOREST, forestRound, nextVillage, open, south, trySpots } from './ground.js';
import { chestnutShare, hiveShare, logShare, sapShare } from './regions.js';

const CELL = 210;

/**
 * One kind of work. seed: of its draws. share(name of the county), reach: metres from a village, suits(env, x, z, slope) -> { yaw, r } or null.
 */
const work = (seed, share, reach, suits) => createGrid({
  cell: CELL,
  pick(i, j, env) {
    const county = env.county((i + .5) * CELL, (j + .5) * CELL);
    if (!county || hash(i, j, seed) >= share(county.name)) return null;
    return trySpots(i, j, CELL, seed + 1, 3, env, (x, z, slope) => {
      const place = suits(env, x, z, slope);
      return place && nextVillage(env, x, z, reach) ? place : null;
    });
  },
});

/** Logs lean in the shade of the forest, where a cart still gets to */
export const logs = work(861, logShare, 700, (env, x, z, { rise, yaw }) => (
  env.cover(x, z) === FOREST && rise < .26 && forestRound(env, x, z, 40) >= 5 ? { yaw, r: 6 } : null));

/** Hives stand dry and warm at the foot of a slope, their entrances to the south or east */
export const hives = work(871, hiveShare, 900, (env, x, z, { rise, yaw }) => (
  rise > .08 && rise < .45 && Math.cos(yaw - .6) > .2 && env.cover(x, z) !== 3 && forestRound(env, x, z, 45) >= 2 ? { yaw, r: 7 } : null));

/** Painted maples grow in cool valleys: well above the plain, on steep ground, not on the sunny side */
export const sap = work(881, sapShare, 1800, (env, x, z, { rise, yaw }) => (
  env.cover(x, z) === FOREST && env.H(x, z) > 180 && rise > .15 && rise < .6 && south(yaw) < .75 ? { yaw, r: 11 } : null));

export const chestnuts = work(891, chestnutShare, 900, (env, x, z, { rise, yaw }) => {
  const cover = env.cover(x, z);
  return (cover === FOREST || open(cover)) && rise > .08 && rise < .42 && forestRound(env, x, z, 50) >= 2 ? { yaw, r: 13 } : null;
});
