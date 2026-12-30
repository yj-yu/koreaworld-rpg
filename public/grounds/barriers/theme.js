// Walls, fences, hedges and retaining walls outside Seoul where they are mapped. A site module of public/countryside; a line is cut into pieces of at most
// 36 m, each a site of its own.
// MEASURED: where they stand, from OpenStreetMap through Overture (ODbL), moved by at most a metre beside roads of the game. Most kinds and heights are ESTIMATED
//   from what stands beside them, see scripts/lib/grounds/barriers/kinds.mjs; so are the gates of yards that are mapped without one.
//   lay.js following the ground, solid parts    walls.js, fences.js, earth.js shapes    format.js the rows of public/data/grounds/barriers_*.bin
import { createStore } from '../store.js';
import { squareIndex } from '../square-index.js';
import { NOTE, decodeBarrier, validBarrier } from './format.js';
import { hedge, retaining, seasonOf } from './earth.js';
import { FENCES } from './fences.js';
import { solid } from './lay.js';
import { WALLS, pier } from './walls.js';

export const id = 'barriers';
export const R = 100;
export const FINE = 12;

const BUILD = { ...WALLS, ...FENCES, hedge, retaining };

// The 21 m reach includes wall width and end posts (checked for every baked piece).
export const indexTile = squareIndex(21, validBarrier);
export const load = async () => createStore('barriers', decodeBarrier, { indexTile });
export const away = store => {
  store.clear();
  return [];
};

export function sites(store, x, z, r, env) {
  const all = store.near(x, z, r);
  for (const s of all) if (s.name === 'hedge') s.version = seasonOf(env.day); // built anew when the leaves change
  return all;
}

export function* build(site, env, out) {
  yield* BUILD[site.name](site, env, out);
  if (site.notes & NOTE.start) pier(out.far, site.points[0], site, env);
  if (site.notes & NOTE.end) pier(out.far, site.points.at(-1), site, env);
  solid(site, env, out);
}
