// Small helpers shared by the daegu10 models. All shapes are open where nobody can look.
import { slab, edge, ringArea } from '../leveled-kit.mjs';

export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

/** Turn the finished model about the vertical axis, so parts can be written in the building's own frame.
 * (u, v) becomes x = u cos - v sin, z = u sin + v cos. */
export function turn(L, angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  for (const k of [L.b, L.d]) for (const q of k.buckets) for (const a of [q.pos, q.norm]) for (let i = 0; i < a.length; i += 3) {
    const x = a[i], z = a[i + 2]; a[i] = x * c - z * s; a[i + 2] = x * s + z * c;
  }
}

/** Side walls of a ring, optional darker foot strip, no bottom. */
export function wallsOf(b, ring, y0, y1, hex, { skip = [], bucket = 0, inside = false } = {}) {
  const out = (ringArea(ring) > 0 ? 1 : -1) * (inside ? -1 : 1);
  ring.forEach((p, i) => { if (!skip.includes(i)) edge(p, ring[(i + 1) % ring.length], out).quad(b, 0, Math.hypot(ring[(i + 1) % ring.length][0] - p[0], ring[(i + 1) % ring.length][1] - p[1]), y0, y1, 0, hex, bucket); });
}

/** Block with a roof and, when `parapet` is given, a rim standing above a sunken roof. */
export function block(b, ring, y0, y1, hex, roof, { skip = [], parapet = 0, rim = .35 } = {}) {
  wallsOf(b, ring, y0, y1, hex, { skip });
  if (!parapet) return slab(b, ring, y1, roof);
  const inner = inset(ring, rim);
  slab(b, ring, y1, hex, { holes: [inner] }); wallsOf(b, inner, y1 - parapet, y1, hex, { inside: true }); slab(b, inner, y1 - parapet, roof);
}

/** Ring moved inwards by t metres (convex or gently concave rings). */
export function inset(ring, t) {
  const o = ringArea(ring) > 0 ? 1 : -1, n = ring.length;
  return ring.map((p, i) => {
    const a = ring[(i - 1 + n) % n], c = ring[(i + 1) % n];
    const l0 = Math.hypot(p[0] - a[0], p[1] - a[1]), l1 = Math.hypot(c[0] - p[0], c[1] - p[1]);
    const n0 = [-(p[1] - a[1]) / l0 * o, (p[0] - a[0]) / l0 * o], n1 = [-(c[1] - p[1]) / l1 * o, (c[0] - p[0]) / l1 * o];
    const k = 1 + n0[0] * n1[0] + n0[1] * n1[1];
    return [p[0] + (n0[0] + n1[0]) / k * t, p[1] + (n0[1] + n1[1]) / k * t];
  });
}
export const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
/** Smooth open curve through points, n spans between each pair. */
export function spline(pts, n) {
  const out = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let k = 0; k < n; k++) { const t = k / n; out.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); }
  }
  out.push(pts.at(-1)); return out;
}
/** Points at equal steps along a polyline. */
export function even(pts, n) {
  const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return Array.from({ length: n + 1 }, (_, k) => { const s = at.at(-1) * k / n; let i = 1; while (i < at.length - 1 && at[i] < s) i++; const t = (s - at[i - 1]) / (at[i] - at[i - 1]); return pts[i - 1].map((v, j) => lerp(v, pts[i][j], t)); });
}
