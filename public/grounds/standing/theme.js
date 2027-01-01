// Small things of the map that stand in the open outside Seoul. A site module, see public/nature/index.js.
//   Which and where: public/data/grounds/standing_*.bin, scripts/bake-grounds-standing.mjs. What is MEASURED and what ESTIMATED: format.js.
//   gates.js gates    posts.js arms, height frames, bollards    huts.js toilets    waste.js sorted waste    views.js viewpoints    fountains.js    taps.js    real.js for the layers that guess
import { framed } from '../stand.js';
import { moves, versionOf } from '../motion/claims.js';
import { NOTE } from './format.js';
import { basin, pavement, stateOf } from './fountains.js';
import { bar, chain, leaves, slide } from './gates.js';
import { cabin, toilet } from './huts.js';
import { arm, bollards, limit } from './posts.js';
import { store as real } from './real.js';
import { hydrant, spring, tap } from './taps.js';
import { build as view } from './views.js';
import { bins, rack, station } from './waste.js';

export const id = 'standing';
export const R = 170;
export const FINE = 24;
const COMING = 11; // metres at which the arm of a car park goes up

export const load = async () => real;
export const away = store => {
  store.clear();
  return [];
};

const BUILD = { leaves, slide, wicket: leaves, chain, bar, arm, limit, bollards, toilet, cabin, bins, rack, station, basin, pavement, tap, spring, hydrant };
const VIEWS = new Set(['deck', 'board', 'pavilion', 'rail']);
// these gave way to others in the bake and give way to what only the running game knows. What belongs to a road stays where it is
const YIELDS = new Set(['toilet', 'cabin', 'bins', 'rack', 'station', 'tap', 'spring', 'hydrant', 'deck', 'board', 'pavilion', 'rail']);

/** A site is built anew when its version changes */
export function sites(store, x, z, r, env) {
  const all = store.near(x, z, r);
  let state = -1;
  for (const s of all) {
    if (s.kind === 'arm') {
      s.up = !!(s.notes & NOTE.open) || Math.hypot(s.x - x, s.z - z) < COMING;
      s.version = moves(s) ? versionOf(s) : s.up ? 1 : 0;
    } else if (s.kind === 'basin' || s.kind === 'pavement') {
      if (state < 0) state = stateOf(env.day, env.hour);
      s.state = state;
      s.version = versionOf(s, state);
    }
  }
  return all;
}

export function* build(site, env, out) {
  site.absent = YIELDS.has(site.kind) && !env.free(site.x, site.z, .3);
  if (site.absent) return;
  if (VIEWS.has(site.kind)) yield* view(site, env, out);
  else yield* BUILD[site.kind](site, framed(site, env), out);
}
