// Parking bays along the surveyed lanes of a rest area. The survey has no bays, so where they are is an estimate: 2.5 x 5 m square to
// a lane where the depth is there, 2.3 x 6 m along it where not, one row of 4 x 12 m for coaches and lorries at a service area.
// What bounds them is measured: outline, lanes, kerb and hatched areas, crossings.
import { thin } from '../regional-tolls/plane.mjs';
import { inside } from './sites.mjs';
import { toPaths } from './paving.mjs';
import { lookup } from './surroundings.mjs';

const { abs, atan2, ceil, hypot, max, min } = Math;
export const CAR = 0, BIG = 1, EV = 2, ALONG = 3;
// w across the bay, l its length, gap from the lane middle to its front.
export const SIZE = { [CAR]: { w: 2.5, l: 5, gap: 3 }, [BIG]: { w: 4, l: 12, gap: 3.4 }, [EV]: { w: 2.5, l: 5, gap: 3 }, [ALONG]: { w: 6, l: 2.3, gap: 1.9 } };

// Corners of a rectangle: middle, half extent hs along (dx, dz) and ht across it.
export const rect = (x, z, dx, dz, hs, ht) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [x + dx * p * hs - dz * q * ht, z + dz * p * hs + dx * q * ht]);
export function overlap(A, B, slack = .05) {
  const far = (hypot(A[2][0] - A[0][0], A[2][1] - A[0][1]) + hypot(B[2][0] - B[0][0], B[2][1] - B[0][1])) / 2 - 2 * min(0, slack);
  if (abs(A[0][0] + A[2][0] - B[0][0] - B[2][0]) > 2 * far || abs(A[0][1] + A[2][1] - B[0][1] - B[2][1]) > 2 * far) return false;
  for (const P of [A, B]) for (let i = 0; i < 2; i++) {
    const nx = P[i + 1][1] - P[i][1], nz = P[i][0] - P[i + 1][0], l = hypot(nx, nz), on = Q => Q.map(p => (p[0] * nx + p[1] * nz) / l), a = on(A), b = on(B);
    if (max(...a) - slack <= min(...b) || max(...b) - slack <= min(...a)) return false;
  }
  return true;
}
// Places inside a rectangle to ask about: its edge and middle, at most 2.5 m apart.
export function* spots(R) {
  const [a, b, , d] = R, n = ceil(hypot(b[0] - a[0], b[1] - a[1]) / 2.5), m = ceil(hypot(d[0] - a[0], d[1] - a[1]) / 2.5);
  for (let i = 0; i <= n; i++) for (let k = 0; k <= m; k++) yield [a[0] + (b[0] - a[0]) * i / n + (d[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * i / n + (d[1] - a[1]) * k / m];
}
const cross = (a, b, c, d) => { const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; };

// marks: { lines: [P], areas: [ring] } of the survey. Returns runs: { kind, x, z (middle of the first bay), dx, dz (step to the next, a
// unit vector along the lane), side (+1 bays to the right of dx, dz), n }.
export function bayRuns(site, near, marks, stop) {
  const through = toPaths(site.paths, ['through']), ways = toPaths(site.paths, ['in', 'out']), taken = [], runs = [];
  const lineAt = lookup(marks.lines.flatMap(P => P.slice(1).map((b, i) => [min(P[i][0], b[0]), min(P[i][1], b[1]), max(P[i][0], b[0]), max(P[i][1], b[1]), [P[i], b]])), 9);
  const fits = (R, kind, own) => {
    const c = [(R[0][0] + R[2][0]) / 2, (R[0][1] + R[2][1]) / 2];
    if (taken.some(T => overlap(R, T))) return false;
    const small = R.map(p => [c[0] + (p[0] - c[0]) * .86, c[1] + (p[1] - c[1]) * .86]);
    for (const [x, z] of spots(R)) if (!inside(c[0] + (x - c[0]) * .96, c[1] + (z - c[1]) * .96, site.ring) || through(x, z) < own || ways(x, z) < 1.9 || near.offRoad(x, z) < .4 || near.built(x, z, .4)) return false;
    for (const [a, b] of lineAt(...c)) if (small.some((p, k) => cross(p, small[(k + 1) % 4], a, b)) || inside(...b, small)) return false;
    return !marks.areas.some(A => A.some(p => inside(...p, small)) || small.some(p => inside(...p, A)));
  };
  const row = (a, b, side, kind) => {
    const l = hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, { w, l: deep, gap } = SIZE[kind], o = side * (gap + deep / 2); let run = null, made = 0;
    // Slide by half a metre until a bay fits, then go on in full bays.
    for (let s = w / 2 + .5; s + w / 2 <= l - .3;) {
      const x = a[0] + dx * s - dz * o, z = a[1] + dz * s + dx * o, R = rect(x, z, dx, dz, w / 2, deep / 2);
      if (!fits(R, kind, min(gap, 1.7) - .1)) { run = null; s += .5; continue; }
      taken.push(R); made++;
      if (run) run.n++; else runs.push(run = { kind, x, z, dx, dz, side, n: 1 });
      s += w;
    }
    return made;
  };
  const straight = site.paths.filter(p => p.role === 'through').flatMap(p => { const T = thin(p.P, .7); return T.slice(1).map((b, i) => [T[i], b]); }).filter(([a, b]) => hypot(b[0] - a[0], b[1] - a[1]) > (stop ? 7 : 12)).sort((p, q) => hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) - hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]));
  // Coaches and lorries stand nearest the expressway at most service areas: the long lane farthest to the left takes them.
  if (!stop) {
    const across = ([a, b]) => site.f.to(...a)[1] + site.f.to(...b)[1], left = straight.filter(([a, b]) => hypot(b[0] - a[0], b[1] - a[1]) > 40).sort((p, q) => across(p) - across(q));
    let big = 0; for (const [a, b] of left.slice(0, 3)) for (const s of [1, -1]) if (big < 14) big += row(a, b, s, BIG);
  }
  for (const [a, b] of straight) for (const s of [1, -1]) if (!row(a, b, s, CAR) && stop) row(a, b, s, ALONG);
  return { runs: runs.filter(r => r.n > 1 || stop), taken };
}

// Bays of a run one by one: { x, z, yaw (nose heading, away from the lane or along it), kind }.
export function* baysOf(run) {
  const { w } = SIZE[run.kind], yaw = run.kind === ALONG ? atan2(run.dx, run.dz) : atan2(-run.dz * run.side, run.dx * run.side);
  for (let i = 0; i < run.n; i++) yield { x: run.x + run.dx * w * i, z: run.z + run.dz * w * i, yaw, kind: run.kind };
}
