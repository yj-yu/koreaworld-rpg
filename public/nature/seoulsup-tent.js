// The stage of the family lawn (가족마당무대) in Seoul Forest: a white membrane with two peaks over a low stone stage at the west end of the lawn.
//   Place and plan: OpenStreetMap (ODbL), the outline that stood here as a plain house: 32 by 17 m, the hollow side to the lawn, its six corners are the
//   corners of the cloth. Build: photographs mediahub.seoul.go.kr 2019350 (film night, September 2026) and the guide map of the park, compared by eye.
//   ESTIMATES: every height (peaks 8.2 m, front corners 5.2 m, tips 3 m), curve of the cloth, masts, lattice legs, stage 0.9 m high with its steps.
import { tint } from './kit.js';
/** middle and turn; +u looks over the lawn. half: reach of the cloth across */
export const TENT = { x: 5368, z: 2339.7, yaw: -.333, half: 16.1, deck: .9, u0: -1.6, u1: 4.4, w: 6.4 };
const { sin, cos, PI, hypot } = Math, CLOTH = [.88, .88, .86], INSIDE = [.77, .76, .71], STEEL = [.80, .81, .82], ROCK = [.50, .48, .45], FLOOR = [.60, .59, .57], CONCRETE = [.60, .59, .57];
const PEAK = [-.8, 8.2, 5.8];
// one half of the cloth, round its peak: [u, height, v]. The last side is the valley between the two peaks
const RIM = [[4.4, 5.5, 0], [7.3, 5.2, 10.3], [-2.3, 3, 16.1], [-7.6, 3.6, 10.6], [-8.9, 4.5, 0]];
/** the cloth, seen from above and from below. n: pieces to a side, m: rings from peak to rim, up: lifted by so much */
export function cloth(S, n, m, up = 0) {
  const B = []; RIM.forEach((a, i) => { const b = RIM[(i + 1) % RIM.length], valley = i === RIM.length - 1; for (let k = 0; k < n; k++) { const t = k / n, bow = 4 * t * (1 - t); B.push([a[0] + (b[0] - a[0]) * t + (valley ? 0 : (PEAK[0] - (a[0] + b[0]) / 2) * .1 * bow), a[1] + (b[1] - a[1]) * t - (valley ? -.35 : .3) * bow, a[2] + (b[2] - a[2]) * t + (valley ? 0 : (PEAK[2] - (a[2] + b[2]) / 2) * .1 * bow)]); } });
  const N = B.length, G = Array.from({ length: m + 1 }, (_, r) => B.map(b => { const t = .05 + .95 * r / m; return [PEAK[0] + (b[0] - PEAK[0]) * t, b[1] + (PEAK[1] - b[1]) * (1 - t) ** 1.9 + up, PEAK[2] + (b[2] - PEAK[2]) * t]; }));
  const W = G.map(r => r.map(() => [0, 0, 0])), add = (a, b, c) => { const [p, q, s] = [a, b, c].map(([i, j]) => G[i][j]), x = q.map((v, i) => v - p[i]), y = s.map((v, i) => v - p[i]), o = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; for (const [i, j] of [a, b, c]) for (let k = 0; k < 3; k++) W[i][j][k] += o[k]; };
  const F = []; for (let r = 0; r < m; r++) for (let j = 0; j < N; j++) { const k = (j + 1) % N; F.push([[r, j], [r, k], [r + 1, k], [r + 1, j]]); add([r, j], [r, k], [r + 1, k]); add([r, j], [r + 1, k], [r + 1, j]); }
  const sign = W[1][0][1] < 0 ? -1 : 1; W.forEach((R, r) => R.forEach((v, j) => { if (G[r][j][2] < .01) v[2] = 0; const l = sign * hypot(...v) || 1; for (let k = 0; k < 3; k++) v[k] /= l; }));
  for (const e of [1, -1]) {
    const f = v => [v[0], v[1], v[2] * e], put = (L, col, k) => S.quad(...L.map(([i, j]) => f(G[i][j])), col, L.map(([i, j]) => f(W[i][j]).map(v => v * k)));
    for (const q of F) { const L = sign * e > 0 ? q : [q[3], q[2], q[1], q[0]]; put(L, CLOTH, 1); put([...L].reverse(), INSIDE, -1); }
    const c = [PEAK[0], PEAK[1] + up - .1, PEAK[2] * e]; S.bar(c, [c[0], c[1] + .28, c[2]], .52, .2, 8, STEEL, 1);
  }
  return S;
}
// lattice girder from a to b: three tubes, and in the near part the zigzag between them
function girder(F, N, a, b, w, n) {
  const at = (t, k) => { const g = k * 2 * PI / 3 + PI / 2, s = w * (t < .01 || t > .99 ? .25 : 1); return [a[0] + (b[0] - a[0]) * t + cos(g) * s, a[1] + (b[1] - a[1]) * t + sin(g) * s, a[2] + (b[2] - a[2]) * t]; };
  for (let k = 0; k < 3; k++) { for (const [s, t] of [[0, .12], [.12, .88], [.88, 1]]) F.bar(at(s, k), at(t, k), .045, .045, 4, STEEL); for (let i = 0; i < n; i++) N.bar(at(.12 + .76 * i / n, k), at(.12 + .76 * (i + 1) / n, (k + 1) % 3), .018, .018, 3, STEEL); }
}
export function* tent(s, env, out) {
  const { far: F, near: N, solid, path } = out, c = cos(s.yaw), d = sin(s.yaw), W = (u, v) => [s.x + c * u + d * v, s.z - d * u + c * v], y = env.H(s.x, s.z), T = TENT, g = (u, v) => env.H(...W(u, v)) - y;
  F.at(s.x, y, s.z, s.yaw); N.at(s.x, y, s.z, s.yaw); cloth(F, 4, 5); yield;
  F.box((T.u0 + T.u1) / 2, -.8, 0, T.u1 - T.u0, .8 + T.deck, T.w * 2, ROCK, { top: FLOOR });
  for (let i = 0; i < 26; i++) N.box(T.u1 + .02, .04 + (i & 1) * .42, -T.w + (i + .5) * T.w * 2 / 26, .05, .38, .92, tint(ROCK, .86 + (i * 7 % 5) * .07)); // courses of rough stone
  for (let i = 0; i < 4; i++) F.box(T.u1 + .2 + i * .36, -.3, 0, .36, .3 + T.deck * (4 - i) / 5, 2.4, tint(CONCRETE, 1 - i * .02)); yield;
  for (const e of [-1, 1]) {
    girder(F, N, [2.4, g(2.4, e * 10.6), e * 10.6], [PEAK[0], PEAK[1] - .5, PEAK[2] * e], .28, 9); girder(F, N, [-2.3, 2.75, e * 15.9], [1.6, 4.75, e * 10], .2, 6); yield;
    const foot = [6.6, g(6.6, e * 9.4), e * 9.4], head = [8.3, 7.4, e * 11.4]; F.bar(foot, head, .13, .1, 7, STEEL, 1); N.bar(head, [7.3, 5.2, e * 10.3], .02, .02, 3, STEEL); N.bar(head, [12, g(12, e * 14.6), e * 14.6], .015, .015, 3, STEEL); N.bar(head, [PEAK[0], PEAK[1] - .1, PEAK[2] * e], .012, .012, 3, STEEL);
    F.box(-2.3, -.5, e * 16.1, 2.2, 3.4, .5, CONCRETE); N.box(2.4, -.4, e * 10.6, 1, .6, 1, CONCRETE); N.box(6.6, -.4, e * 9.4, .7, .55, .7, CONCRETE);
    solid(...W(2.4, e * 10.6), .5, y + 4); solid(...W(6.6, e * 9.4), .3, y + 5); for (const u of [-3, -2.3, -1.6]) solid(...W(u, e * 16.1), .4, y + 2.9);
  }
  path(...W(T.u0, 0), y, s.yaw, [[0, T.deck], [T.u1 - T.u0, T.deck]], T.w); path(...W(T.u1, 0), y, s.yaw, [[0, T.deck], [1.6, 0]], 1.2);
}
