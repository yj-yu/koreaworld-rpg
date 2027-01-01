// Stone things at the foot of a village tree: a ring of field stones, a masonry bench ring, a heap of stones laid down with a wish.
// Common at such trees; which tree has one is an estimate. C: the context made in index.js.
import { hash, tint } from '../../nature/kit.js';
import { DARK, EARTH, GRANITE, worn } from '../stone.js';
import { dir } from './skin.js';
const { PI, cos, sin, max, min, round, ceil } = Math;

/** Radius that clears the root collar. */
export const collar = T => max(T.r + .8, T.r * (1 + T.F.flare) + .35);

const circle = (n, q, height) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, [u, v] = dir(a); return [u * q, height(u * q, v * q), v * q]; });

// bare trodden soil between the trunk and radius q, on the ground
function soil({ near, T, ground, seed }, q, up) {
  const n = 12, inner = circle(n, T.r * .8, (u, v) => ground(u, v) + up + .06), outer = circle(n, q, (u, v) => ground(u, v) + up);
  near.mark(1);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; near.quad(outer[i], outer[j], inner[j], inner[i], tint(EARTH, .86 + .24 * hash(seed, i, 261))); }
  near.mark();
}

function solids({ out, x, y, z, ground }, q, height, r) {
  const n = ceil(2 * PI * q / .75);
  for (let i = 0; i < n; i++) { const [u, v] = dir(i / n * 2 * PI); out.solid(x + u * q, z + v * q, r, y + height(ground(u * q, v * q))); }
}

export function stoneRing(C) {
  const { near, T, ground, seed } = C, q = collar(T) + .15, n = min(24, round(2 * PI * q / .54));
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * PI, [u, v] = dir(a), h = .26 + .14 * hash(seed, i, 262), long = 2 * PI * q / n * (.86 + .12 * hash(seed, i, 263));
    near.box(u * q, ground(u * q, v * q) - .25, v * q, .26 + .1 * hash(seed, i, 264), h + .25, long, worn(hash(seed, 1, 265) < .4 ? DARK : GRANITE, seed, i, .35), { yaw: a, taper: .84 });
  }
  soil(C, q, .1); solids(C, q, g => g + .3, .2);
  return q + .3;
}

/** Bench of masonry with a slab on top, level all round. Null where the ground falls too much for it. */
export function stoneBench(C) {
  const { near, T, ground, seed } = C, q = collar(T) + .2, n = 14, wide = .46, rim = circle(n, q + wide, ground).map(p => p[1]), top = max(...rim) + .42;
  if (top - min(...rim) > 1.1) return null;
  const at = (i, r, y) => { const [u, v] = dir(i / n * 2 * PI); return [u * r, y, v * r]; }, outer = q + wide;
  for (let i = 0; i < n; i++) {
    const j = i + 1, wall = worn(DARK, seed, i, .3), seat = worn(GRANITE, seed, 30 + i), foot = k => min(rim[k % n], rim[(k + 1) % n]) - .3;
    near.quad(at(i, outer - .05, foot(i)), at(j, outer - .05, foot(i)), at(j, outer - .05, top - .1), at(i, outer - .05, top - .1), wall);
    near.quad(at(i, outer, top - .1), at(j, outer, top - .1), at(j, outer, top), at(i, outer, top), seat);
    near.quad(at(i, outer, top), at(j, outer, top), at(j, q, top), at(i, q, top), tint(seat, 1.05));
    near.quad(at(j, q, top - .25), at(i, q, top - .25), at(i, q, top), at(j, q, top), wall);
    near.quad(at(i, q, top - .16), at(j, q, top - .16), at(j, T.r * .75, top - .1), at(i, T.r * .75, top - .1), tint(EARTH, .86 + .24 * hash(seed, i, 266)));
  }
  solids(C, q + wide / 2, () => top, .22);
  return outer;
}

/** A heap of field stones beside the trunk, at local (u, v). */
export function stoneHeap({ near, out, x, y, z, ground, seed }, u, v) {
  const rows = [[7, .62, .12], [5, .4, .4], [3, .2, .64], [1, 0, .86]]; let k = 0;
  for (const [n, q, h] of rows) for (let i = 0; i < n; i++, k++) {
    const a = i / n * 2 * PI + h * 3, px = u + cos(a) * q, pz = v + sin(a) * q, s = .24 - h * .08 + .06 * hash(seed, k, 267);
    near.rock(px, min(ground(px, pz), ground(u, v) + .1) + h - .1, pz, s, s * .75, s, worn(GRANITE, seed, k, .2), { seed: seed + k, sides: 5, rows: 2, sunk: .3 });
  }
  near.rock(u, ground(u, v), v, .55, .65, .55, tint(DARK, .8), { seed, sides: 6, rows: 2, sunk: .35 });
  out.solid(x + u, z + v, .6, y + ground(u, v) + .9);
}
