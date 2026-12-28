// Masts, tanks, feed bins, water towers and lookout towers outside Seoul that stand on the map and that no other part of the game draws. A site module, see public/nature/index.js.
//   Which and where: public/data/grounds/masts_*.bin, scripts/bake-grounds-masts.mjs. What is MEASURED and what ESTIMATED: format.js. Paint and lights: aviation.js.
//   lattice.js, poles.js, aerials.js masts    tanks.js, bins.js, water.js round bodies on round.js    lookouts.js towers to climb
//   A high one is cut into sections, each a site of its own, so that the nearest are drawn first.
import { createStore } from '../store.js';
import { framed } from '../stand.js';
import { cabinets, head } from './aerials.js';
import { bin } from './bins.js';
import { decodeMast } from './format.js';
import { guys, section, sectionsOf } from './lattice.js';
import * as lookouts from './lookouts.js';
import { dish, pole } from './poles.js';
import * as tanks from './tanks.js';
import { legs, shaft } from './water.js';

export const id = 'masts';
export const R = 700;
export const FINE = 45;
const CABINETS = 3.4; // metres from the middle of a mast to its cabinets

export const load = async () => createStore('masts', decodeMast);
export const away = store => {
  store.clear();
  return [];
};

const BUILD = {
  section, head, guys, cabinets, pole, dish, bin, legs, shaft,
  cone: tanks.cone, panel: tanks.panel, drum: tanks.drum, frame: lookouts.frame, deck: lookouts.deck,
};

const PARTS = {
  lattice: m => [...Array.from({ length: sectionsOf(m) }, (_, i) => ['section', i]), ['head']],
  guyed: m => [...PARTS.lattice(m), ['guys']],
  pole: () => [['pole'], ['head']],
  lookout: m => [...Array.from({ length: Math.ceil(lookouts.storeysOf(m) / lookouts.STOREYS) }, (_, i) => ['frame', i]), ['deck']],
};

/** The sites of a mast, made once so that they stay the same objects */
export function sitesOf(mast) {
  const site = (build, part = 0) => ({ k: `${mast.k},${build}${part}`, x: mast.x, z: mast.z, yaw: mast.yaw, r: mast.r, mast, build, part });
  const all = (PARTS[mast.kind] || (() => [[mast.kind]]))(mast).map(p => site(...p));
  if (mast.kind === 'guyed') for (const s of all) if (s.build !== 'guys') s.r = mast.half + 3;
  if (mast.kind === 'pole' || mast.kind === 'lattice') {
    const d = mast.half + CABINETS - 1.6;
    all.push({ ...site('cabinets'), x: mast.x + Math.cos(mast.yaw) * d, z: mast.z - Math.sin(mast.yaw) * d, r: 1.5 });
  }
  return all;
}

export function sites(store, x, z, r) {
  const out = [];
  for (const mast of store.near(x, z, r)) for (const s of mast.sites ||= sitesOf(mast)) if (Math.hypot(s.x - x, s.z - z) < r + s.r) out.push(s);
  return out;
}

export function* build(site, env, out) {
  // cabinets are a guess: nothing where something stands already
  if (site.build === 'cabinets' && !env.free(site.x, site.z, 1)) return;
  yield* BUILD[site.build](site, framed(site, env), out);
}
