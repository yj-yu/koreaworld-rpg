// Allotments, gardens, flowerbeds, vineyards and plant nurseries outside Seoul, a site module of public/countryside.
//   MEASURED: the outlines and their kind, OpenStreetMap through Overture (ODbL). ESTIMATED: everything that grows or stands in them.
//   Which and where: public/data/grounds/plots_*.bin, scripts/bake-grounds-plots.mjs. Every patch of beds, pair of rows, bed or bench is a site of its own, so
//   that the nearest ones are drawn first.
//   beds.js allotments with programmes.js (what grows when) and plants.js    vines.js    nursery.js    flowers.js with blooms.js    garden.js    gear.js
import { frame } from '../../countryside/hill/frame.js';
import { beds } from './beds.js';
import { flowers, rose } from './flowers.js';
import { store } from './real.js';
import { bench, lawn, path, pergola, shrubs, tree } from './garden.js';
import { board, butt, compost, shed } from './gear.js';
import { nursery } from './nursery.js';
import { vines } from './vines.js';

export const id = 'plots';
export const R = 110;
export const FINE = 24;

const DAYS = 5; // after so many days what grows is built anew
const GROWS = new Set(['beds', 'vines', 'nursery', 'flowers', 'rose', 'shrubs', 'lawn']);
const BUILD = { beds, vines, nursery, flowers, lawn, rose, shrubs, path, bench, pergola, tree, shed, butt, board, compost };

export const load = () => store;
export const away = store => {
  store.clear();
  return [];
};

export function sites(store, x, z, r, env) {
  const all = store.near(x, z, r);
  const version = Math.floor(env.day / DAYS);
  for (const s of all) if (GROWS.has(s.kind)) s.version = version;
  return all;
}

export function* build(site, env, out) {
  yield* BUILD[site.kind](site, frame(site, env), env, out);
}
