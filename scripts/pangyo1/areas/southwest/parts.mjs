// Flush curtain wall and roof parts of the offices of this area.
import { offset, plant, GLASS, GLOW } from '../../site.mjs';

export const box = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export const high = (a, ring, top) => top - a.groundSpan(ring)[1];
const inside = (r, u, v) => [0, 1].map(k => (r[0][k] * (1 - u) + r[1][k] * u) * (1 - v) + (r[3][k] * (1 - u) + r[2][k] * u) * v);
/** Part of a four-cornered ring, given as shares u0, u1 along its first side and v0, v1 across. */
export const part = (r, u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(p => inside(r, ...p));

/** Glass wall without relief: a darker strip at each floor, thin joints, a few lit rooms. */
export function clear(a, e, { s0 = 0, s1 = e.len, y0, floors, h, bay = 1.5, glass = 0x3a6d92, strip = 0x2b526f, line = 0xa9bbc4, lit = .07, glow = 0x46677c, stripH = .9, every = 4 }) {
  const lo = a.up(y0), n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n;
  e.quad(a.b, s0, s1, lo, lo + floors * h, 0, glass, GLASS);
  for (let f = 0; f < floors; f++) {
    const y = lo + f * h;
    e.quad(a.b, s0, s1, y, y + stripH, .02, strip, GLASS); e.quad(a.b, s0, s1, y + stripH, y + stripH + .09, .04, line); e.quad(a.d, s0, s1, y - .03, y + .03, .04, line);
    for (let c = 0; c < n; c++) if (a.rnd() < lit) { const k = Math.min(n - c, 1 + Math.floor(a.rnd() * 3)); e.quad(a.b, s0 + c * w + .06, s0 + (c + k) * w - .06, y + stripH + .1, y + h - .1, .02, glow, GLOW); c += k; }
  }
  for (let c = 0; c <= n; c++) { const s = Math.min(s1 - .03, Math.max(s0 + .03, s0 + c * w)); e.quad(c % every ? a.d : a.b, s - .035, s + .035, lo, lo + floors * h, .05, line); }
}
/** White or grey block on a roof that the player cannot walk through. */
export function block(a, ring, y, h, hex = 0xe6e6e2, roof = 0xeeeeec) { a.walls(ring, e => e.quad(a.b, 0, e.len, a.up(y), a.up(y + h), 0, hex)); a.slab(ring, y + h, roof); a.mass(ring, y, y + h, hex, { wall: 10, open: true }); }
/** Machines in a row across part of a roof. */
export function machines(a, r, y, n, { size = 2.2, h = 1.8, hex = 0x8f9695 } = {}) { for (let i = 0; i < n; i++) { const [x, z] = a.at(inside(r, (i + .5) / n, .5)); plant(a, x, z, a.up(y), size, size, h, hex); } }
/** Flat patch of planting, brick or glass on a roof. */
export const patch = (a, ring, y, hex) => a.slab(ring, y + .1, hex);
export const LAWN = 0x7c8450, SHRUB = 0x5c7442, BRICK = 0xb0705a;
export { offset };
