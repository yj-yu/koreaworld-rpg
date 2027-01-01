// Where a person can stand or walk, and how the ground lies there.
import { hash } from '../../nature/kit.js';

const { abs, cos, max, min, sin } = Math;
const WATER = 3;
const UNEVEN = .16; // metres between the heights under the two feet and before them

/** { x, y, z } on free and fairly level ground, or null. r: room round the person */
export function footing(env, [x, z], { r = .35, uneven = UNEVEN } = {}) {
  if (env.cover(x, z) === WATER || !env.free(x, z, r)) return null;
  const y = env.H(x, z);
  const rim = [[.3, 0], [-.3, 0], [0, .3], [0, -.3]].map(([a, b]) => env.H(x + a, z + b));
  if (!Number.isFinite(y) || max(...rim) - min(...rim) > 2 * uneven) return null;
  return { x, y, z };
}

/**
 * A straight walk of `way` metres to either side of a place in the direction yaw, on ground that rises evenly: { x, y, z, sx, sz } or null.
 * lane: the walk is on a road, so roads are not in its way
 */
export function walkway(env, [x, z], yaw, way, { lane = false, r = .35 } = {}) {
  const [s, c] = [sin(yaw), cos(yaw)];
  const at = t => env.H(x + s * t, z + c * t);
  const y = (at(-way) + at(way)) / 2;
  const rise = (at(way) - at(-way)) / (2 * way);
  if (!Number.isFinite(y + rise) || abs(rise) > .16) return null;
  for (let t = -way; t <= way; t += min(1.5, way)) {
    if (abs(at(t) - y - rise * t) > .1 || env.cover(x + s * t, z + c * t) === WATER) return null;
    if (!lane && !env.free(x + s * t, z + c * t, r)) return null;
  }
  return { x, y, z, sx: rise * s, sz: rise * c };
}

/** Fixed draws, 0 to 1, for a place on a day */
export const drawsOf = (x, z, day) => {
  const seed = Math.round(x * 2) * 31 + Math.round(z * 2);
  return { seed, daily: n => hash(seed, day, n) };
};
