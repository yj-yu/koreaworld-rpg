// Concrete of the 1950s and 1960s: walls of pierced screen blocks, slab canopies whose soffit slants, and Y shaped supports.
import { jitter, panel, shade } from '../../../lib/honam-kit.mjs';

const { max, round } = Math;

/** Wall of screen blocks: a pale face with a grid of upright slots, wider joints after every `group` slots and between courses. */
export function screen(b, f, u0, u1, y0, y1, { hex = 0xcfc3a6, dark = 0x3a352e, step = .27, row = .46, slot = [.11, .34], group = 3, d = 0 } = {}) {
  const rows = max(1, round((y1 - y0) / row)), h = (y1 - y0) / rows, blocks = max(1, round((u1 - u0) / (step * group + .08))), w = (u1 - u0) / blocks, s = (w - .08) / group;
  for (let r = 0; r < rows; r += 4) panel(b, f, u0, u1, y0 + r * h, y0 + Math.min(rows, r + 4) * h, d, jitter(b, hex, .04));
  for (let r = 0; r < rows; r++) for (let i = 0; i < blocks; i++) for (let j = 0; j < group; j++) {
    const c = u0 + i * w + .04 + (j + .5) * s, y = y0 + (r + .5) * h; panel(b, f, c - slot[0] / 2, c + slot[0] / 2, y - slot[1] / 2, y + slot[1] / 2, d + .012, dark);
  }
}

/** Solid between two outlines [[z, y], ...] at x0 and x1: any flat shape cut from a slab that stands across the front. Convex pieces only. */
export function crossSlab(b, x0, x1, P, hex, { edge = shade(hex, .88) } = {}) {
  const cw = P.reduce((s, [z, y], i) => { const [Z, Y] = P[(i + 1) % P.length]; return s + z * Y - Z * y; }, 0) > 0, Q = cw ? P : [...P].reverse();
  for (let i = 2; i < Q.length; i++) {
    b.pushTri(0, [x0, Q[0][1], Q[0][0]], [x0, Q[i - 1][1], Q[i - 1][0]], [x0, Q[i][1], Q[i][0]], hex);
    b.pushTri(0, [x1, Q[0][1], Q[0][0]], [x1, Q[i][1], Q[i][0]], [x1, Q[i - 1][1], Q[i - 1][0]], hex);
  }
  Q.forEach(([z, y], i) => { const [Z, Y] = Q[(i + 1) % Q.length]; b.pushQuad(0, [x0, y, z], [x1, y, z], [x1, Y, Z], [x0, Y, Z], edge); });
}

/** Support in the shape of a Y seen from the side: a stem that widens upwards and two arms spreading along z. */
export function ySupport(b, x, z, y0, y1, { w = .5, foot = .62, neck = .95, spread = 1.55, fork = .5, arm = .62, hex = 0xd8d3c6 } = {}) {
  const m = y0 + (y1 - y0) * fork, a = x - w / 2, c = x + w / 2;
  crossSlab(b, a, c, [[z - foot / 2, y0], [z + foot / 2, y0], [z + neck / 2, m], [z, m + neck * .28], [z - neck / 2, m]], hex);
  for (const s of [-1, 1]) crossSlab(b, a, c, [[z + s * neck / 2, m], [z + s * spread, y1], [z + s * (spread - arm), y1], [z, m + neck * .28]], hex);
}
