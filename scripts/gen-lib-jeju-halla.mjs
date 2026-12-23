// Halla Library, Onam-ro 221, Jeju (2008): one basement and three floors above ground are published.
// The satellite picture gives the parts: a white folded metal roof over a long bar and a north arm, a lower
// block with a green waterproof roof and pale parapet, a green terrace with a stairhead between them, a
// dark paved court, a teal glass roof on the garden side and a low white annex. Wall faces, storey heights,
// entrances and lettering are estimates. The model front (+z) looks north to the car park; ground is y = 3.4.
import { ShapeUtils, Vector2 } from 'three';
import { GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(2008, [.62, .5, .3]), id = 'lib-jeju-halla', G = 3.4, F = G + .35, H = 4.3, F2 = F + H, F3 = F2 + H, R = F3 + H + .3;
const pale = 0xb9b6ac, white = 0xcdd1d3, lava = 0x55534f, green = 0x4a8565, wood = 0x82623f, steel = 0x838b90, dark = 0x30383c, glass = 0x45626f, litHex = 0x94896a, seam = 0x86857f;
const wall = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[0] - p[0]) / l, z = (q[1] - p[1]) / l, f = (u, y, d = 0) => [p[0] + x * u - z * d, y, p[1] + z * u + x * d]; f.L = l; return f; };
// Wall face cut round its openings [u0, u1, y0, y1], in upright panels of about w metres with a thin joint.
function skin(f, u0, u1, y0, y1, hex, holes = [], { w = 0, d = 0, tone = .04, seam = 0, k = 0 } = {}) {
  const xs = [u0, u1, ...holes.flatMap(o => [o[0], o[1]])]; if (w) { const n = Math.round((u1 - u0) / w); for (let i = 1; i < n; i++) { const u = u0 + (u1 - u0) * i / n; if (!xs.some(x => Math.abs(x - u) < w * .3)) xs.push(u); } }
  const X = [...new Set(xs)].filter(x => x >= u0 && x <= u1).sort((p, q) => p - q);
  for (let i = 0; i + 1 < X.length; i++) { const m = (X[i] + X[i + 1]) / 2, c = jitter(b, hex, tone); let y = y0; const put = (lo, hi) => { if (hi - lo < .01) return; panel(b, f, X[i], X[i + 1], lo, hi, d, c, k); if (seam && i) panel(b, f, X[i] - .02, X[i] + .02, lo, hi, d + .012, seam); };
    for (const o of holes.filter(o => m > o[0] && m < o[1]).sort((p, q) => p[2] - q[2])) { put(y, Math.max(y, o[2])); y = Math.max(y, o[3]); } put(y, y1); }
}
// Set-back glazing with reveals and bars.
function win(f, [u0, u1, y0, y1], { cols = 1, rows = 1, lit = .3, deep = .22, tone = 0x8a8c8a, frame = 0x343b3e, d = 0 } = {}) {
  const i = d - deep, w = (u1 - u0) / cols, h = (y1 - y0) / rows;
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const on = b.rng() < lit; panel(b, f, u0 + c * w, u0 + (c + 1) * w, y0 + r * h, y0 + (r + 1) * h, i, on ? shade(litHex, .85 + b.rng() * .3) : jitter(b, glass, .13), on ? GLOW : 0); }
  addQuad(b, f(u0, y0, i), f(u0, y0, d), f(u0, y1, d), f(u0, y1, i), tone); addQuad(b, f(u1, y0, d), f(u1, y0, i), f(u1, y1, i), f(u1, y1, d), tone); addQuad(b, f(u0, y1, d), f(u1, y1, d), f(u1, y1, i), f(u0, y1, i), shade(tone, .7)); addQuad(b, f(u0, y0, i), f(u1, y0, i), f(u1, y0, d), f(u0, y0, d), tone);
  for (let c = 1; c < cols; c++) panel(b, f, u0 + c * w - .03, u0 + c * w + .03, y0, y1, i + .03, frame); for (let r = 1; r < rows; r++) panel(b, f, u0, u1, y0 + r * h - .03, y0 + r * h + .03, i + .034, frame);
}
const area = pl => pl.reduce((s, p, i) => { const q = pl[(i + 1) % pl.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
const flat = (pl, y, hex, up = true, holes = []) => { const all = [pl, ...holes].flat(); for (const t of ShapeUtils.triangulateShape(pl.map(p => new Vector2(...p)), holes.map(h => h.map(p => new Vector2(...p))))) { const q = t.map(i => [all[i][0], y, all[i][1]]), n = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]); addTri(b, ...((n > 0) === up ? q : q.reverse()), hex); } };
// Parapet: coping and inner face along a wall frame, the outer face belongs to the wall.
const coping = (f, roof, top, hex, inner, { u0 = 0, u1 = f.L, t = .3, over = .06 } = {}) => { bar(b, f, u0 - over, u1 + over, top, top + .1, -t, over, hex); addQuad(b, f(u1, roof, -t + .02), f(u0, roof, -t + .02), f(u0, top, -t + .02), f(u1, top, -t + .02), inner); };

const row = (u0, u1, n, w, y0, y1) => Array.from({ length: n }, (_, i) => { const m = u0 + (u1 - u0) * (i + .5) / n; return [m - w / 2, m + w / 2, y0, y1]; });
// Basalt blocks: flush courses with changing tone.
const basalt = (f, u0, u1, y0, y1, holes = []) => { const n = Math.max(1, Math.round((y1 - y0) / 1.45)); for (let i = 0; i < n; i++) { const a = y0 + (y1 - y0) * i / n, c = y0 + (y1 - y0) * (i + 1) / n; skin(f, u0, u1, a, c, lava, holes.filter(o => o[2] < c - .02 && o[3] > a + .02), { w: 4.6, tone: .13 }); } };
// A wall of basalt on the ground floor and pale panels above; holes are glazed.
function face(f, hs, top, { cut = F2, y0 = F, u0 = 0, u1 = f.L } = {}) { if (y0 < cut) { panel(b, f, u0, u1, 0, F, .04, shade(lava, .8)); basalt(f, u0, u1, F, cut, hs); } skin(f, u0, u1, Math.max(cut, y0), top, pale, hs, { w: 4.4, tone: .025, seam }); if (y0 < cut) bar(b, f, u0, u1, cut - .12, cut + .12, 0, .12, 0xc9c6bc); hs.forEach(o => win(f, o, { cols: Math.max(1, Math.round((o[1] - o[0]) / 1.8)), rows: Math.max(1, Math.round((o[3] - o[2]) / 1.7)), lit: .15, deep: .3, tone: 0x9a9890 })); }

const ring = [[13, -21.3], [-33.8, -21.6], [-33.6, -1.8], [-17, -1.8], [-17, 12.6], [1.8, 12.4], [1.9, -3.6], [13, -4]], W = ring.map((p, i) => wall(p, ring[(i + 1) % 8]));
// 0: garden side, tall reading room windows with fins under the eave.
{ const f = W[0], hs = [[13, 42, F2 + .5, R - 1.2], [1.4, 10, F2 + .5, R - 1.2], ...row(14, 45, 8, 2.6, F + .8, F2 - .7)]; face(f, hs, R); for (let i = 0; i <= 26; i++) { const u = 13 + 29 * i / 26; bar(b, f, u - .07, u + .07, F2 + .5, R - 1.2, -.1, .55, i % 2 ? wood : shade(wood, 1.12)); } bar(b, f, 12.8, 42.2, F3 - .1, F3 + .12, -.1, .6, 0xc9c6bc); }
face(W[1], [...row(1, 19, 4, 2.2, F2 + 1, F2 + 3.4), ...row(1, 19, 4, 2.2, F3 + 1, F3 + 3.4), ...row(1, 19, 3, 2.2, F + .9, F2 - .8)], R);
face(W[2], [...row(.8, 16, 4, 2, F3 + .9, F3 + 3.4), ...row(.8, 16, 4, 2, F2 + 1.2, F2 + 3.4)], R);
face(W[3], [...row(.6, 14, 3, 2.4, F3 + .9, F3 + 3.4), ...row(.6, 14, 3, 2.4, F2 + .9, F2 + 3.4), ...row(7.5, 14, 2, 1.8, F + .9, F2 - .8)], R);
// 4: end of the north arm towards the car park: big glazed bay over the staff door, name above.
{ const f = W[4], bay = [3.2, 15.6, F2 + .5, F3 + 2.2], hs = [bay, [1.4, 7.2, F + .6, F2 - .7], [11.6, 17.4, F + .6, F2 - .7], [8.3, 10.5, F + .02, F + 2.8]]; face(f, hs, R); bar(b, f, 7.4, 11.4, F2 - 1.05, F2 - .8, 0, 2, 0xc9c6bc); for (let i = 0; i <= 8; i++) { const u = 3.2 + 12.4 * i / 8; bar(b, f, u - .06, u + .06, bay[2], bay[3], -.1, .4, i % 2 ? wood : shade(wood, 1.12)); } for (const y of [bay[2] - .2, bay[3]]) bar(b, f, 3, 15.8, y, y + .2, -.1, .5, 0xd0cdc3); signText(b, f, '한라도서관', 9.4, F3 + 2.65, 1.15, { d: .12, hex: 0x35515d, gap: .24, w: .14 }); }
face(W[5], [[1, 14.6, F2 + .3, F3 - .5], ...row(.6, 15, 4, 2.2, F3 + .9, F3 + 3.4)], R, { y0: F2 });
face(W[6], [[1.2, 9.8, F + .4, F2 - .6], ...row(.4, 10.6, 3, 2.1, F2 + 1, F2 + 3.4), ...row(.4, 10.6, 3, 2.1, F3 + .9, F3 + 3.4)], R);
// 7: main entrance side at the court.
{ const f = W[7], hall = [1, 8.4, F + .02, F3 + 2.6]; face(f, [hall, ...row(9, 17, 3, 1.9, F2 + 1, F2 + 3.4), ...row(9, 17, 3, 1.9, F3 + .9, F3 + 3.4), [9.6, 16.4, F + .6, F2 - .7]], R); bar(b, f, .4, 9, F + 3.1, F + 3.45, 0, 3.4, 0xd0cdc3); for (const u of [.8, 8.6]) { const p = f(u, 0, 3.1); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: F - .1, y1: F + 3.1, r0: .12, r1: .12, sides: 9, hex: steel }); } bar(b, f, 2.6, 6.8, F, F + 2.7, -.2, .3, dark); for (let i = 0; i < 4; i++) panel(b, f, 2.7 + i * 1.02, 3.62 + i * 1.02, F + .08, F + 2.55, .31, i % 3 ? litHex : glass, i % 3 ? GLOW : 0); signText(b, f, '한라도서관', 4.7, F + 3.52, .7, { d: 3.2, hex: 0x2f4a55, gap: .18 }); }
// White folded metal roof: low ridges over bar and arm, laid sheets, deep fascia and soffit.
{ const o = 1, C = [[13 + o, -21.3 - o], [-33.8 - o, -21.6 - o], [-33.6 - o, -1.8 + o], [-17 - o, -1.8 + o], [-17 - o, 12.6 + o], [1.8 + o, 12.4 + o], [1.9 + o, -4 + o], [13 + o, -4 + o]], E = R + .55, T = R + 1.9; C.forEach((p, i) => panel(b, wall(p, C[(i + 1) % 8]), 0, wall(p, C[(i + 1) % 8]).L, R, E, 0, shade(white, .96))); flat(C, R, 0x9b9d9c, false);
  const sheet = (n, P) => { for (let i = 0; i < n; i++) { const q = [P(i / n, 0), P((i + 1) / n, 0), P((i + 1) / n, 1), P(i / n, 1)], up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) > 0; addQuad(b, ...(up ? q : q.reverse()), shade(white, i % 2 ? .985 : 1.015)); } }, X0 = -34.8, X1 = 14, ZS = -22.6, ZR = -12, XA = -18, XB = 2.8, XR = -7.6;
  sheet(20, (t, v) => { const x = X0 + (X1 - X0) * t, k = Math.min(1, (x - X0) / 7, (X1 - x) / 7); return [x, E + (T - E) * v * k, ZS + (ZR - ZS) * v]; });
  sheet(20, (t, v) => { const x = X0 + (X1 - X0) * t, k = Math.min(1, (x - X0) / 7, (X1 - x) / 7), z1 = x < XB ? -.8 : -3; return [x, E + (T - E) * (1 - v) * k, ZR + (z1 - ZR) * v]; });
  sheet(10, (t, v) => { const z = ZR + (13.5 - ZR) * t, k = Math.min(1, (13.5 - z) / 6); return [XA + (XR - XA) * v, E + (T - E) * v * k, z]; }); sheet(10, (t, v) => { const z = ZR + (13.5 - ZR) * t, k = Math.min(1, (13.5 - z) / 6); return [XB + (XR - XB) * v, E + (T - E) * v * k, z]; });
  for (const [x, z, a] of [[-13, -7.6, 3], [-10, -15, 2.4]]) addBox(b, x - a, x + a, T - .7, T + .25, z - .28, z + .28, 0x9aa0a2); }

// Lower block with the green roof and its pale parapet, then the green terrace and stairhead.
{ const Q = [[34.2, -3.3], [10, -3.1], [10.2, 12.4], [34.2, 12]], g = Q.map((p, i) => wall(p, Q[(i + 1) % 4])), RT = F2 + H, T = RT + .9;
  face(g[0], [...row(.6, 23.6, 6, 2.4, F2 + 1, F2 + 3.3), ...row(.6, 23.6, 6, 2.4, F + .8, F2 - .8)], T); { const f = g[1], L = f.L; face(f, row(.6, L - .6, 3, 2.6, F2 + .4, F2 + 3.2), T, { y0: F2 }); }
  face(g[2], [[1.4, 22.6, F2 + .9, F2 + 3.4], ...row(.8, 23.2, 7, 2, F + .8, F2 - .8)], T); for (let i = 0; i <= 14; i++) { const u = 1.4 + 21.2 * i / 14; bar(b, g[2], u - .06, u + .06, F2 + .9, F2 + 3.4, -.1, .4, i % 2 ? wood : shade(wood, 1.12)); } face(g[3], [...row(1, 14.4, 4, 2, F2 + 1, F2 + 3.3), ...row(1, 14.4, 3, 2, F + .8, F2 - .8)], T);
  flat(Q, RT, green); for (const f of g) coping(f, RT, T, 0xd3d0c6, 0xbdbab0, { t: .55 }); for (const [x, z] of [[26, 8], [15, 1]]) { addPolyFrustum(b, { cx: x, cz: z, y0: RT, y1: RT + .7, r0: .22, r1: .22, sides: 9, hex: steel }); addPolyFrustum(b, { cx: x, cz: z, y0: RT + .7, y1: RT + .9, r0: .38, r1: .2, sides: 9, hex: steel }); }
  const P = [[10.1, -3.1], [1.9, -3.4], [1.8, 12.5], [10.2, 12.4]], n = wall(P[2], P[3]), q = wall(P[0], P[1]); face(n, [[.8, 7.6, F + .5, F2 - .6]], F2 + .7); face(q, [[1, 7.2, F + .5, F2 - .6]], F2 + .7); flat(P, F2 + .02, shade(green, .92)); coping(n, F2, F2 + .7, 0xd3d0c6, 0xbdbab0); coping(q, F2, F2 + .7, 0xd3d0c6, 0xbdbab0);
  addBox(b, 5, 8.4, F2, F2 + 2.9, 9, 11.8, 0xc9c6bc); addBox(b, 4.8, 8.6, F2 + 2.9, F2 + 3.1, 8.8, 12, white); panel(b, wall([6.2, 9], [5.4, 9]), 0, .8, F2 + .05, F2 + 2.1, .02, dark); let s = 2; for (let i = 0; i < 8; i++) addBlob(b, { x: 3 + i % 2 * 5.6, y: F2 + .35, z: -1.4 + i * 1.15, rx: .7, ry: .5, rz: .6, midHex: i % 3 ? 0x47543a : 0x5b5a40, jit: .3, seed: s += 3 }); }
// Low white annex on the east.
{ const Q = [[-18.8, -2], [-30.6, -2], [-30.4, 5.2], [-18.6, 4.9]], g = Q.map((p, i) => wall(p, Q[(i + 1) % 4])), T = F + 3.9; face(g[1], row(.6, 6.6, 2, 1.8, F + .9, F + 2.9), T, { cut: F + .9 }); face(g[2], [...row(.6, 8, 3, 1.7, F + .9, F + 2.9), [9.2, 11, F + .02, F + 2.5]], T, { cut: F + .9 }); face(g[3], row(.6, 6, 2, 1.8, F + .9, F + 2.9), T, { cut: F + .9 }); flat([[-18.2, -2], [-31.1, -2], [-30.9, 5.7], [-18.1, 5.4]], T + .3, white); for (const f of g.slice(1)) bar(b, f, -.5, f.L + .5, T, T + .3, 0, .5, 0xd0cdc3); }
// Dark paved court with a pale border, benches and the pale path from the street.
{ const y = F - .1; const slab = (x0, x1, z0, z1, h, hex) => addBox(b, x0, x1, 0, h, z0, z1, hex); slab(13, 27, -21, -6.6, y, 0xa39a89); slab(13, 36.5, -6.6, -3.3, y, 0xa79d8b); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) addQuad(b, [15 + i * 1.78, y + .015, -17.3 + j * 1.72], [16.72 + i * 1.78, y + .015, -17.3 + j * 1.72], [16.72 + i * 1.78, y + .015, -18.96 + j * 1.72], [15 + i * 1.78, y + .015, -18.96 + j * 1.72], jitter(b, 0x5a4743, .08));
  for (let i = 0; i < 7; i++) addQuad(b, [13.2 + i * 3, y + .012, -3.6], [16.1 + i * 3, y + .012, -3.6], [16.1 + i * 3, y + .012, -6.3], [13.2 + i * 3, y + .012, -6.3], jitter(b, 0xada391, .05)); for (const x of [17.5, 22]) { addBox(b, x - 1, x + 1, y + .36, y + .46, -20.2, -19.7, wood, 0, { bottom: true }); for (const e of [-.8, .8]) addBox(b, x + e - .06, x + e + .06, y, y + .36, -20.1, -19.8, dark); } addBox(b, 27, 27.5, 0, y + .5, -21, -7, lava); addBox(b, 13.4, 27.5, 0, y + .5, -21.5, -21, lava); let s = 8; for (let i = 0; i < 9; i++) addBlob(b, { x: 29.2 + i % 2 * .8, y: G + .35, z: -19.6 + i * 1.5, rx: .75, ry: .5, rz: .7, midHex: i % 3 ? 0x3f4d35 : 0x555a3c, jit: .3, seed: s += 3 }); }
// Teal glass roof on the garden side: five sided conservatory.
{ const Q = [[11.9, -21.4], [11.3, -28.6], [5, -31.5], [1.2, -31.2], [2.7, -21.4]].reverse(), up = area(Q) < 0 ? Q : Q.slice().reverse(), T = F + 3.4; up.forEach((p, i) => { const q = up[(i + 1) % 5], f = wall(p, q); if (Math.abs(p[1] - q[1]) < .1 && p[1] > -22) return; panel(b, f, 0, f.L, 0, F + .35, .02, lava); win(f, [0, f.L, F + .35, T], { cols: Math.max(2, Math.round(f.L / 1.5)), rows: 2, lit: .3, deep: 0, frame: 0x9aa3a5 }); bar(b, f, -.2, f.L + .2, T, T + .22, -.1, .3, 0x9aa3a5); });
  const top = [6.6, T + 1.5, -24.4]; up.forEach((p, i) => { const q = up[(i + 1) % 5], n = Math.max(2, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.6)); for (let k = 0; k < n; k++) { const P = t => [p[0] + (q[0] - p[0]) * t, T + .22, p[1] + (q[1] - p[1]) * t]; addTri(b, P(k / n), P((k + 1) / n), top, jitter(b, 0x33707a, .06)); addTri(b, P((k + 1) / n), P(k / n), top, 0x33707a); if (k) addStrut(b, P(k / n), top, .035, 0x9aa3a5); } }); }
// Kerb and planting on the car park side.
for (let i = 0; i < 11; i++) if (i !== 5) addBlob(b, { x: 13 + i * 1.8, y: G - .2, z: 13.5 + i % 2 * .5, rx: .95, ry: .8, rz: .7, midHex: i % 3 ? 0x445038 : 0x5a5a40, jit: .3, seed: 60 + i * 3 }); addBox(b, -10.6, -4.6, 0, F - .05, 12.5, 15.3, 0xa39a89); addBox(b, -10.6, -4.6, 0, F - .25, 15.3, 15.7, 0x958c7c); addBox(b, -10.6, -4.6, 0, F - .43, 15.7, 16.1, 0xa39a89); addBox(b, -10.6, -4.6, 0, F - .61, 16.1, 16.5, 0x958c7c);
await finishModel(b, id, { fine: 1, quantum: .002 });
