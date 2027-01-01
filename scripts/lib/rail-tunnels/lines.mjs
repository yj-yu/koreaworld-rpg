// The line of each track through the hill, from its loose end at one mouth to the one at the other.
import { project } from '../bore-axis.mjs';
const { hypot, max, min, ceil, round } = Math;
const dist = (a, b) => hypot(b[0] - a[0], b[1] - a[1]);

// Tracks of two mouths, left to right on one side is right to left on the other. With one track more on one side the
// pairs that ask for the least sideways movement are kept.
export function matchTracks(a, b) {
  const B = b.ends.slice().reverse(), n = min(a.ends.length, B.length), dx = b.x - a.x, dz = b.z - a.z, l = hypot(dx, dz) || 1;
  const side = e => (e.z * dx - e.x * dz) / l;
  let best = null, cost = Infinity;
  for (let i = 0; i + n <= a.ends.length; i++) for (let j = 0; j + n <= B.length; j++) {
    const pairs = Array.from({ length: n }, (_, k) => [a.ends[i + k], B[j + k]]);
    const c = pairs.reduce((s, [p, q]) => s + Math.abs(side(p) - side(q)), 0) + (i + j) * .01;
    if (c < cost) { cost = c; best = pairs; }
  }
  return best;
}

// No survey: the smooth curve that leaves both ends in the direction of the track (an estimate).
export function curveLine(a, b, step = 10) {
  const g = hypot(b.x - a.x, b.z - a.z), n = max(2, ceil(g / step)), out = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n, h1 = 2 * t ** 3 - 3 * t * t + 1, h2 = t ** 3 - 2 * t * t + t, h3 = 3 * t * t - 2 * t ** 3, h4 = t ** 3 - t * t;
    out.push([h1 * a.x + h2 * g * a.ux + h3 * b.x - h4 * g * b.ux, h1 * a.z + h2 * g * a.uz + h3 * b.z - h4 * g * b.uz]);
  }
  return out;
}

// Surveyed: beside the axis of the outline, at the distance the track has at its ends.
const EVEN = 25, LEAD = 60;
export function surveyLine(shape, a, b) {
  const P = shape.axis, D = [0];
  for (let i = 1; i < P.length; i++) D.push(D[i - 1] + dist(P[i - 1], P[i]));
  const L = D.at(-1), at = s => {
    let i = 1; while (i < D.length - 1 && D[i] < s) i++;
    const f = (s - D[i - 1]) / (D[i] - D[i - 1] || 1), p = P[i - 1], q = P[i], l = D[i] - D[i - 1] || 1;
    return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, (q[0] - p[0]) / l, (q[1] - p[1]) / l];
  };
  let pa = project(P, a.x, a.z), pb = project(P, b.x, b.z);
  const back = pa.s > pb.s, from = back ? b : a, to = back ? a : b;
  if (back) [pa, pb] = [pb, pa];
  const s0 = max(0, pa.s) + LEAD, s1 = min(L, pb.s) - LEAD;
  if (s1 - s0 < EVEN) return null; // too short to say more than the curve does
  const n = max(1, round((s1 - s0) / EVEN)), mid = [];
  for (let k = 0; k <= n; k++) {
    // average the axis over a few metres: its outline is only drawn to 0.1 m
    const s = s0 + (s1 - s0) * k / n, off = pa.off + (pb.off - pa.off) * (s - pa.s) / (pb.s - pa.s || 1), q = [0, 0, 0, 0];
    for (const d of [-20, -10, 0, 10, 20]) at(max(0, min(L, s + d))).forEach((v, i) => { q[i] += v / 5; });
    const l = hypot(q[2], q[3]) || 1;
    mid.push([q[0] - q[3] / l * off, q[1] + q[2] / l * off, q[2] / l, q[3] / l]);
  }
  const node = (m, s) => ({ x: m[0], z: m[1], ux: m[2] * s, uz: m[3] * s });
  const line = [...curveLine(from, node(mid[0], -1)), ...mid.slice(1).map(m => [m[0], m[1]]), ...curveLine(node(mid.at(-1), 1), to).slice(1)];
  return back ? line.reverse() : line;
}

export function measure(P) {
  let length = 0, sharpest = 0;
  for (let i = 1; i < P.length; i++) length += dist(P[i - 1], P[i]);
  // points a few metres apart say nothing about the bend: they are kept to 0.1 m
  const Q = P.filter((p, i, all) => !i || i === all.length - 1 || dist(p, all[i - 1]) > 8);
  for (let i = 2; i < Q.length; i++) {
    if (dist(Q[i - 1], Q[i]) > 5) {
      const [a, b, c] = [Q[i - 2], Q[i - 1], Q[i]], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
      sharpest = max(sharpest, Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])));
    }
  }
  return { length, sharpest };
}

// The stretch of a thinned route between two metre counts as a smooth line. Its points lie on the true line, only the
// bends between them are missing: a curve through the points (centripetal Catmull-Rom) puts them back, an estimate.
export function smoothRoute({ P, D }, from, to, step = 12) {
  let i0 = 1, i1 = P.length - 1;
  while (i0 < P.length - 1 && D[i0] <= from) i0++;
  while (i1 > 0 && D[i1 - 1] >= to) i1--;
  const axis = [];
  for (let i = i0; i <= i1; i++) {
    const p1 = P[i - 1], p2 = P[i], l = dist(p1, p2), p0 = P[i - 2] || [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]], p3 = P[i + 1] || [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]];
    const k0 = Math.sqrt(dist(p0, p1)) || 1, k1 = Math.sqrt(l) || 1, k2 = Math.sqrt(dist(p2, p3)) || 1, n = max(1, ceil(l / step));
    const slope = c => [(p1[c] - p0[c]) / k0 - (p2[c] - p0[c]) / (k0 + k1) + (p2[c] - p1[c]) / k1, (p2[c] - p1[c]) / k1 - (p3[c] - p1[c]) / (k1 + k2) + (p3[c] - p2[c]) / k2].map(v => v * k1);
    const [ax, bx] = slope(0), [az, bz] = slope(1);
    for (let k = axis.length ? 1 : 0; k <= n; k++) {
      const t = k / n, h1 = 2 * t ** 3 - 3 * t * t + 1, h2 = t ** 3 - 2 * t * t + t, h3 = 3 * t * t - 2 * t ** 3, h4 = t ** 3 - t * t;
      axis.push([h1 * p1[0] + h2 * ax + h3 * p2[0] + h4 * bx, h1 * p1[1] + h2 * az + h3 * p2[1] + h4 * bz]);
    }
  }
  return { axis };
}
