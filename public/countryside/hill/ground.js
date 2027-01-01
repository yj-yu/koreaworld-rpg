// Pure rules about the ground, shared by the places of all kinds on the hills. Cover classes are those of src/chunk-format.js.
import { hash } from '../../nature/kit.js';
import { slopeAt } from '../grid.js';

export const FOREST = 1;
export const GRASS = 2;
export const FARM = 11;
export const SOIL = 12;

export const open = cover => cover === GRASS || cover === FARM || cover === SOIL;

/** In how many of eight directions there is forest at a distance of r metres */
export function forestRound(env, x, z, r) {
  let n = 0;
  for (let k = 0; k < 8; k++) if (env.cover(x + r * Math.cos(k * Math.PI / 4), z + r * Math.sin(k * Math.PI / 4)) === FOREST) n++;
  return n;
}

/** How much a slope looks to the south: 1 due south, -1 due north */
export const south = yaw => Math.cos(yaw);

/** The village whose edge is nearest, at most r metres away: { v, d } or null */
export function nextVillage(env, x, z, r) {
  let best = null;
  for (const v of env.villages.near(x, z, r)) {
    const d = Math.max(0, Math.hypot(v.x - x, v.z - z) - v.r);
    if (d <= r && (!best || d < best.d)) best = { v, d };
  }
  return best;
}

/** Tries a few fixed spots of a cell and answers the first good one: test(x, z, slope) -> what the site needs to know, or null */
export function trySpots(i, j, cell, seed, tries, env, test) {
  for (let t = 0; t < tries; t++) {
    const x = (i + .1 + .8 * hash(i, j, seed + t * 2)) * cell;
    const z = (j + .1 + .8 * hash(i, j, seed + t * 2 + 1)) * cell;
    const found = test(x, z, slopeAt(env, x, z, 8));
    if (found) return { x, z, k: Math.round(x) + ',' + Math.round(z), seed: Math.floor(hash(i, j, seed + 90) * 1e6), ...found };
  }
  return null;
}
