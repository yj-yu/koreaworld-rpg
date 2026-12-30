// Orchards and meadows outside Seoul, a site module of public/countryside (see public/nature/index.js).
//   MEASURED: their outlines, for a few what grows there (OpenStreetMap through Overture, ODbL). ESTIMATED: the fruit of all others, from what the county is known for
//   (scripts/lib/grounds/orchards/kinds.mjs), every tree, all gear, which meadows are cut and which are grazed.
//   Which and where: public/data/grounds/orchards_*.bin, scripts/bake-grounds-orchards.mjs. The grass below is painted by scripts/paint-orchards-ground.mjs, and because that
//   ground is no farmland any more, public/nature/farmland.js, jeju-fields.js, the paddies and the dry fields put nothing of their own there.
//   fruits.js kinds, sizes and colours    calendar.js the year of the fruit    rows.js with body.js (from afar) and trees.js (near by)    gear.js    meadow.js, haymaking.js
import { framed } from '../stand.js';
import { boxes, fan, fence, shed, sprayer, windbreak } from './gear.js';
import { bales, stack, sward } from './meadow.js';
import { store as real } from './real.js';
import { FAR, MIDDLE, NEAR, rows } from './rows.js';

export const id = 'orchards';
export const R = 230;
export const FINE = 8;

const DAYS = 5;  // after so many days what grows is built anew
const STEPS = [12, 46]; // metres from the edge of a patch up to which it has trees, and crowns that stand out
const LEAVE = 1.3; // it keeps its shape a little beyond the distance it came at
const SEEN = { sward: 40, fence: 110, shed: 150, sprayer: 120, boxes: 110, stack: 170, bales: 200 }; // metres from which small things are built
const STILL = new Set(['shed', 'sprayer', 'fan', 'windbreak', 'fence']);

const BUILD = { rows, windbreak, shed, sprayer, boxes, fan, bales, stack, sward, fence };

export const load = () => real;
export const away = store => {
  store.clear();
  return [];
};

/** Which of the three shapes a patch has at this distance. was: the one it has now */
export function detailAt(d, was = FAR) {
  if (d < STEPS[0] * (was === NEAR ? LEAVE : 1)) return NEAR;
  return d < STEPS[1] * (was >= MIDDLE ? LEAVE : 1) ? MIDDLE : FAR;
}

export function sites(store, x, z, r, env) {
  const season = Math.floor(env.day / DAYS);
  return store.near(x, z, r).filter(s => {
    const d = Math.hypot(s.x - x, s.z - z) - s.r;
    if (d > (SEEN[s.kind] ?? Infinity)) return false;
    if (s.kind === 'rows') {
      s.detail = detailAt(d, s.detail);
      s.version = season * 3 + s.detail;
    } else if (!STILL.has(s.kind)) s.version = season;
    return true;
  });
}

export function* build(site, env, out) {
  yield* BUILD[site.kind](site, framed(site, env), env, out);
}
