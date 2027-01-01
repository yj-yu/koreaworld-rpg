// Where a thing of the register can stand in the game. The official position is a point on the lot, often within a few metres, and the game
// has its own roads and houses there, so everything looks for the nearest open ground round its point. Placement is therefore an estimate.
import { hash } from '../nature/kit.js';
const { PI, cos, sin, hypot, atan2, max } = Math;

// Car parks in the land cover: 14 plain asphalt, 16 to 31 with stall lines (src/chunk-format.js).
const parked = c => c === 14 || c >= 16 && c <= 31;
/** Whether a circle touches a car park. A coarse official point often falls on the one at the entrance. */
export function onLot(env, x, z, r) {
  if (!env.cover) return false;
  return parked(env.cover(x, z)) || parked(env.cover(x + r, z)) || parked(env.cover(x - r, z))
    || parked(env.cover(x, z + r)) || parked(env.cover(x, z - r));
}

/** Find r metres of open ground, looking no further than reach. Generator: yields between looks, returns [x, z] or null. */
export function* stand(env, x, z, r, reach, flat = 0, reserved = null) {
  // The monument and its notice are emitted together. The world cannot
  // report the monument as a solid until this generator finishes.
  const gap2 = reserved ? (reserved.r + r) ** 2 : 0;
  const fits = (u, v) => (!reserved || (u - reserved.x) ** 2 + (v - reserved.z) ** 2 >= gap2)
    && env.free(u, v, r) && !onLot(env, u, v, r) && (!flat || slope(env, u, v, r) <= flat);
  if (fits(x, z)) return [x, z];
  // A path across the front often rules out the whole first ring.
  // Try the two flanks before searching outward from the preferred spot.
  if (reserved && reserved.yaw != null) {
    const d = reserved.r + r + .1;
    const dx = cos(reserved.yaw) * d, dz = -sin(reserved.yaw) * d;
    for (let side = 1; side >= -1; side -= 2) {
      const u = reserved.x + side * dx, v = reserved.z + side * dz;
      if ((u - x) ** 2 + (v - z) ** 2 <= reach * reach && fits(u, v)) return [u, v];
    }
    yield;
  }
  const turn = hash(Math.round(x), Math.round(z), 3) * 2 * PI, step = max(2, r * .8);
  for (let q = step; q <= reach; q += step) {
    const n = max(6, Math.round(2 * PI * q / (step * 1.4)));
    for (let i = 0; i < n; i++) {
      const a = turn + i / n * 2 * PI, u = x + cos(a) * q, v = z + sin(a) * q;
      if (fits(u, v)) return [u, v];
      if (i % 3 === 2) yield;
    }
    yield;
  }
  return null;
}

/** Fall of the ground across a circle, in metres. */
export function slope(env, x, z, r) {
  const h = [env.H(x + r, z), env.H(x - r, z), env.H(x, z + r), env.H(x, z - r)];
  return max(...h) - Math.min(...h);
}

/** Yaw with which +z looks down the slope, or to the south on level ground (most monuments, halls and tombs are laid out this way). */
export function downhill(env, x, z, d = 6) {
  const gx = env.H(x - d, z) - env.H(x + d, z), gz = env.H(x, z - d) - env.H(x, z + d);
  return hypot(gx, gz) < .05 * d ? 0 : atan2(gx, gz);
}

/** Yaw with which +z looks at the nearest way within r, else down the slope. */
export function toWay(env, x, z, r = 40) {
  const w = env.road(x, z, r); if (!w) return downhill(env, x, z);
  let best = 1e9, yaw = 0;
  for (const [i, a] of w.way.pts.entries()) {
    const b = w.way.pts[i + 1]; if (!b) break;
    const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    const u = a[0] + dx * t - x, v = a[1] + dz * t - z, d = hypot(u, v);
    if (d < best) { best = d; yaw = atan2(u, v); }
  }
  return yaw;
}

/** Lowest ground under a rectangle turned by yaw: a base starts there. */
export function lowest(env, x, z, sx, sz, yaw) {
  let low = env.H(x, z);
  for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) if (i || j) { const u = i * sx / 2, v = j * sz / 2; low = Math.min(low, env.H(x + cos(yaw) * u + sin(yaw) * v, z - sin(yaw) * u + cos(yaw) * v)); }
  return low;
}

/** A frame at a site: local (u, v) to the world, and the height of the ground there over y0. */
export function frame(env, x, z, yaw, y0) {
  const c = cos(yaw), s = sin(yaw), at = (u, v) => [x + c * u + s * v, z - s * u + c * v];
  return { x, z, yaw, y: y0, at, ground: (u, v) => env.H(...at(u, v)) - y0, normal: (u, v) => [c * u + s * v, -s * u + c * v] };
}
