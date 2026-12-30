// The mapped piers and breakwaters, for the modules of this group and for the layers that only guess what lies at the water: tetrapods and gear of the fishing harbours
// (public/countryside/harbour), sea walls round paved land (public/props/sea-walls.js), moored fishing boats (public/hanriver/port-boats.js). A guess gives way.
import { RUNS, decode } from './format.js';
import { createStore } from '../store.js';

export const store = createStore('shore', decode);

const CHUNK = 500;
const LINES = new Set(RUNS);

/** Waits in a generator until what lies round a tile of the land is known, or cannot be had */
export function* waitForShore({ tx, tz }) {
  while (!store.ready((tx + .5) * CHUNK, (tz + .5) * CHUNK)) yield 'wait';
}

/** What is known already, without asking for more: before the first tile has come there is nothing to give way to */
const known = (x, z, r) => (store.tiles.size ? store.near(x, z, r) : []);

/** covers(x, z, gap): a mapped pier, breakwater or quay lies there or within gap metres. Reads only what lies within r of a place */
export function shoreRound(x, z, r) {
  const all = known(x, z, r).filter(s => LINES.has(s.kind));
  return { any: all.length > 0, covers: (px, pz, gap = 0) => all.some(s => Math.hypot(s.x - px, s.z - pz) < s.r + gap && fromRun(s, px, pz) <= gap) };
}

/** Metres from a place of the world to the ground of a run, 0 on it */
export function fromRun({ stations }, x, z) {
  let best = Infinity;
  for (let i = 1; i < stations.length; i++) {
    const [a, b] = [stations[i - 1], stations[i]];
    const ring = [a[0], a[1], a[2], a[3], b[2], b[3], b[0], b[1]];
    let inside = false;
    for (let k = 0, j = 6; k < 8; j = k, k += 2) {
      const [px, pz, qx, qz] = [ring[j], ring[j + 1], ring[k], ring[k + 1]];
      if ((pz > z) !== (qz > z) && x < (px - qx) * (z - qz) / (pz - qz) + qx) inside = !inside;
      const [dx, dz] = [qx - px, qz - pz];
      const t = Math.max(0, Math.min(1, ((x - px) * dx + (z - pz) * dz) / (dx * dx + dz * dz || 1)));
      best = Math.min(best, Math.hypot(px + dx * t - x, pz + dz * t - z));
    }
    if (inside) return 0;
  }
  return best;
}
