// Thin concrete shell of an aircraft shelter: circular segments whose span and rise change along the length, with thickness, rim and floor.
import { sheet } from '../../../lib/modern-kit.mjs';
const { asin, cos, max, min, sin, sqrt } = Math;
/** Circular segment of half span w and rise h: at(t) for t -1..1 from left to right, y(x) the height over x. */
export function segment(w, h) {
  const R = (w * w + h * h) / (2 * h), a = asin(min(1, w / R));
  return { at: t => [R * sin(t * a), R * cos(t * a) - (R - h)], y: x => (Math.abs(x) >= w ? 0 : sqrt(max(0, R * R - x * x)) - (R - h)) };
}
/** Shell over z1 (front) to z0 (rear). span(v), rise(v): inner half span and rise at v 0..1 from front to rear. tone(u, v) colours the top. */
export function shell(k, { z0, z1, span, rise, t = .25, nu = 28, nv = 14, tone, inner = '#77726a', rim = '#8d887d', deep = 3.5 }) {
  const P = (u, v, o) => { const [x, y] = segment(span(v) + o, rise(v) + o).at(2 * u - 1); return k.w([x, y, z1 + (z0 - z1) * v]); };
  sheet(k.b, (u, v) => P(u, 1 - v, t), nu, nv, (u, v) => tone(u, 1 - v)); sheet(k.b, (u, v) => P(u, v, 0), nu, 6, inner);
  const ring = v => Array.from({ length: nu + 1 }, (_, i) => [segment(span(v), rise(v)).at(2 * i / nu - 1), segment(span(v) + t, rise(v) + t).at(2 * i / nu - 1)]), F = ring(0);
  for (let i = 0; i < nu; i++) k.poly([[...F[i][0], z1], [...F[i + 1][0], z1], [...F[i + 1][1], z1], [...F[i][1], z1]], k.v(rim, .05));
  const B = ring(1).map(p => p[1]); k.poly([...B].reverse().map(([x, y]) => [-x, y, z0]).reverse(), rim);
  // Feet: the shell stands on strip footings that reach into the ground.
  for (const s of [-1, 1]) for (let j = 0; j < nv; j++) {
    const v0 = j / nv, v1 = (j + 1) / nv, q = [v0, v1].map(v => [s * (span(v) + t), z1 + (z0 - z1) * v]), Q = [[q[0][0], -deep, q[0][1]], [q[1][0], -deep, q[1][1]], [q[1][0], .02, q[1][1]], [q[0][0], .02, q[0][1]]];
    k.poly(s > 0 ? Q : Q.reverse(), k.v(rim, .06));
  }
}
/** Wall under the shell between x0 and x1 from y0 up to the curve, following it in short steps. */
export function infill(k, seg, x0, x1, y0, z, hex, { n = 6, cap = Infinity, thick = .18 } = {}) {
  const X = Array.from({ length: n + 1 }, (_, i) => x0 + (x1 - x0) * i / n), top = x => max(y0, min(cap, seg.y(x) + .02));
  for (let i = 0; i < n; i++) { const [a, b] = [X[i], X[i + 1]], c = k.v(hex, .03); k.poly([[a, y0, z], [b, y0, z], [b, top(b), z], [a, top(a), z]], [c.map(v => v * .8), c.map(v => v * .8), c, c]); }
  for (const [x, s] of [[x0, -1], [x1, 1]]) { const Q = [[x, y0, z], [x, y0, z - thick], [x, top(x), z - thick], [x, top(x), z]]; k.poly(s > 0 ? Q : Q.reverse(), k.v(hex, .03).map(v => v * .75)); }
}
