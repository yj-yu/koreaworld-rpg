// Circles from the lane links of a roundabout. A link is an arc of one lane, a two-lane roundabout has two concentric rings and
// links that change between them, and a node type is sometimes wrong. So every arc proposes a circle, and a circle counts when
// the links that lie on it go round nearly all of it, anticlockwise seen from above.
import { cellMap } from '../regional-decks/road-net.mjs';
const { hypot, atan2, PI, abs, sqrt, min, max, floor } = Math;
const ON = .9, ROUND = .85, BINS = 72, SAME = 3.5;
export const SMALL = 5, LARGE = 60;

// Least squares circle through points (Kasa), about their mean to keep the numbers small.
export function fitCircle(pts) {
  const n = pts.length; let mx = 0, mz = 0; for (const [x, z] of pts) { mx += x / n; mz += z / n; }
  let xx = 0, xz = 0, zz = 0, xr = 0, zr = 0, r = 0;
  for (const [a, b] of pts) { const x = a - mx, z = b - mz, q = x * x + z * z; xx += x * x; xz += x * z; zz += z * z; xr += x * q; zr += z * q; r += q / n; }
  const d = 2 * (xx * zz - xz * xz); if (!(abs(d) > 1e-6)) return null;
  const u = (xr * zz - zr * xz) / d, v = (zr * xx - xr * xz) / d;
  return [mx + u, mz + v, sqrt(u * u + v * v + r)];
}

const spread = (P, step = 1) => { const out = []; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], n = max(1, Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } out.push(P.at(-1)); return out; };
const turn = (P, x, z) => { let s = 0; for (let i = 1; i < P.length; i++) { let d = atan2(P[i][1] - z, P[i][0] - x) - atan2(P[i - 1][1] - z, P[i - 1][0] - x); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; s += d; } return s; };
const on = (l, [x, z, R]) => l.S.every(p => abs(hypot(p[0] - x, p[1] - z) - R) < ON);
const covered = (links, [x, z]) => { const seen = new Uint8Array(BINS); for (const l of links) for (const p of l.S) seen[floor((atan2(p[1] - z, p[0] - x) / (2 * PI) + 1) * BINS) % BINS] = 1; return seen.reduce((a, b) => a + b) / BINS; };

export function findCircles(paths) {
  const links = paths.map(P => ({ P, S: spread(P) })), at = cellMap(LARGE), found = [];
  links.forEach(l => { const m = l.S[l.S.length >> 1]; l.m = m; at.add(m[0], m[1], l); });
  for (const l of links) {
    if (l.done) continue;
    let c = fitCircle(l.S); if (!c || c[2] < SMALL || c[2] > LARGE) continue;
    let mine = [];
    for (let k = 0; k < 4 && c; k++) { mine = [...at.near(c[0], c[1], LARGE + 5)].filter(q => on(q, c) && turn(q.P, c[0], c[1]) < 0); if (!mine.length) break; c = fitCircle(mine.flatMap(q => q.S)); }
    if (!c || !mine.length || c[2] < SMALL || c[2] > LARGE || covered(mine, c) < ROUND) continue;
    for (const q of mine) q.done = true;
    found.push({ x: c[0], z: c[1], R: c[2] });
  }
  // Rings about one centre are the lanes of one roundabout. The same ring can come from two deliveries.
  const out = [];
  for (const c of found.sort((a, b) => a.R - b.R)) {
    const r = out.find(o => hypot(o.x - c.x, o.z - c.z) < SAME);
    if (!r) out.push({ x: c.x, z: c.z, lanes: [c.R] }); else if (c.R - r.lanes.at(-1) > 1.8) r.lanes.push(c.R);
  }
  return out;
}

// Edges of the circulating lane from the painted lines around it: the outermost closed line inside the inner lane, and the
// innermost line outside the outer lane, which the arms interrupt. Without one, half a lane beside the lane centre.
const STEP = .2, HALF = 2.4, INSIDE = 11, OUTSIDE = 9;
export function kerbRadii({ x, z, lanes }, segments) {
  const lo = lanes[0], hi = lanes.at(-1), from = max(.6, lo - INSIDE), n = Math.ceil((hi + OUTSIDE - from) / STEP), bins = Array.from({ length: n }, () => new Uint8Array(36));
  for (const [ax, az, bx, bz] of segments) {
    const l = hypot(bx - ax, bz - az), m = max(1, Math.ceil(l / .5));
    for (let k = 0; k < m; k++) {
      const t = (k + .5) / m, px = ax + (bx - ax) * t - x, pz = az + (bz - az) * t - z, d = hypot(px, pz), i = floor((d - from) / STEP);
      if (i < 0 || i >= n || abs(px * (bx - ax) + pz * (bz - az)) > .35 * d * l) continue; // a line that runs round, not through
      bins[i][floor((atan2(pz, px) / (2 * PI) + 1) * 36) % 36] = 1;
    }
  }
  const share = i => { let s = 0; for (let k = 0; k < 36; k++) s += min(1, (bins[i - 2]?.[k] || 0) + (bins[i - 1]?.[k] || 0) + bins[i][k] + (bins[i + 1]?.[k] || 0) + (bins[i + 2]?.[k] || 0)); return s / 36; };
  // Where the line itself lies within the five bins that found it.
  const centre = i => { let s = 0, n = 0; for (let j = max(0, i - 2); j <= min(bins.length - 1, i + 2); j++) for (const v of bins[j]) if (v) { s += j; n++; } return from + (s / n + .5) * STEP; };
  const best = (range, need) => { let b = null, s = need; for (const i of range) { const v = share(i); if (v >= need && b === null) { b = i; s = v; } else if (b !== null) { if (abs(i - b) > 2) break; if (v > s) { b = i; s = v; } } } return b === null ? null : centre(b); };
  const at = r => floor((r - from) / STEP), down = [], up = [];
  for (let i = at(lo - 1.3); i >= 0; i--) down.push(i);
  for (let i = at(hi + 1.3); i < n; i++) up.push(i);
  const inner = best(down, .6), outer = best(up, .25);
  return { inner: inner ?? max(1, lo - HALF), outer: outer ?? hi + HALF, sure: (inner === null ? 0 : 1) | (outer === null ? 0 : 2) };
}
