// The yards of factories, seen from far: gantry cranes, silos, columns, pipes on frames, dust filters, cooling towers, flues. The second site module beside theme.js:
// only R differs, so that a crane stands over the roofs while a stack of pallets is not built there.
import { draw, versioned } from './draw.js';
import { TALL } from './format.js';
import { store } from './real.js';

export const id = 'factories-skyline';
export const R = 420;
export const FINE = 45;

export const load = () => store;
export const away = () => {
  store.clear();
  return [];
};
export const sites = (from, x, z, r, env) => versioned(from.near(x, z, r).filter(s => TALL.has(s.kind)), x, z, env);
export const build = draw;
