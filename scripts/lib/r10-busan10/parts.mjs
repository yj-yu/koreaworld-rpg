// Small shapes shared by the round 10 Busan models. Only faces that can be seen.
import { createLeveled } from '../leveled-kit.mjs';

export const oneDraw = (seed, more = {}) => createLeveled({ flat: 'all', seed, matte: { rough: .72, metal: .05 }, ...more });

const sub = (a, b) => a.map((v, k) => v - b[k]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };

/** Thin bar between two points, three sides and no ends: 6 triangles. */
export function bar3(b, p, q, r, hex) {
  const t = unit(sub(q, p)), s = unit(cross(t, Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), u = cross(t, s);
  const ring = c => [0, 1, 2].map(k => { const a = k * Math.PI * 2 / 3 + .5; return c.map((v, i) => v + r * (s[i] * Math.cos(a) + u[i] * Math.sin(a))); });
  const A = ring(p), B = ring(q);
  for (let k = 0; k < 3; k++) { const m = (k + 1) % 3; b.pushQuad(0, A[k], B[k], B[m], A[m], hex, unit(sub(sub(A[k], p).map((v, i) => v + A[m][i] - p[i]), [0, 0, 0]))); }
}

/** One polygon face fanned from its first corner, facing n. */
export function fan(b, pts, hex, n) {
  for (let i = 1; i + 1 < pts.length; i++) {
    const t = [pts[0], pts[i], pts[i + 1]], c = cross(sub(t[1], t[0]), sub(t[2], t[0]));
    if (c[0] * n[0] + c[1] * n[1] + c[2] * n[2] < 0) t.reverse();
    b.pushTri(0, ...t, hex);
  }
}

/** Box given by a frame T(s, y, o) with the chosen faces: t top, b bottom, l r ends in s, i o sides in o. */
export function box(b, T, s0, s1, y0, y1, o0, o1, hex, faces = 'tlrio') {
  const f = {
    t: [[s0, y1, o0], [s1, y1, o0], [s1, y1, o1], [s0, y1, o1]], b: [[s0, y0, o0], [s1, y0, o0], [s1, y0, o1], [s0, y0, o1]],
    l: [[s0, y0, o0], [s0, y1, o0], [s0, y1, o1], [s0, y0, o1]], r: [[s1, y0, o0], [s1, y1, o0], [s1, y1, o1], [s1, y0, o1]],
    i: [[s0, y0, o0], [s0, y1, o0], [s1, y1, o0], [s1, y0, o0]], o: [[s0, y0, o1], [s0, y1, o1], [s1, y1, o1], [s1, y0, o1]],
  };
  const c = T((s0 + s1) / 2, (y0 + y1) / 2, (o0 + o1) / 2);
  for (const k of faces) {
    const p = f[k].map(v => T(...v)), m = [0, 1, 2].map(i => (p[0][i] + p[2][i]) / 2 - c[i]);
    let n = unit(cross(sub(p[1], p[0]), sub(p[3], p[0])));
    if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) n = n.map(v => -v);
    b.pushQuad(0, ...p, hex, n);
  }
}
