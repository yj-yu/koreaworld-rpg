// Single things of the map in streets, parks and beside trails outside Seoul: benches, guideposts, boards, artworks, bins, racks, charging bays, post boxes, machines.
// A site module, see public/nature/index.js. The lamps are one of their own, lamps.js, because they are seen from farther.
//   Which and where: public/data/grounds/points_*.bin, scripts/bake-grounds-points.mjs. What is MEASURED and what ESTIMATED: format.js and the head of each file.
//   seats.js    guides.js    boards.js    art.js, statues.js    machines.js    cycles.js    charging.js    real.js for the layers that guess
import { framed } from '../stand.js';
import * as art from './art.js';
import * as boards from './boards.js';
import { charger, registerChargers } from './charging.js';
import { rack } from './cycles.js';
import { guide, marker } from './guides.js';
import { bin, paystation, postbox, vending } from './machines.js';
import { store as real } from './real.js';
import { bench, block, long, round } from './seats.js';
import { bust, figure } from './statues.js';

export const id = 'points';
export const R = 130;
export const FINE = 20;

export const load = async () => real;
export const away = store => {
  store.clear();
  return [];
};

const BUILD = {
  bench, stool: bench, block, round, strip: long, guide, marker, board: boards.board, map: boards.map, heritage: boards.heritage, nature: boards.nature, trail: boards.trail,
  steel: art.steel, pillar: art.pillar, stone: art.stone, relief: art.relief, frames: art.frames, figure, bust, bin, rack, charger, postbox, vending, paystation,
};

/** A site is built anew when its version changes: the board at a trail head, with the season of forest fires */
export function sites(store, x, z, r, env) {
  const all = store.near(x, z, r).filter(s => s.kind !== 'lamp');
  for (const s of all) if (s.kind === 'trail') s.version = (s.watch = boards.watchOn(env.day)) ? 1 : 0;
  return all;
}

export function* build(site, env, out) {
  site.absent = site.kind !== 'strip' && !env.free(site.x, site.z, .2); // something stands there that only the running game knows
  if (site.absent) return;
  yield* BUILD[site.kind](site, framed(site, env), out);
  if (site.kind === 'charger') registerChargers(site, env, out);
}
