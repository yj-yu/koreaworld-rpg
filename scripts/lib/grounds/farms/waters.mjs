// Which of the mapped fish farms lie in the sea, in water that the game draws already, or on land. From the 40 m land cover of the game with its sea bit (ESA WorldCover 2021).
import { landAt } from '../../../bake-salt-pans.mjs';
import { spots } from '../pits/plot.mjs';

const WATER = new Set([3, 13]);

const shareOf = (ring, test) => {
  const all = spots(ring, { x: ring[0][0], z: ring[0][1] }, { step: 12, most: 200 });
  const list = all.length ? all : ring.map(([x, z]) => ({ x, z }));
  return list.filter(p => test(landAt(p.x, p.z))).length / list.length;
};

/** Cages, longlines and beds in the sea: public/nature/sea-farms.js has its own */
export const inSea = ring => shareOf(ring, c => c?.sea === true) > .5;
/** The game has its own water there, so the farm needs no pond */
export const isWater = ring => shareOf(ring, c => WATER.has(c?.cover)) > .4;
