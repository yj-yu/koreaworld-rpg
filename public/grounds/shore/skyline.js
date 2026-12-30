// Breakwaters, piers and quays outside Seoul as a whole, with the lights at their ends: what is seen of them from the next beach or the other side of a harbour. The
// first of two site modules of the group; theme.js has what is seen from near by, on the same runs.
//   Which and where: public/data/grounds/shore_*.bin, scripts/bake-grounds-shore.mjs. What is MEASURED and what ESTIMATED: format.js.
//   body.js slopes, walls, crown and parapet    deck.js piers on piles    float.js pontoons    lights.js the lights
import { body } from './body.js';
import { deck } from './deck.js';
import { pontoon } from './float.js';
import { light } from './lights.js';
import { store } from './real.js';
import { versionOf } from '../motion/claims.js';

export const id = 'shore-skyline';
export const R = 650;
export const FINE = 60;

// metres from which the slighter things are drawn: they are many, and nothing is seen of them from further off
const REACH = { deck: 320, float: 260, quay: 480, groyne: 420, trestle: 600 };
const BUILD = { deck, trestle: deck, float: pontoon, light };
const NEAR = new Set(['boat', 'gangway']);

export const load = () => store;
export const away = () => {
  store.clear();
  return [];
};
export const sites = (_, x, z, r) => store.near(x, z, r).filter(s => {
  if (NEAR.has(s.kind) || Math.hypot(s.x - x, s.z - z) - s.r > (REACH[s.kind] || Infinity)) return false;
  s.version = versionOf(s);
  return true;
});

export function* build(site, env, out) {
  if (BUILD[site.kind]) yield* BUILD[site.kind](site, out);
  else yield* body(site, env, out);
}
