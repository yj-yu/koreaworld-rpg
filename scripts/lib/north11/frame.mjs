// Quads in a turned local frame: u along the hall, v across it, y up. The outside is given, so
// corner order never matters.
import { edge } from '../leveled-kit.mjs';

export function frame(cx, cz, ux, uz, y0 = 0) {
  const vx = -uz, vz = ux; // u to v is a quarter turn clockwise seen from above
  const p = (u, y, v) => [cx + u * ux + v * vx, y0 + y, cz + u * uz + v * vz];
  const quad = (b, pts, hex, out) => {
    const [a, c, d] = pts, e = [0, 1, 2].map(k => c[k] - a[k]), f = [0, 1, 2].map(k => (pts[3] ?? d)[k] - a[k]);
    let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const l = Math.hypot(...n) || 1, o = [out[0] * ux + out[2] * vx, out[1], out[0] * uz + out[2] * vz];
    const s = n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0 ? -1 : 1;
    n = n.map(x => x * s / l);
    if (pts[3]) b.pushQuad(0, ...pts, hex, n); else b.pushTri(0, ...pts, hex, n);
  };
  const box = (b, u0, u1, y0_, y1, v0, v1, hex, { top = true, bottom = false } = {}) => {
    const c = (u, y, v) => p(u, y, v);
    quad(b, [c(u0, y0_, v1), c(u1, y0_, v1), c(u1, y1, v1), c(u0, y1, v1)], hex, [0, 0, 1]);
    quad(b, [c(u0, y0_, v0), c(u1, y0_, v0), c(u1, y1, v0), c(u0, y1, v0)], hex, [0, 0, -1]);
    quad(b, [c(u1, y0_, v0), c(u1, y0_, v1), c(u1, y1, v1), c(u1, y1, v0)], hex, [1, 0, 0]);
    quad(b, [c(u0, y0_, v0), c(u0, y0_, v1), c(u0, y1, v1), c(u0, y1, v0)], hex, [-1, 0, 0]);
    if (top) quad(b, [c(u0, y1, v0), c(u1, y1, v0), c(u1, y1, v1), c(u0, y1, v1)], hex, [0, 1, 0]);
    if (bottom) quad(b, [c(u0, y0_, v0), c(u1, y0_, v0), c(u1, y0_, v1), c(u0, y0_, v1)], hex, [0, -1, 0]);
  };
  // Outward edges of the rectangle u0..u1, v0..v1: +v, +u, -v, -u.
  const sides = (u0, u1, v0, v1) => {
    const g = (u, v) => { const q = p(u, 0, v); return [q[0], q[2]]; }, r = [g(u0, v1), g(u1, v1), g(u1, v0), g(u0, v0)];
    return r.map((a, i) => {
      const e = edge(a, r[(i + 1) % 4], -1), lift = f => (b, s0, s1, ya, yb, ...o) => f(b, s0, s1, ya + y0, yb + y0, ...o);
      return { ...e, quad: lift(e.quad), bar: lift(e.bar), p: (s, y, o) => e.p(s, y + y0, o) };
    });
  };
  // Ring of roof between two rectangles, given by half sizes. Returns nothing.
  const hip = (b, [U, V, Y], [u, v, y], hex, { du = 0, dv = 0 } = {}) => {
    const o = (a, c, h) => p(a + du, h, c + dv);
    for (const s of [1, -1]) {
      quad(b, [o(-U, V * s, Y), o(U, V * s, Y), o(u, v * s, y), o(-u, v * s, y)].filter((q, i, all) => !i || q.some((x, k) => Math.abs(x - all[i - 1][k]) > 1e-6)), hex, [0, 1, 0]);
      const e = [o(U * s, -V, Y), o(U * s, V, Y), o(u * s, v, y), o(u * s, -v, y)];
      quad(b, v < 1e-6 ? e.slice(0, 3) : e, Array.isArray(hex) ? hex : hex - 0x060606, [0, 1, 0]);
    }
  };
  return { p, quad, box, sides, hip };
}

/** Frame of a building whose front looks towards (fx, fz): v points out of the front. */
export const facing = (cx, cz, fx, fz, y0 = 0) => { const l = Math.hypot(fx, fz); return frame(cx, cz, fz / l, -fx / l, y0); };
