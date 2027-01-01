// Building sites outside Seoul, seen from afar: tower cranes, pile drivers, and the buildings that go up. The second site module of the group beside theme.js, which
// has the rest: only R differs, so that cranes stand over the roofs of a town from a distance while a stack of bars is not built there.
//   crane.js    tower.js flats    frame.js columns and slabs, steel halls    wrap.js nets, sheets, climbing formwork    machines.js the pile driver
import { frame as local } from '../../countryside/hill/frame.js';
import { versionOf } from '../motion/claims.js';
import { crane } from './crane.js';
import { TALL } from './format.js';
import { frame, hall } from './frame.js';
import { rig } from './machines.js';
import { store } from './real.js';
import { tower } from './tower.js';

export const id = 'construction-skyline';
export const R = 480;
export const FINE = 45;

export const load = () => store;
export const away = () => {
  store.clear();
  return [];
};
export const tall = list => list.filter(s => {
  if (!TALL.has(s.kind)) return false;
  s.version = versionOf(s);
  return true;
});
export const sites = (_, x, z, r) => tall(store.near(x, z, r));

const BUILD = { crane, rig, tower, frame, hall };

export function* build(site, env, out) {
  yield* BUILD[site.kind](site, local(site, env), env, out);
}
