// A closed track as numbers: stations every few metres along its middle, with length, heading and bend. Pure sums, shared by the bake and the game.
//   s: metres along the middle from the start line, in driving order. side: metres across, + to the left of the driver.
const { PI, abs, ceil, cos, floor, hypot, max, min, sin, sqrt } = Math;

export const wrap = (s, L) => ((s % L) + L) % L;

/** points [[x, z] ...] of a closed line, the first not repeated. heading: turn round the vertical of what looks along the track */
export function createLoop(points) {
  const n = points.length;
  const X = Float64Array.from(points, p => p[0]);
  const Z = Float64Array.from(points, p => p[1]);
  const S = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) S[i + 1] = S[i] + hypot(X[(i + 1) % n] - X[i], Z[(i + 1) % n] - Z[i]);
  const TX = new Float64Array(n);
  const TZ = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i + n - 1) % n, (i + 1) % n];
    const l = hypot(X[b] - X[a], Z[b] - Z[a]) || 1;
    TX[i] = (X[b] - X[a]) / l;
    TZ[i] = (Z[b] - Z[a]) / l;
  }
  return { n, X, Z, S, TX, TZ, K: bends(X, Z), L: S[n], step: S[n] / n };
}

/** Bend of a closed line at each point in 1/m, + where it turns left (seen from above with x to the east and z to the south). From five points, then smoothed once */
export function bends(X, Z) {
  const n = X.length;
  const raw = Float64Array.from({ length: n }, (_, i) => {
    const [a, b] = [(i + n - 2) % n, (i + 2) % n];
    const [ux, uz, vx, vz] = [X[i] - X[a], Z[i] - Z[a], X[b] - X[i], Z[b] - Z[i]];
    const all = hypot(ux, uz) * hypot(vx, vz) * hypot(X[b] - X[a], Z[b] - Z[a]);
    return all ? 2 * (uz * vx - ux * vz) / all : 0;
  });
  return Float64Array.from(raw, (v, i) => (raw[(i + n - 1) % n] + 2 * v + raw[(i + 1) % n]) / 4);
}

/** Place at s metres, side metres to the left: writes x, z, tx, tz, k, i, t into out. Works for any s and never makes an object */
export function placeAt(T, s, side, out) {
  const d = wrap(s, T.L);
  let i = min(T.n - 1, floor(d / T.step));
  while (i > 0 && T.S[i] > d) i--;
  while (i < T.n - 1 && T.S[i + 1] <= d) i++;
  const j = (i + 1) % T.n;
  const t = (d - T.S[i]) / (T.S[i + 1] - T.S[i]);
  let tx = T.TX[i] + (T.TX[j] - T.TX[i]) * t;
  let tz = T.TZ[i] + (T.TZ[j] - T.TZ[i]) * t;
  const l = sqrt(tx * tx + tz * tz) || 1;
  tx /= l;
  tz /= l;
  out.x = T.X[i] + (T.X[j] - T.X[i]) * t + tz * side;
  out.z = T.Z[i] + (T.Z[j] - T.Z[i]) * t - tx * side;
  out.tx = tx;
  out.tz = tz;
  out.k = T.K[i] + (T.K[j] - T.K[i]) * t;
  out.i = i;
  out.t = t;
  return out;
}

/** Nearest place on the track: { s, side, far } */
export function nearestOn(T, x, z) {
  let [best, s, side] = [Infinity, 0, 0];
  for (let i = 0; i < T.n; i++) {
    const j = (i + 1) % T.n;
    const [dx, dz] = [T.X[j] - T.X[i], T.Z[j] - T.Z[i]];
    const t = max(0, min(1, ((x - T.X[i]) * dx + (z - T.Z[i]) * dz) / (dx * dx + dz * dz)));
    const [ex, ez] = [x - T.X[i] - dx * t, z - T.Z[i] - dz * t];
    const d = ex * ex + ez * ez;
    if (d < best) { best = d; s = T.S[i] + (T.S[i + 1] - T.S[i]) * t; side = ex * dz - ez * dx; }
  }
  return { s, side: side < 0 ? -sqrt(best) : sqrt(best), far: sqrt(best) };
}

/** Corners: stretches that bend one way by at least `least` radians, tighter than 1/`wide` metres: [{ from, to, apex, turn }] by station, turn + to the left */
export function corners(T, { wide = 260, least = .3 } = {}) {
  const out = [];
  const sign = i => (abs(T.K[i % T.n]) < 1 / wide ? 0 : T.K[i % T.n] > 0 ? 1 : -1);
  let first = 0;
  while (first < T.n && sign(first)) first++; // begin on a straight, so that no corner is cut in two
  for (let q = first; q < first + T.n;) {
    const way = sign(q);
    if (!way) { q++; continue; }
    let [e, turn, apex] = [q, 0, q];
    while (e < first + T.n && sign(e) === way) {
      turn += T.K[e % T.n] * T.step;
      if (abs(T.K[e % T.n]) > abs(T.K[apex % T.n])) apex = e;
      e++;
    }
    if (abs(turn) >= least) out.push({ from: q % T.n, to: (e - 1) % T.n, apex: apex % T.n, turn });
    q = e;
  }
  return out.sort((a, b) => a.from - b.from);
}

/** The same closed line with points every `step` metres at most, rounded through its points (centripetal Catmull-Rom) */
export function even(points, step) {
  const n = points.length;
  const fine = [];
  for (let i = 0; i < n; i++) {
    const P = [-1, 0, 1, 2].map(k => points[(i + k + n) % n]);
    const gap = k => max(1e-3, sqrt(hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1])));
    const t = [0, gap(0), 0, 0];
    t[2] = t[1] + gap(1);
    t[3] = t[2] + gap(2);
    const m = max(1, ceil(hypot(P[2][0] - P[1][0], P[2][1] - P[1][1])));
    const mix = (a, b, ta, tb, u) => [0, 1].map(k => (a[k] * (tb - u) + b[k] * (u - ta)) / (tb - ta));
    for (let q = 0; q < m; q++) {
      const u = t[1] + (t[2] - t[1]) * q / m;
      const [a, b, c] = [0, 1, 2].map(k => mix(P[k], P[k + 1], t[k], t[k + 1], u));
      fine.push(mix(mix(a, b, t[0], t[2], u), mix(b, c, t[1], t[3], u), t[1], t[2], u));
    }
  }
  const F = createLoop(fine);
  const count = ceil(F.L / step);
  const o = {};
  return Array.from({ length: count }, (_, i) => { placeAt(F, i * F.L / count, 0, o); return [o.x, o.z]; });
}

/** Turn round the vertical (three.js) for something whose z looks along tx, tz */
export const yawOf = (tx, tz) => Math.atan2(tx, tz);
export const spun = (x, z, yaw) => [x * cos(yaw) + z * sin(yaw), z * cos(yaw) - x * sin(yaw)];
export const TURN = 2 * PI;
