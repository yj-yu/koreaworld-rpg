// The trees of the campuses and the bell towers of churches, which are seen from farther than the rest: a site module of its own, see theme.js. The trees join the crowns of the
// game (public/heritage-kr/trees/crowns.js): no draw call and no triangle of the shared mesh.
import { frame } from '../../countryside/hill/frame.js';
import { tower } from './faith.js';
import { row } from './green.js';
import { store } from './real.js';
import { framed } from '../stand.js';

export const id = 'campuses-skyline';
export const R = 360;
export const FINE = 30;

const BUILD = { row, tower };
export const HIGH = new Set(Object.keys(BUILD));

export const load = async () => store;
export const away = () => {
  store.clear();
  return [];
};
export const sites = (_, x, z, r) => store.near(x, z, r).filter(s => HIGH.has(s.kind));

export function* build(site, env, out) {
  if (site.kind === 'tower' && !env.free(site.x, site.z, .8)) return;
  yield* BUILD[site.kind](site, site.kind === 'row' ? frame(site, env) : framed(site, env), out, env);
}
