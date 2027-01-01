// Breakwaters, piers and quays outside Seoul from near by: armour units and stones on the slopes, bollards, tyres, ladders and kerbs on the quays, railings, gangways and
// boats at the pontoons, and all that one walks on or runs into. Their mass and the lights are the other module, skyline.js.
//   A run is cut into pieces of 10 to 18 m (pieces.js), so that the nearest are drawn first.
//   armour.js    works.js what is fixed to quays    deck.js railings    float.js gangways, boats    walk.js ways and solids    real.js for the layers that guess
import { versionOf } from '../motion/claims.js';
import { armour, warning } from './armour.js';
import { fittings } from './deck.js';
import { boat, gangway } from './float.js';
import { NOTE, SLOPED } from './format.js';
import { piecesOf } from './pieces.js';
import { store } from './real.js';
import { walk } from './walk.js';
import { parapetPlace, works } from './works.js';

export const id = 'shore';
export const R = 170;
export const FINE = 42;
const BOARDS = 5; // a board on every fifth piece with armour units

const THING = { boat, gangway };

export const load = () => store;
export const away = () => {
  store.clear();
  return [];
};

export function sites(_, x, z, r) {
  const out = [];
  for (const s of store.near(x, z, r)) {
    if (THING[s.kind]) {
      if (s.kind === 'boat') s.version = versionOf(s);
      out.push(s);
    } else if (s.stations) for (const p of piecesOf(s)) if (Math.hypot(p.x - x, p.z - z) < r + p.r) out.push(p);
  }
  return out;
}

export function* build(site, env, out) {
  if (THING[site.kind]) return yield* THING[site.kind](site, out);
  walk(site, out);
  yield;
  if (site.faces.some(f => SLOPED.has(f)) || site.kind === 'detached') yield* armour(site, env, out);
  if (site.faces.includes('wall')) yield* works(site, out);
  if (site.kind === 'deck' || site.kind === 'trestle') yield* fittings(site, out);
  if (site.faces.includes('units') && site.notes & (NOTE.left | NOTE.right) && site.n % BOARDS === 0) {
    const { p, n } = parapetPlace(site);
    warning(site, out, p, n);
  }
}
