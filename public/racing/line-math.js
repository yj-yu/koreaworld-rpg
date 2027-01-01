// 레이스 줄의 셈: 도로 가운데 줄을 폭 안에서 덜 꺾이게 펴고, 굽은 정도와 차의 힘에서 낼 수 있는 빠르기를 구한다. DOM 없음
//   굽기: scripts/bake-race-lines.mjs, 상대 차: rivals.js, 시험: tests/race-rivals.mjs
const { hypot, max, min, sqrt, abs } = Math;

/** 점 [x, z, r]마다 가운데에서 r m 안으로만 옮기며 이웃과 고르게 편다. r은 남은 옆 여유로 바뀐다 */
export function bend(P, rounds = 400) {
  const n = P.length, o = P.map(p => [p[0], p[1]]), N = P.map((p, i) => { const a = P[max(0, i - 2)], b = P[min(n - 1, i + 2)], L = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; }), d = new Float64Array(n);
  for (let k = 0; k < rounds; k++) for (let i = 1; i < n - 1; i++) {
    // 네 이웃으로 셈한 자리: 두 이웃의 가운데보다 멀리 보아 모서리가 둥글게 남는다
    const a = o[i - 1], b = o[i + 1], c = o[max(0, i - 2)], e = o[min(n - 1, i + 2)], tx = (4 * (a[0] + b[0]) - c[0] - e[0]) / 6, tz = (4 * (a[1] + b[1]) - c[1] - e[1]) / 6;
    d[i] = max(-P[i][2], min(P[i][2], d[i] + .7 * ((tx - o[i][0]) * N[i][0] + (tz - o[i][1]) * N[i][1])));
    o[i][0] = P[i][0] + N[i][0] * d[i]; o[i][1] = P[i][1] + N[i][1] * d[i];
  }
  return o.map((p, i) => [p[0], p[1], max(0, P[i][2] - abs(d[i]))]);
}

/** [x, z, r, ...]를 읽는다: 점, 길이, 굽은 정도(1/m) */
export function readLine(flat) {
  const n = flat.length / 3, X = new Float64Array(n), Z = new Float64Array(n), R = new Float32Array(n), S = new Float64Array(n), K = new Float32Array(n);
  for (let i = 0; i < n; i++) { X[i] = flat[i * 3]; Z[i] = flat[i * 3 + 1]; R[i] = flat[i * 3 + 2]; if (i) S[i] = S[i - 1] + hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]); }
  const raw = i => { const a = max(0, i - 2), b = min(n - 1, i + 2), ux = X[i] - X[a], uz = Z[i] - Z[a], vx = X[b] - X[i], vz = Z[b] - Z[i], U = hypot(ux, uz), V = hypot(vx, vz), W = hypot(X[b] - X[a], Z[b] - Z[a]); return U * V * W ? 2 * (ux * vz - uz * vx) / (U * V * W) : 0; };
  for (let i = 0; i < n; i++) K[i] = (raw(max(0, i - 1)) + 2 * raw(i) + raw(min(n - 1, i + 1))) / 4;
  return { n, X, Z, R, S, K, L: S[n - 1] };
}

/** 줄 위 s m의 자리. o에 { x, z, tx, tz, r, k, i } */
export function at(T, s, o, hint = 0) {
  let i = max(0, min(T.n - 2, hint)); while (i < T.n - 2 && T.S[i + 1] <= s) i++; while (i > 0 && T.S[i] > s) i--;
  const L = T.S[i + 1] - T.S[i] || 1, t = (s - T.S[i]) / L, q = max(0, min(1, t)), side = j => { const a = max(0, j - 1), b = min(T.n - 1, j + 1), l = hypot(T.X[b] - T.X[a], T.Z[b] - T.Z[a]) || 1; return [(T.X[b] - T.X[a]) / l, (T.Z[b] - T.Z[a]) / l]; };
  const [ax, az] = side(i), [bx, bz] = side(i + 1), tx = ax + (bx - ax) * q, tz = az + (bz - az) * q, l = hypot(tx, tz) || 1;
  o.x = T.X[i] + (T.X[i + 1] - T.X[i]) * t; o.z = T.Z[i] + (T.Z[i + 1] - T.Z[i]) * t; o.tx = tx / l; o.tz = tz / l; o.r = T.R[i] + (T.R[i + 1] - T.R[i]) * q; o.k = T.K[i] + (T.K[i + 1] - T.K[i]) * q; o.i = i;
  return o;
}

/** 가장 가까운 줄 위의 자리 s. from 뒤로 12점, 앞으로 ahead점까지만 본다 */
export function project(T, x, z, from = 0, ahead = 40) {
  let best = 0, bd = Infinity; const a = max(0, from - 12), b = min(T.n - 2, from + ahead);
  for (let i = a; i <= b; i++) { const dx = T.X[i + 1] - T.X[i], dz = T.Z[i + 1] - T.Z[i], L = dx * dx + dz * dz || 1, t = max(0, min(1, ((x - T.X[i]) * dx + (z - T.Z[i]) * dz) / L)), d = hypot(T.X[i] + dx * t - x, T.Z[i] + dz * t - z); if (d < bd) { bd = d; best = i + t; } }
  const i = Math.floor(best), t = best - i; return { s: T.S[i] + (T.S[min(T.n - 1, i + 1)] - T.S[i]) * t, i, d: bd };
}

/** 점마다 낼 수 있는 빠르기(m/s): 굽은 데의 옆 힘, 앞서 줄이는 제동 */
export function paces(T, { lat, brake, top }) {
  const V = new Float32Array(T.n);
  for (let i = 0; i < T.n; i++) V[i] = min(top, sqrt(lat / max(1e-4, abs(T.K[i]))));
  for (let i = T.n - 2; i >= 0; i--) { // 옆으로 버티는 데 쓰고 남은 힘으로만 줄인다
    const w = V[i + 1], side = min(1, w * w * abs(T.K[i + 1]) / lat); V[i] = min(V[i], sqrt(w * w + 2 * brake * max(.25, sqrt(1 - side * side)) * (T.S[i + 1] - T.S[i])));
  }
  return V;
}

/** 코스 지도 그림의 크기(고르는 화면의 단위). 화면 상자의 가로세로 비가 달라도 빈자리가 없게 640 x 280보다 넓다 */
export const MAP = { w: 1400, h: 440 };
/** 길이 640 x 280 안에 여백을 두고 들어오는 배율과 가운데 */
export function frame(P) {
  const xs = P.map(p => p[0]), zs = P.map(p => p[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...zs), d = Math.max(...zs);
  return { x: (a + b) / 2, z: (c + d) / 2, scale: Math.min(544 / (b - a || 1), 200 / (d - c || 1)) };
}
