// Flush curtain walls, roof pergolas and roofs of the offices of this area.
import { offset, plant, roofSurface, GLASS, GLOW } from '../../site.mjs';
import { roof, shrink } from '../../../lib/district/offices.mjs';

export const high = (a, ring, top) => top - a.groundSpan(ring)[1];
/** Point u of the way from corner 0 to 1 and v of the way from corner 0 to 3 of a four-cornered ring. */
export const inside = (r, u, v) => [0, 1].map(k => (r[0][k] * (1 - u) + r[1][k] * u) * (1 - v) + (r[3][k] * (1 - u) + r[2][k] * u) * v);
export const part = (r, u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(p => inside(r, ...p));

/** Glass wall without relief: a darker strip at each floor, thin joints, some lit rooms. */
export function clear(a, e, { s0 = 0, s1 = e.len, y0, floors, h, bay = 1.5, glass = 0x2f6480, strip = 0x24495e, line = 0x9fb6c0, lit = .07, glow = 0x3c6478, o = 0, stripH = .95 }) {
  const lo = a.up(y0), n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n;
  e.quad(a.b, s0, s1, lo, lo + floors * h, o, glass, GLASS);
  for (let f = 0; f < floors; f++) {
    const y = lo + f * h;
    e.quad(a.b, s0, s1, y, y + stripH, o + .02, strip, GLASS); e.quad(a.b, s0, s1, y + stripH, y + stripH + .09, o + .04, line);
    e.quad(a.d, s0, s1, y - .03, y + .03, o + .04, line); e.quad(a.d, s0, s1, y + h * .72, y + h * .72 + .05, o + .04, line);
    for (let c = 0; c < n; c++) if (a.rnd() < lit) { const k = Math.min(n - c, 1 + Math.floor(a.rnd() * 3)); e.quad(a.b, s0 + c * w + .06, s0 + (c + k) * w - .06, y + stripH + .1, y + h - .1, o + .02, glow, GLOW); c += k; }
  }
  for (let c = 0; c <= n; c++) { const s = Math.min(s1 - .03, Math.max(s0 + .03, s0 + c * w)); e.quad(c % 4 ? a.d : a.b, s - .035, s + .035, lo, lo + floors * h, o + .05, line); }
}
/** Beam between two world points: four sides, no ends. */
export function beam(a, from, to, y, w, h, hex) {
  const [p, q] = [a.at(from), a.at(to)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l, Y = a.up(y);
  const at = (t, s, u) => [p[0] + dx * l * t - dz * s * w / 2, Y + u, p[1] + dz * l * t + dx * s * w / 2];
  // Leave the openings between the slats clear all the way to the terrace.
  const plan = [at(0, -1, h), at(1, -1, h), at(1, 1, h), at(0, 1, h)].map(([x, , z]) => [x, z]);
  roofSurface(a.b, offset(plan, -.01), Y, Y + h);
  for (const [u, n] of [[h, 1], [0, -1]]) a.b.pushQuad(0, at(0, -1, u), at(1, -1, u), at(1, 1, u), at(0, 1, u), hex, [0, n, 0]);
  for (const s of [-1, 1]) a.b.pushQuad(0, at(0, s, 0), at(1, s, 0), at(1, s, h), at(0, s, h), hex, [-dz * s, 0, dx * s]);
}
/** Open roof frame over a four-cornered ring: a rim and `n` slats parallel to its first side. */
export function pergola(a, r, y, n, { hex = 0xd9dcdb, w = .5, h = .45, rim = .9 } = {}) {
  r.forEach((p, i) => beam(a, p, r[(i + 1) % 4], y, rim, h + .15, hex));
  for (let i = 1; i <= n; i++) beam(a, inside(r, 0, i / (n + 1)), inside(r, 1, i / (n + 1)), y, w, h, hex);
}
/** Machines in a row across part of a roof. */
export function machines(a, r, y, n, { size = 2.2, h = 1.8, hex = 0x8f9695 } = {}) {
  for (let i = 0; i < n; i++) { const [x, z] = a.at(inside(r, (i + .5) / n, .5)); plant(a, x, z, a.up(y), size, size, h, hex); }
}
export { offset, roof, shrink };
