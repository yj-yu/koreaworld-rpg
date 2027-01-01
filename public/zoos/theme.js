// Zoos outside Seoul: Jeonju, Uchi in Gwangju, Dalseong Park in Daegu, Jinyangho in Jinju and the Tiger Forest of Bonghwa. A theme of public/countryside: the
// pens on their mapped outlines, with houses, pools and frames for the animals, nets over the aviaries and a board at each fence. No draw call of its own.
//   Which, where and what is estimated: data/regional-zoos/README.md. Baked by scripts/bake-regional-zoos.mjs.
//   format.js the data     sections.js cuts pens into sites     styles.js, fences.js, aviary.js enclosures     shelters.js, furniture.js inside them
//   boards.js names        hours.js opening hours               herds.js the animals, drawn by public/countryside/animals
//   yards.js      keeps the park paths that the game lays by itself out of the pens
import { createAreas } from '../countryside/compact.js';
import { buildNet } from './aviary.js';
import { buildBoard } from './boards.js';
import { buildFence } from './fences.js';
import { decodeZoo } from './format.js';
import { buildThing } from './furniture.js';
import { isClosed } from './hours.js';
import { sitesOf } from './sections.js';
import { buildShelter } from './shelters.js';

export const id = 'zoos';
export const R = 170;
export const FINE = 26;
/** A board of another day is taken away */
export const follows = 'day:';

export const load = async env => createAreas((await env.json('country/zoos.json')).zoos.flatMap(z => sitesOf(decodeZoo(z))));

export const sites = (areas, x, z, r, env) => areas.near(x, z, r).map(s => {
  if (s.kind !== 'board' || s.zoo.closed === null) return s;
  const k = `${follows}${s.k},${isClosed(s.zoo, env.dayMs) ? 'closed' : 'open'}`;
  if (s.now?.k !== k) s.now = { ...s, now: null, k, was: s.now?.k };
  return s.now;
});

const BUILD = { fence: buildFence, net: buildNet, board: buildBoard };

export const build = (site, env, out) => (BUILD[site.kind] || (site.t === 'shelter' ? buildShelter : buildThing))(site, env, out);
