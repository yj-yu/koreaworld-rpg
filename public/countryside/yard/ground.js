// From the plan of a yard to the land: where a thing stands, how the ground lies under it and whether the place is still free.
import { KINDS } from './layout.js';

/**
 * Place of a thing on the ground: { x, y, z, yaw, ground(u, v) }. u runs along the thing, v to its front, ground answers the height against y.
 * null where the land is too uneven for it
 */
export function settle(env, yard, t) {
  const c = Math.cos(yard.yaw);
  const s = Math.sin(yard.yaw);
  const x = yard.x + c * t.x + s * t.z;
  const z = yard.z - s * t.x + c * t.z;
  const yaw = yard.yaw + t.yaw;
  const cu = Math.cos(yaw);
  const su = Math.sin(yaw);
  const y = env.H(x, z);
  const world = (u, v) => [x + cu * u + su * v, z - su * u + cu * v];
  const ground = (u, v) => env.H(...world(u, v)) - y;
  for (const u of [-.5, .5]) {
    for (const v of [-.5, .5]) if (Math.abs(ground(u * t.l, v * t.d)) > KINDS[t.kind].step) return null;
  }
  return { x, y, z, yaw, world, ground };
}

/** Circles that cover a piece of l by d metres: [[u, r], ...] */
export function circles(l, d) {
  const n = Math.max(1, Math.round(l / d));
  return Array.from({ length: n }, (_, i) => [((i + .5) / n - .5) * l, Math.min(d, l / n) / 2]);
}

/** Is the whole place of a thing free? */
export function clear(env, at, t) {
  // between its posts a line needs nothing but air, and the posts themselves are solid once they stand
  const need = t.kind === 'line' ? [[-.8, .3], [0, .3], [.8, .3]] : circles(t.l, t.d).map(([u, r]) => [u, r - .1]);
  return need.every(([u, r]) => env.free(...at.world(u, 0), r));
}

/** Makes a thing of l by d metres stop walkers up to h metres above its ground */
export function block(out, at, l, d, h, u0 = 0, v0 = 0) {
  for (const [u, r] of circles(l, d)) out.solid(...at.world(u0 + u, v0), r * .9, at.y + h);
}
