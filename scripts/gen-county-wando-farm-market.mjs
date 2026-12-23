// Wando Traditional Market, Wando-eup: a two storey shop block with a brown flat roof, wrapped on three sides by white membrane vaults.
// Plan: the mapped block (42 x 16.5 m) and the aerial view: a 26 m wide vault along the south-west lane that turns the south corner in an arc
// and comes back over the south-east end, and a narrow vault over the north-west end. Letters blue on white as on the market's own car park.
// Heights, columns, pitches and shop fronts are estimates. Real ground is y = 2.2 at the pivot and follows the terrain.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, jitter, panel, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(341, [.72, .62, .46]), id = 'county-wando-farm-market';
const gx = [-45, -35, -25, -15, -5, 5, 15, 25, 35], gz = [-15, -5, 5, 15, 25, 35];
const gh = [[-.3, -.2, .2, .5, .9, 1.2, 1.6, 2.1, 2.9], [-.3, -.4, -.4, 0, .3, .4, .6, 1.6, 2.7], [-.8, -.9, -.9, -.5, -.4, -.5, -.3, .8, 2.3], [-1.1, -1.2, -1.3, -1.2, -1.3, -1.3, -.9, .2, 1.9], [-1.1, -1.2, -1.3, -1.5, -1.8, -1.7, -1.2, -.1, 1.7], [-1, -.8, -1, -1.3, -1.5, -1.3, -.7, .3, 2.3]];
const cell = (g, v) => { let i = 0; while (i < g.length - 2 && v > g[i + 1]) i++; return [i, Math.max(0, Math.min(1, (v - g[i]) / (g[i + 1] - g[i])))]; }, mix = (p, q, k) => p + (q - p) * k;
const G = (x, z) => { const [i, s] = cell(gx, x), [j, t] = cell(gz, z); return 2.2 + mix(mix(gh[j][i], gh[j][i + 1], s), mix(gh[j + 1][i], gh[j + 1][i + 1], s), t); };
const white = 0xe4e4df, under = 0xd3d4cf, steel = 0xb9bdbd, blue = 0x2f5f9e, wall = 0xc4bdac, dark = 0x3d474a, S = 8.3;
const both = (q, hex, h2 = hex) => { addQuad(b, ...q, hex); addQuad(b, ...q.slice().reverse().map(v => [v[0], v[1] - .03, v[2]]), h2); };

// A vault is a list of ribs: inner foot, outer foot, spring and rise.
const ribs = []; for (let i = 0; i <= 8; i++) { const x = -43.2 + i * 6.59; ribs.push([[x, 8.5], [x, 34.5]]); }
for (let i = 1; i <= 4; i++) { const a = i * Math.PI / 8, r = 26 - i; ribs.push([[9.52, 8.5], [9.52 + Math.sin(a) * r, 8.5 + Math.cos(a) * r]]); }
for (let i = 1; i <= 3; i++) ribs.push([[9.52, 8.5 - i * 5.95], [31.5, 8.5 - i * 5.95]]);
const small = [0, 1, 2, 3].map(i => [[-19.4, 13.4 - i * 7.55], [-30.4, 13.4 - i * 7.55]]).map(([p, q]) => [q, p]).reverse();
function vault(R, rise, K, flip) {
  const P = (i, k, o = 0) => { const [p, q] = R[i], a = Math.PI * k / K, t = (1 - Math.cos(a)) / 2, l = Math.hypot(q[0] - p[0], q[1] - p[1]), h = rise * (l < 23 ? .93 : 1); return [mix(p[0], q[0], t) - (q[0] - p[0]) / l * Math.cos(a) * o, S + Math.sin(a) * (h + o), mix(p[1], q[1], t) - (q[1] - p[1]) / l * Math.cos(a) * o]; };
  const quad = (q, hex) => addQuad(b, ...(flip ? q.slice().reverse() : q), hex);
  for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < K; k++) { // fabric swells between the ribs
    const m = kk => { const u = P(i, kk, .42), v = P(i + 1, kk, .42); return u.map((c, e) => (c + v[e]) / 2); }, c = jitter(b, white, .015);
    quad([P(i, k), P(i, k + 1), m(k + 1), m(k)], c); quad([m(k), m(k + 1), P(i + 1, k + 1), P(i + 1, k)], c); quad([P(i + 1, k, -.03), P(i + 1, k + 1, -.03), P(i, k + 1, -.03), P(i, k, -.03)], under);
  }
  R.forEach(([p, q], i) => { const end = i === 0 || i === R.length - 1, l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l * .13, -(q[0] - p[0]) / l * .13], sh = (v, e) => [v[0] + n[0] * e, v[1], v[2] + n[1] * e];
    for (let k = 0; k < K; k++) { const o = end ? .3 : -.04, d = end ? .55 : .34, A = P(i, k, o), B = P(i, k + 1, o), C = P(i, k + 1, o - d), D = P(i, k, o - d); for (const e of BOTH) both(e > 0 ? [sh(D, end), sh(C, end), sh(B, 1), sh(A, 1)] : [sh(C, -end), sh(D, -end), sh(A, -1), sh(B, -1)], end ? 0xdddeda : steel); if (end) both([sh(A, 1), sh(B, 1), sh(B, -1), sh(A, -1)], 0xdddeda); } });
}
vault(ribs, 5.1, 10, false); vault(small, 2.7, 6, true);
// Eaves: a tube, a short white valance, trusses and columns at each rib.
const line = (pts, inner) => pts.forEach((p, i) => { const g = G(p[0], p[1]); if (!inner || Math.abs(p[0]) > 21 || p[1] > 8.4) addPolyFrustum(b, { cx: p[0], cz: p[1], y0: g - .4, y1: S, r0: .21, r1: .21, sides: 8, hex: 0xd9dad6, capTop: false }); addPolyFrustum(b, { cx: p[0], cz: p[1], y0: g - .4, y1: g + .55, r0: .36, r1: .32, sides: 6, hex: 0x908a7f });
  const q = pts[i + 1]; if (!q || Math.hypot(q[0] - p[0], q[1] - p[1]) < .5) return; addStrut(b, [p[0], S, p[1]], [q[0], S, q[1]], .12, steel); both([[p[0], S - .75, p[1]], [q[0], S - .75, q[1]], [q[0], S, q[1]], [p[0], S, p[1]]], inner ? 0x8fa3ad : white, under); });
line(ribs.map(r => r[1]), false); line(ribs.slice(0, 9).map(r => [r[0][0], r[0][1]]), true); line(ribs.slice(12).map(r => r[0]), true); line(small.slice(0, 3).map(r => r[0]), true); line(small.slice(0, 3).map(r => r[1]), true);

// Floor of the hall: asphalt on the slope with yellow pitch lines.
const tile = (x0, x1, z0, z1, hex, up) => { const P = (x, z) => [x, G(x, z) + up, z]; addQuad(b, P(x0, z1), P(x1, z1), P(x1, z0), P(x0, z0), hex); };
for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) tile(-43 + i * 8.7, -43 + (i + 1) * 8.7, 8.3 + j * 8.6, 8.3 + (j + 1) * 8.6, jitter(b, 0x646566, .05), .07);
for (const [x0, x1, z0, z1] of [[9.2, 21, 8.3, 17], [21, 31, 8.3, 17], [9.2, 20, 17, 30], [21.2, 31.2, -9, 0], [21.2, 31.2, 0, 8.3], [-30.4, -21.2, -9, 0], [-30.4, -21.2, 0, 8.3]]) tile(x0, x1, z0, z1, jitter(b, 0x646566, .05), .07);
for (const z of [14.6, 19.6, 24.6, 29.6]) for (let i = 0; i < 5; i++) tile(-40 + i * 9.6, -30.4 + i * 9.6, z, z + .12, 0xb99a3c, .085);

// The shop block.
const X = 21, Z = 8.2, F = 2.35, T1 = F + 3.3, T = 9.0;
addBox(b, -X, X, 0, T, -Z, Z, wall); addBox(b, -X + .3, X - .3, T, T + .03, -Z + .3, Z - .3, 0x7c6450);
for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) addQuad(b, [-17.5 + i * 3.8, T + .05, -2.6 + j * 4.9], [-13.8 + i * 3.8, T + .05, -2.6 + j * 4.9], [-13.8 + i * 3.8, T + .05, -7.4 + j * 4.9], [-17.5 + i * 3.8, T + .05, -7.4 + j * 4.9], jitter(b, 0x82694f, .06));
for (const e of BOTH) { addBox(b, -X, X, T, T + .75, e * Z - .14, e * Z + .14, 0xb1a894); addBox(b, e * X - .14, e * X + .14, T, T + .75, -Z, Z, 0xb1a894); }
addBox(b, -16.6, -13.4, T, T + 1.6, -6.4, -3.6, 0xa79c86); addBox(b, -6, -4.2, T, T + 1, -6.8, -5.4, 0x8d9294); addBox(b, 1, 2.8, T, T + 1, -6.8, -5.4, 0x8d9294);
const trades = ['전복', '김', '미역', '멸치', '생선', '건어물', '반찬', '횟집', '떡', '다시마', '쌀', '과일'], hues = [0x2f5a78, 0x8d4537, 0x466a50, 0xb08a3c, 0x5c4a63, 0x3e6a70], goods = [0x46543c, 0x8c9296, 0x9a4a35, 0xb9ad8c, 0x5a4635, 0x7f8f98], awn = [0xa65a6a, 0x7a5a86, 0xa8553f, 0x4f7a68];
let s = 0;
for (const side of ['front', 'back']) { const f = wallFrame(side, Z), n = 9, W = 2 * X / n, fr = side === 'front'; for (let i = 0; i < n; i++) { const a = -X + i * W, c = a + W, u = (a + c) / 2, p = f(u, 0, 0), g = G(p[0], p[2]) + .08, t = T1 - .3, k = s++;
  panel(b, f, a, c, g - .5, T1 + .75, .02, 0x6c675d); bar(b, f, a - .14, a + .14, g - .5, T, .02, .12, 0xada492);
  const hue = hues[k * 5 % 6]; panel(b, f, a + .2, c - .2, t + .1, t + .95, .14, hue); signText(b, f, trades[k * 7 % 12], u, t + .25, .55, { d: .16, hex: 0xf0ead8, gap: .3, bucket: GLOW });
  const open = k % 3; if (open === 2) { panel(b, f, a + .2, c - .2, g, t, .05, 0x8a9296); for (let q = 1; q < 5; q++) panel(b, f, a + .2, c - .2, g + q * (t - g) / 5, g + q * (t - g) / 5 + .05, .06, 0x6b7478); } else { for (let q = 0; q < 3; q++) { const m = a + .2 + q * (W - .4) / 3, on = q === k % 3; panel(b, f, m + .03, m + (W - .4) / 3 - .03, g + .05, t, .05, on ? 0xb49c70 : jitter(b, 0x4a6067, .14), on ? GLOW : 0); }
    for (let q = 0; q < 2; q++) { bar(b, f, u - 1.9 + q * 2, u - .1 + q * 2, g, g + .6, .3, 1.2, open ? 0x3f6f8f : 0x8b7a60); panel(b, f, u - 1.8 + q * 2, u - .2 + q * 2, g + .61, g + .92, .7, goods[(k + q) % 6]); } }
  if (!fr) { const h = awn[k % 4], A = f(a + .1, t + .05, .1), B = f(c - .1, t + .05, .1), C = f(c - .1, t - .6, 1.7), D = f(a + .1, t - .6, 1.7); both([D, C, B, A], h); panel(b, f, a + .1, c - .1, t - .85, t - .6, 1.7, h); }
  if (!fr || Math.abs(u) < 8) { for (const e of BOTH) panel(b, f, u + e * 1 - .85, u + e * 1 + .85, T1 + 1.15, T1 + 2.65, .03, (k + e) % 4 ? jitter(b, 0x4d6269, .12) : 0xb09c74, (k + e) % 4 ? 0 : GLOW); bar(b, f, u - 2, u + 2, T1 + 1.02, T1 + 1.15, .02, .14, 0xada492); } } }
for (const side of ['left', 'right']) { const f = wallFrame(side, X); for (const u of [-5.4, 0, 5.4]) { const p = f(u, 0, 0), g = G(p[0], p[2]) + .1; panel(b, f, u - 1.7, u + 1.7, g, g + 2.5, .04, jitter(b, 0x4e646a, .12)); bar(b, f, u - 1.9, u + 1.9, g + 2.6, g + 3.3, .02, .14, hues[(u + 6 | 0) % 6]); } }

// Pitches: folding tables in rows with sea food, dried goods and clothes, some with the blue and white tent tops of fair days.
for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { if ((i * 5 + j * 3) % 7 === 2) continue; const x = -39 + i * 5.3, z = 12.6 + j * 5.1, y = G(x, z) + .07; if (x > 6 && z > 25) continue;
  addBox(b, x - 1.7, x + 1.7, y + .58, y + .68, z - .6, z + .6, 0xa98a5b, 0, { bottom: true }); for (const e of BOTH) addBox(b, x + e * 1.4 - .05, x + e * 1.4 + .05, y - .1, y + .58, z - .45, z + .45, 0xc3c6c5, 0, { top: false });
  for (const e of [-.85, .85]) { const c = goods[(i + j * 2 + (e > 0 ? 3 : 0)) % 6]; addBox(b, x + e - .7, x + e + .7, y + .68, y + .9 + ((i + j) % 3) * .1, z - .45, z + .45, jitter(b, c, .15)); }
  if (j === 1 && i % 3 === 0) { for (const [e, g] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) addStrut(b, [x + e * 2.2, y, z + g * 1.6], [x + e * 2.2, y + 2.4, z + g * 1.6], .035, 0xd0d2d0); const A = [[-2.3, -1.7], [2.3, -1.7], [2.3, 1.7], [-2.3, 1.7]].map(([p, q]) => [x + p, y + 2.4, z + q]), top = [x, y + 3.5, z]; for (let k = 0; k < 4; k++) { const p = A[k], q = A[(k + 1) % 4], m = v => p.map((c, e) => mix(c, q[e], v)); for (const [u, v, h] of [[0, .3, blue], [.3, .7, 0xe2e0d6], [.7, 1, blue]]) { const tri = [m(v), m(u), top, top]; addQuad(b, ...tri, h); addQuad(b, m(u), m(v), top, top, h); } } } }

// Name boards: over the south-west lane, and on the lane ends of both cross vaults.
const board = (f, y, U, size) => { bar(b, f, -U, U, y, y + size * 1.6, -.2, .1, 0xe5e4da); addQuad(b, f(U, y, -.2), f(-U, y, -.2), f(-U, y + size * 1.6, -.2), f(U, y + size * 1.6, -.2), 0xb9b8b0); panel(b, f, -U, U, y, y + .09, .115, blue); signText(b, f, '완도전통시장', 0, y + size * .34, size, { d: .12, hex: blue, bucket: GLOW, w: .13, gap: .14 }); };
board(wallFrame('front', 34.75, -16.8), S - 1.9, 6.4, 1.45); board(wallFrame('back', 9.5, 20.5), S - 1.5, 5, 1.05); board(wallFrame('back', 9.35, -24.9), S - 1.4, 3.9, .85);
await finishModel(b, id, { indoors: 6, fine: 1, quantum: .002 });
