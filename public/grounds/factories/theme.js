// The yards of factories outside Seoul, from the ground: gate, docks, lorries, goods, steel, containers, fences, lamps. A site module of public/countryside (see
// public/nature/index.js). What towers over them has a longer reach and a module of its own: skyline.js.
//   MEASURED (OpenStreetMap through Overture, ODbL): the outline of the industrial land, for some what is made there; halls, roads and rails are those of the game.
//   ESTIMATED: everything that stands in the yards. Which and where: public/data/grounds/factories_*.bin, scripts/bake-grounds-factories.mjs.
//   format.js kinds and sizes    rules.js hours    entrance.js    dock.js    lorry.js    boxes.js containers    goods.js pallets and steel    stores.js logs, heaps, cars
//   plant.js what serves the halls    tall.js cranes, silos, columns    draw.js puts one thing on its place
// The halls are drawn by src, their sheds, guessed chimneys and tanks by public/props/{industry,tanks}.js, the great complexes by public/industry, small workshops by
// public/countryside/workshops.
import { draw, versioned } from './draw.js';
import { TALL } from './format.js';
import { store } from './real.js';

export const id = 'factories';
export const R = 200;
export const FINE = 32;

export const load = () => store;
export const away = () => {
  store.clear();
  return [];
};
export const sites = (from, x, z, r, env) => versioned(from.near(x, z, r).filter(s => !TALL.has(s.kind)), x, z, env);
export const build = draw;
