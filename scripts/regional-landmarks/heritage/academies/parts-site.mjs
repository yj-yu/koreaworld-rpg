// What the schools and academies take from the other groups to start and finish a site, and the collision of a block.
export { C, floor, keep, publish, quad, start } from '../gwana-west/parts-site.mjs';
import { stair as treads } from '../pavilions/parts-site.mjs';

export { posts, slab } from '../pavilions/parts-site.mjs';

/** Collision of a rectangle from its middle, its half sizes and its top. */
export const block = (x, z, hx, hz, top) => [x - hx, x + hx, z - hz, z + hz, top];

/** Flight of stone steps from y1 at z down to y0 along +z, with both sides closed. Returns the collision of every step. */
export function stair(k, o) {
  const { x, z, w = 1.6, y1, y0, rise = 0.2, tread = 0.32, hex = '#a9a192' } = o, n = Math.max(1, Math.round((y1 - y0) / rise)), h = (y1 - y0) / n;
  for (const s of [1, -1]) { const u = x + s * (w / 2 - 0.02), P = [[u, y0 - 0.6, z + n * tread], [u, y0 - 0.6, z], [u, y1 - h, z], [u, y0, z + (n - 1) * tread], [u, y0, z + n * tread]]; k.poly(s > 0 ? P : P.reverse(), k.v(hex, 0.05).map(v => v * 0.72)); }
  return treads(k, o);
}
