// The lamps of the map that stand in parks, on squares, beside paths and lanes outside Seoul. A site module, see theme.js. Lamps along main roads are left out in the bake,
// because the game has a row of its own there.
import { framed } from '../stand.js';
import { NOTE } from './format.js';
import { dark, litBy, rowOf, shine } from './light.js';
import { lamp } from './posts.js';
import { store as real } from './real.js';

export const id = 'lamps';
export const R = 230;
export const FINE = 16;
const BESIDE = 12; // metres to a lamp of the game beside which one of a lane is not needed

export const load = async () => real;
export const away = store => {
  dark();
  store.clear();
  return [];
};

export function sites(store, x, z, r) {
  const all = store.near(x, z, r).filter(s => s.kind === 'lamp');
  shine(all, x, z);
  return all;
}

export function* build(site, env, out) {
  site.row = null;
  if (!env.free(site.x, site.z, .1) || (site.notes & NOTE.lane && litBy(site.x, site.z, BESIDE))) return;
  yield* lamp(site, framed(site, env), out);
  site.row = rowOf(site.x, env.H(site.x, site.z), site.z, site.high);
}
