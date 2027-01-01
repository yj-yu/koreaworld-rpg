// From a line in space to a way that a car can follow: even rows of place and turning, and the time at each row.
import { V, min, max, round } from './kit.mjs';

const turnOf = (f, up) => { // frame to quaternion: x to the left hand, y up, z ahead
  const z = V(f).normalize(), y = V(up).addScaledVector(z, -V(up).dot(z)).normalize(), x = y.clone().cross(z), m = [x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z], t = m[0] + m[4] + m[8];
  let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4]; } else if (m[0] > m[4] && m[0] > m[8]) { const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; q = [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s]; } else if (m[4] > m[8]) { const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; q = [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s]; } else { const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; q = [(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s]; }
  return q;
};
/** Even rows of place and turning. ups: heads of the riders at the points of P, or none for upright. */
export function rowsOf(P, ups, step, closed) {
  const n0 = P.length, m = closed ? n0 : n0 - 1, D = [0]; for (let i = 0; i < m; i++) D.push(D[i] + V(P[i]).distanceTo(V(P[(i + 1) % n0]))); const S = D.at(-1), n = closed ? round(S / step) : round(S / step) + 1, st = S / (closed ? n : n - 1), pts = [], up = []; let k = 0;
  for (let i = 0; i < n; i++) { const s = min(S, i * st); while (k < m - 1 && D[k + 1] < s) k++; const t = (s - D[k]) / (D[k + 1] - D[k] || 1), a = P[k], c = P[(k + 1) % n0]; pts.push(a.map((v, j) => v + (c[j] - v) * t)); const u = ups?.[k] || [0, 1, 0], w = ups?.[(k + 1) % n0] || [0, 1, 0]; up.push(u.map((v, j) => v + (w[j] - v) * t)); }
  // corners between the points of the line are rounded off a little
  const near = i => pts[closed ? (i + n) % n : max(0, min(n - 1, i))]; pts.splice(0, n, ...pts.map((p, i) => (!closed && (i === 0 || i === n - 1) ? p : p.map((v, j) => v / 2 + (near(i - 1)[j] + near(i + 1)[j]) / 4))));
  const q = pts.map((_, i) => { const a = pts[closed ? (i + n - 1) % n : max(0, i - 1)], c = pts[closed ? (i + 1) % n : min(n - 1, i + 1)]; return turnOf(c.map((v, j) => v - a[j]), up[i]); });
  return { pts, q, step: st, closed, n };
}
/**
 * Seconds at each row for a run over the heights y: gravity, rolling (mu) and air (k) resistance, never slower than `floor` (lifts, belts, water),
 * after the highest point never slower than `glide` (real tracks keep more of their speed than this estimate),
 * never faster than `cap` or than `limit` (speed squared at each row, for tight bends), a soft start and brakes of `brake` m/s2 before the end. `slow` metres at both ends go at the floor speed.
 */
export function clock(y, step, { floor: low = 2.4, cap = 99, mu = .018, k = .0009, brake = 2.6, slow = 0, start = .7, limit = [], glide = low }) {
  const crest = y.indexOf(max(...y));
  const n = y.length, v = new Array(n).fill(0); let e = 0;
  for (let i = 1; i < n; i++) { const dy = y[i] - y[i - 1]; e = max(0, e - 2 * 9.81 * dy - 2 * (mu * 9.81 + k * e) * step); const s = i * step; const least = i > crest ? min(glide, Math.sqrt(low * low + 5 * (i - crest) * step)) : low; e = min(max(e, least * least), cap * cap, limit[i] ?? 1e9, 2 * start * s < low * low ? 2 * start * s + .02 : 1e9, s < slow ? low * low : 1e9); v[i] = Math.sqrt(e); }
  for (let i = n - 2, e2 = 0; i >= 0; i--) { const s = (n - 1 - i) * step; e2 = min(limit[i] ?? 1e9, (s < slow ? max(0, min(low * low, 2 * .7 * s + .02)) : e2 + 2 * brake * step)); v[i] = min(v[i], Math.sqrt(e2)); }
  v[0] = v[n - 1] = 0; const T = [0]; for (let i = 1; i < n; i++) T.push(T[i - 1] + 2 * step / max(.12, v[i] + v[i - 1])); return T;
}
/** speed squared at which the bend at each row pulls with `pull` times the weight */
export function bends({ pts, step, closed }, pull) {
  const n = pts.length, at = i => V(pts[closed ? (i + n) % n : max(0, min(n - 1, i))]);
  return pts.map((_, i) => pull * 9.81 / max(1e-4, at(i - 1).add(at(i + 1)).addScaledVector(at(i), -2).length() / step ** 2));
}
/** A whole way: rows, and one run over them. `pull` is the hardest bend that the riders have to stand (default 3.6 g). */
export function wayWith(name, rows, { pull = 3.6, ...run }, extra = {}) {
  const y = rows.pts.map(p => p[1]), limit = bends(rows, pull); if (rows.closed) { y.push(y[0]); limit.push(limit[0]); }
  return { name, ...rows, times: clock(y, rows.step, { ...run, limit }), ...extra };
}
