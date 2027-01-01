// Saeyeongyo, Seogwipo: a footbridge from the harbour breakwater to Saeseom,
// 169 m long and 4 to 7 m wide, cable stayed from one steel pylon (published).
// From the aerial view: bearing, red deck, the round plaza and the breakwater
// beside it, the red platform under the pylon, a pylon whose two ribs stand on
// either side of the walk with rungs between, and stays on the western edge.
// Heights and the outline of the sail are estimated. Pivot: foot of the pylon.
// X runs along the bridge to the island; the sea is y = S; +Z looks south-west.
import { BOTH, GLOW, HUE, addBox, addQuad, addStrut, addTri, finishModel, jitter, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(169, [.45, .58, .72]), id = 'seogwipo-saeyeongyo-bridge', S = 3, A = -109, Z = 81, mix = (a, c, t) => a + (c - a) * t;
const white = 0xccd0ce, steel = 0x8e979b, conc = 0x9f9c93, lamp = 0xa9c4d3, red = 0x8c4b40, redPale = 0x8f655a, cobble = 0x7a7671, crust = 0x6a6358;
const D = x => S + 8.2 - (x > 0 ? 2.1 * (x / Z) ** 2 : 5.1 * (x / A) ** 1.6), H = x => x > 0 ? 3.5 - 1.6 * (x / Z) ** 1.1 : 3.5 - 1.1 * (x / A);
const out = (p, q, r, s, c, hex, k = 0) => { const u = q.map((v, i) => v - p[i]), v = r.map((w, i) => w - p[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = p.map((w, i) => (w + r[i]) / 2 - c[i]);
  n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0 ? addQuad(b, s, r, q, p, hex, k) : addQuad(b, p, q, r, s, hex, k); };
// A bar of rectangular section swept through points [x, y, z, half x, half z].
const sweep = (pts, hex) => { const R = pts.map(([x, y, z, a, c]) => [[x - a, y, z - c], [x + a, y, z - c], [x + a, y, z + c], [x - a, y, z + c]]);
  for (let i = 1; i < pts.length; i++) { const m = pts[i].slice(0, 3).map((v, k) => (v + pts[i - 1][k]) / 2); for (let k = 0; k < 4; k++) out(R[i - 1][k], R[i][k], R[i][(k + 1) % 4], R[i - 1][(k + 1) % 4], m, shade(hex, k % 2 ? .9 : 1)); } out(...R.at(-1), pts.at(-2).slice(0, 3), hex); };
// Flat slab with sides: outline [x, z], top y or a function of x, foot y.
const slab = (P, top, foot, hex, side = shade(conc, .8)) => { const y = typeof top === 'function' ? top : () => top, c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]); P.forEach((p, i) => { const q = P[(i + 1) % P.length], u = [p[0], y(p[0]), p[1]], v = [q[0], y(q[0]), q[1]], o = [c[0], y(c[0]), c[1]], n = (u[2] - o[2]) * (v[0] - o[0]) - (u[0] - o[0]) * (v[2] - o[2]); addTri(b, ...(n > 0 ? [o, u, v] : [o, v, u]), hex); out([p[0], foot, p[1]], [q[0], foot, q[1]], v, u, [c[0], S, c[1]], side); }); };

// Breakwater: round plaza, cobbled walk with a parapet, rubble to the open sea,
// red promenade on the harbour side and platforms at the foot of the pylon.
const Q = S + 2.9, quay = x => x > -112 ? Q : Math.min(S + 4.1, Q + 1.2 * (-112 - x) / 14);
for (let i = 0; i < 16; i++) { const x0 = -148 + i * 11, x1 = x0 + 11; if (x0 > 26) break; const e = Math.min(x1, 28);
  for (const [z0, z1, hex] of [[2, 8, cobble], [8, 14, shade(cobble, 1.07)]]) out([x0, quay(x0), z0], [e, quay(e), z0], [e, quay(e), z1], [x0, quay(x0), z1], [0, -99, 0], jitter(b, x0 > -6 ? redPale : hex, .05));
  addBox(b, x0, e, Q - .3, quay(x0) + 1, 14, 14.8, jitter(b, conc, .05), 0);
  for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) { const w = (e - x0) / 3, a = x0 + k * w, wob = (x, t, m) => t && t < 1 ? Math.sin(Math.round(x * 10) * 1.37 + t * 31) * m : 0, R = (x, t) => [x, mix(quay(x) + .7, 0, t) + wob(x, t, .45), 14.8 + 11 * t + wob(x + 5, t, .8)]; out(R(a, j / 3), R(a + w, j / 3), R(a + w, (j + 1) / 3), R(a, (j + 1) / 3), [a, -30, 0], jitter(b, crust, .3)); } }
slab([[27.5, 2], [28, 25.5], [24, 25.5], [24, 2]], Q - .02, 0, crust, crust); slab([[27, 3.5], [60, 5], [62, 8.5], [60, 12], [27, 13.5]], S + 1.7, 0, 0x716d66, 0x625e58);
for (const [p, q] of [[[-148, -4], [-126, -6.3]], [[-126, -6.3], [-109, -8]], [[-109, -8], [-66, -10]], [[-66, -10], [-36, -7.6]], [[-36, -7.6], [-4, -4.4]]]) { const m = [(p[0] + q[0]) / 2, S, 3]; out([p[0], quay(p[0]), p[1]], [q[0], quay(q[0]), q[1]], [q[0], quay(q[0]), 2], [p[0], quay(p[0]), 2], [m[0], -99, 0], jitter(b, p[0] < -120 ? cobble : redPale, .04)); out([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], quay(q[0]), q[1]], [p[0], quay(p[0]), p[1]], m, shade(conc, .8)); }
slab([[-5, -4], [-3.2, -9], [3.3, -21.2], [14.4, -20.2], [20, -5.6], [20, 3], [-5, 3]], Q - .01, 0, shade(red, .95));
{ const c = [-141, -8.2], n = 24, y = S + 4.15, P = (i, r) => { const a = i / n * 6.28319; return [c[0] + Math.cos(a) * r, y, c[1] + Math.sin(a) * r]; };
  for (let i = 0; i < n; i++) { for (const [r0, r1, h] of [[5.2, 11, 0x8d8478], [11.3, 16.6, 0x7c746b]]) addQuad(b, P(i + .96, r0), P(i + .04, r0), P(i + .04, r1), P(i + .96, r1), jitter(b, h, .06)); const lo = v => [v[0], v[1] - .04, v[2]], ft = v => [v[0], 0, v[2]]; addTri(b, lo(P(i + 1, 0)), lo(P(i + 1, 17)), lo(P(i, 17)), 0xb0a798); addQuad(b, ft(P(i + 1, 17)), ft(P(i, 17)), lo(P(i, 17)), lo(P(i + 1, 17)), shade(conc, .8)); }
  for (let i = 14; i < 26; i++) { const p = P(i, 16.7), q = P(i + 1, 16.7); addStrut(b, p, [p[0], y + 1.1, p[2]], .07, steel, 0); addStrut(b, [p[0], y + 1.1, p[2]], [q[0], y + 1.1, q[2]], .05, steel, 0); } }

// Deck: steel box with sloping webs, red walk, white edge beams, kerb light.
const N = 20, X = i => mix(A, Z, i / N);
for (let i = 0; i < N; i++) {
  const x0 = X(i), x1 = X(i + 1), m = [(x0 + x1) / 2, D((x0 + x1) / 2) - .5, 0], p = (x, w, d) => [x, D(x) + d, w];
  for (let k = 0; k < 2; k++) { const a = mix(x0, x1, k / 2), e = mix(x0, x1, (k + 1) / 2); out(p(a, -H(a) + .25, 0), p(e, -H(e) + .25, 0), p(e, H(e) - .25, 0), p(a, H(a) - .25, 0), m, jitter(b, red, .04)); }
  for (const s of BOTH) {
    out(p(x0, s * (H(x0) - .27), .12), p(x1, s * (H(x1) - .27), .12), p(x1, s * H(x1), .12), p(x0, s * H(x0), .12), m, white);
    out(p(x0, s * H(x0), -.05), p(x1, s * H(x1), -.05), p(x1, s * H(x1), .12), p(x0, s * H(x0), .12), m, lamp, GLOW);
    out(p(x0, s * H(x0), -.45), p(x1, s * H(x1), -.45), p(x1, s * H(x1), -.05), p(x0, s * H(x0), -.05), m, white);
    if (x1 > -88) out(p(x0, s * H(x0) * .55, -1.35), p(x1, s * H(x1) * .55, -1.35), p(x1, s * H(x1), -.45), p(x0, s * H(x0), -.45), m, shade(steel, 1.05));
    else out([x0, Q - .1, s * H(x0)], [x1, Q - .1, s * H(x1)], p(x1, s * H(x1), -.45), p(x0, s * H(x0), -.45), m, HUE.basaltLight); }
  if (x1 > -88) out(p(x0, -H(x0) * .55, -1.35), p(x1, -H(x1) * .55, -1.35), p(x1, H(x1) * .55, -1.35), p(x0, H(x0) * .55, -1.35), [m[0], m[1] + 1, 0], shade(steel, .9));
}
addBox(b, -90.6, -88.6, Q - .1, D(-90) - .5, -2.6, 2.6, conc, 0); addBox(b, Z - .4, Z + 3, 0, D(Z) - .02, -2.6, 2.6, conc, 0);
for (const s of BOTH) { const z = (x, d) => s * (H(x) - .1 + d), n = 44;
  for (let i = 0; i <= n; i++) { const x = mix(A + .2, Z - .2, i / n); addStrut(b, [x, D(x) + .1, z(x, 0)], [x, D(x) + 1.25, z(x, .16)], .04, steel, 0); }
  for (let i = 0; i < N; i++) for (const [h, r, d] of [[1.25, .055, .16], [.68, .025, .08]]) addStrut(b, [X(i), D(X(i)) + h, z(X(i), d)], [X(i + 1), D(X(i + 1)) + h, z(X(i + 1), d)], r, h > 1 ? white : steel, 0); }

// Pylon: a straight mast on the western edge, a swelling rib on the other side,
// rungs from head height upwards; the walk passes between the two feet.
const Y = D(0), T = Y + 45, n = 18, y = t => mix(Q - .1, T, t);
const luff = t => [-1.8 * t, y(t), 4.7 - 3 * t ** 1.4], leech = t => [-1.8 * t - 2.6 * Math.sin(Math.PI * t), y(t), mix(-4.7, 1.7, t ** 1.8) - 4.6 * Math.sin(Math.PI * t ** .8)];
for (const [f, a0, a1] of [[luff, .85, .28], [leech, .75, .25]]) { sweep(Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [...f(t), mix(a0, a1, t), mix(a0 * .8, a1 * .8, t)]; }), white);
  for (let i = 3; i < n; i++) { const t = i / n, e = (i + 1) / n, s = f === luff ? 1 : -1, P = (v, k) => { const p = f(v); return [p[0] + k * .14, p[1], p[2] + s * (mix(a0 * .8, a1 * .8, v) + .02)]; }, q = [P(t, -1), P(t, 1), P(e, 1), P(e, -1)]; addQuad(b, ...(s > 0 ? q : q.reverse()), lamp, GLOW); } }
for (let i = 0; i < 20; i++) { const t = .27 + i * .035; addStrut(b, luff(t), leech(t), .17, 0xb7c3c6, 0); } addStrut(b, luff(1), [-1.8, T + 1.4, 1.7], .06, steel, 0);
for (const z of [-4.7, 4.7]) addBox(b, -1.7, 1.7, 0, Q + .9, z - 1.5, z + 1.5, conc, 0);
for (const [x, t] of [[-15, .36], [-25, .5], [-34.6, .64], [-43.4, .77], [-54.6, .9], [15, .34], [25, .46], [35, .58], [44, .7], [54, .81], [65, .92]]) { const p = luff(t), q = [x, D(x) + .5, H(x) + .2]; addStrut(b, p, q, .075, 0xd8dbd8, 0); addStrut(b, q, q.map((v, i) => mix(v, p[i], .05)), .13, steel, 0); addBox(b, x - .4, x + .4, D(x) - .4, D(x) + .5, H(x) - .02, H(x) + .42, white, 0); }

// Island landing, and the name stone at the harbour end.
for (let i = 0; i < 3; i++) { const at = (t, s, u) => { const x = mix(Z + 3, 96, t); return [x, mix(0, mix(D(Z), S + 7.2, t), u), s * mix(2.2, 3.4, t)]; }, t = i / 3, e = (i + 1) / 3, m = [90, 0, 0]; out(at(t, -1, 1), at(e, -1, 1), at(e, 1, 1), at(t, 1, 1), m, jitter(b, 0x8a7a68, .06)); for (const s of BOTH) out(at(t, s, 0), at(e, s, 0), at(e, s, 1), at(t, s, 1), m, jitter(b, HUE.basaltLight, .1)); if (i === 2) out(at(1, -1, 0), at(1, 1, 0), at(1, 1, 1), at(1, -1, 1), m, HUE.basaltLight); }
addBox(b, -113.4, -112.6, Q - .2, Q + .9, 3.2, 7.8, HUE.basalt, 0); addBox(b, -113.3, -112.7, Q + .9, Q + 2.6, 3.5, 7.5, 0xa39e93, 0); signText(b, wallFrame('left', 113.3), '새연교', 5.5, Q + 1.25, .95, { d: .02, hex: 0x35332f, bucket: 0 });
await finishModel(b, id, { quantum: .005, fine: .35 });
