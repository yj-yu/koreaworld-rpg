// Juam Dam Water Culture Centre, 555 Sangsaho-gil, Suncheon, on the shore of
// Lake Sangsa. The plan follows the mapped 821 m2 outline: a main hall, a low
// west wing, a bay towards the lake and a five-sided hall at the end that faces
// the drive. Storeys, roof forms, cladding, openings and the terrace are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1992), id = 'dam-juam';
const F = 5.7;               // ground floor; the pivot ground is y = 5
const white = 0xc4c6c2, grey = 0x7d858a, dark = 0x3a4248, frame = 0x4b555b, glass = 0x466374, stone = 0x99938a, pale = 0xb2aca1, metal = 0x6f8792, teal = 0x2f6680;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l; return Object.assign((u, y, d = 0) => [p[0] + ux * u - uz * d, y, p[1] + uz * u + ux * d], { l }); };
const ring = p => p.map((v, i) => edge(v, p[(i + 1) % p.length]));
const box = (x0, x1, z0, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
function cover(p, y, hex) { for (let i = 1; i < p.length - 1; i++) { const [q, r, s] = [p[0], p[i], p[i + 1]].map(v => [v[0], y, v[1]]); addQuad(b, q, r, s, s, hex); } }
// Stone slabs with open joints; `top` may be a function of the wall position.
function clad(g, u0, u1, y0, y1, hex, { w = 1.25, h = .72, d = 0, vary = .06 } = {}) {
  const top = typeof y1 === 'function' ? y1 : () => y1, nx = Math.max(1, Math.round((u1 - u0) / w)), a = (u1 - u0) / nx;
  addQuad(b, g(u0, y0, d), g(u1, y0, d), g(u1, top(u1), d), g(u0, top(u0), d), shade(hex, .55));
  for (let i = 0; i < nx; i++) { const p = u0 + i * a, q = p + a, t = Math.min(top(p), top(q)), ny = Math.max(1, Math.round((t - y0) / h)), c = (t - y0) / ny;
    for (let j = 0; j < ny; j++) { const last = j === ny - 1; addQuad(b, g(p + .012, y0 + j * c + .012, d + .012), g(q - .012, y0 + j * c + .012, d + .012), g(q - .012, (last ? top(q) : y0 + (j + 1) * c) - .012, d + .012), g(p + .012, (last ? top(p) : y0 + (j + 1) * c) - .012, d + .012), jitter(b, hex, vary)); } }
}
const glaze = (g, u0, u1, y0, y1, cols, rows, lit = .4, d = .03) => { curtainWall(b, g, u0, u1, y0, y1, { cols, rows, glass, frame, lit, d, bar: .06, depth: .13 }); bar(b, g, u0 - .1, u1 + .1, y0 - .12, y0 - .02, .02, .22, white); };
const footing = (g, u0 = 0, u1 = g.l) => clad(g, u0, u1, 0, F - .05, stone, { w: 1.7, h: .82, d: .05, vary: .09 });

// Main hall with a metal roof that rises like a wave towards the lookout.
const M = { x0: -13.9, x1: 10, z0: -10.2, z1: 9.6 }, wave = x => { const t = (x - M.x0) / (M.x1 - M.x0); return F + 6.9 + 1.6 * t * t * (3 - 2 * t) + .25 * Math.sin(t * Math.PI * 2); };
addBox(b, M.x0 + .3, M.x1 - .3, 0, F + 6.3, M.z0 + .3, M.z1 - .3, dark);
{ const [f, r, k, l] = ring(box(M.x0, M.x1, M.z0, M.z1)), at = u => wave(M.x0 + u) - .3, back = u => wave(M.x1 - u) - .3;
  footing(f); footing(k); footing(l);
  // Lake side: two storeys of glass between stone piers.
  clad(f, 0, 12.9, F, at, pale); for (const u of [12.9, 23.4]) clad(f, u, u + .5, F, at, pale, { w: .5 });
  glaze(f, 13.4, 23.4, F + .06, F + 3.3, 8, 1, .75, -.1); glaze(f, 13.4, 23.4, F + 3.95, F + 7.05, 8, 2, .45, -.1); clad(f, 13.4, 23.4, F + 3.3, F + 3.85, white, { w: 2, h: .55 });
  { const n = 8, w = 10 / n; for (let i = 0; i < n; i++) { const p = 13.4 + i * w, q = p + w; addQuad(b, f(p, F + 7.05, 0), f(q, F + 7.05, 0), f(q, at(q), 0), f(p, at(p), 0), jitter(b, white, .03)); } }
  for (const u of [15.9, 18.4, 20.9]) bar(b, f, u - .09, u + .09, F, at(u), -.1, .3, white);
  bar(b, f, 13.2, 23.9, F + 3.32, F + 3.5, 0, 1.3, white);
  for (const u of [15.9, 18.4, 20.9]) for (const k2 of [0]) panel(b, f, u - .25, u + .25, F + 3.05, F + 3.1, .2 + k2, 0xffe9c6, GLOW);
  glaze(f, 1.2, 9.2, F + 5.1, F + 6.3, 7, 1, .35);
  clad(k, 0, k.l, F, back, pale); clad(l, 0, l.l, F, wave(M.x0) - .3, pale); clad(r, 0, r.l, F, wave(M.x1) - .3, pale);
  for (const u of [7.8, 13, 18.2]) { glaze(k, u, u + 3.4, F + 1, F + 2.6, 4, 1, .35); glaze(k, u, u + 3.4, F + 4.4, F + 5.9, 4, 1, .3); }
  bar(b, k, 21.6, 22.8, F, F + 2.3, .02, .1, frame); panel(b, k, 21.7, 22.7, F + .05, F + 2.2, .11, 0x6e777a); bar(b, k, 21.2, 23.2, F + 2.45, F + 2.6, .02, 1, white);
  glaze(l, 2, 6.2, F + 4.6, F + 6.1, 4, 1, .35);
  // Standing-seam roof with a soffit and a deep fascia.
  const N = 20, xa = M.x0 - .9, xe = M.x1 + .6, za = M.z0 - .9, ze = M.z1 + 1.7, y = x => wave(Math.max(M.x0, Math.min(M.x1, x))) + (x < M.x0 ? .0 : 0), s = (xe - xa) / N;
  for (let i = 0; i < N; i++) { const p = xa + i * s, q = p + s, yp = y(p), yq = y(q), v = (x, h, z) => [x, h, z];
    addQuad(b, v(p, yp, ze), v(q, yq, ze), v(q, yq, za), v(p, yp, za), jitter(b, metal, .05)); addQuad(b, v(p, yp - .32, za), v(q, yq - .32, za), v(q, yq - .32, ze), v(p, yp - .32, ze), 0x9c9a92);
    addQuad(b, v(p, yp - .32, ze), v(q, yq - .32, ze), v(q, yq + .06, ze), v(p, yp + .06, ze), white); addQuad(b, v(q, yq - .32, za), v(p, yp - .32, za), v(p, yp + .06, za), v(q, yq + .06, za), white);
    addBox(b, p - .025, p + .025, yp - .02, yp + .09, za, ze, shade(metal, .8)); }
  for (const [x, o] of [[xa, 1], [xe, 0]]) { const g = o ? edge([x, za], [x, ze]) : edge([x, ze], [x, za]); panel(b, g, 0, g.l, y(x) - .32, y(x) + .06, 0, white); }
}
// Low west wing with a planted roof.
{ const p = box(-23, -13.9, -3.4, 9.1), T = F + 4.1, [f, r, k, l] = ring(p); addBox(b, -22.8, -14, 0, F + 3.5, -3.2, 8.9, dark);
  for (const g of [f, k, l]) { footing(g); clad(g, 0, g.l, F, T, pale); bar(b, g, -.05, g.l + .05, T, T + .14, -.35, .08, white); }
  cover(p, T - .3, 0x6d6a4c); for (const g of [f, k, l]) addQuad(b, g(g.l, T - .3, -.33), g(0, T - .3, -.33), g(0, T, -.33), g(g.l, T, -.33), shade(white, .8));
  glaze(f, 1, 8, F + .9, F + 2.9, 7, 1, .5); glaze(l, 1.2, 5.4, F + .9, F + 2.9, 4, 1, .3); glaze(l, 7, 11.2, F + .9, F + 2.9, 4, 1, .3); glaze(k, 2.4, 6.6, F + .9, F + 2.9, 4, 1, .3);
  for (let i = 0; i < 9; i++) bar(b, f, .7, 8.3, F + 3.05 + i * .001, F + 3.12, .1 + i * .14, .18 + i * .14, white); for (const u of [.75, 8.25]) bar(b, f, u - .05, u + .05, F + 3, F + 3.16, .02, 1.36, white); }
// Bay towards the lake: a stone box with water bands and a roof deck.
const B0 = -14.1, B1 = -1, BZ = 15, BT = F + 4.5;
{ const p = box(B0, B1, 9.6, BZ), [f, r, k, l] = ring(p); addBox(b, B0 + .2, B1 - .2, 0, BT - .4, 9.6, BZ - .2, dark);
  for (const g of [f, r, l]) { footing(g); clad(g, 0, g.l, F, BT, stone, { vary: .08 }); bar(b, g, -.05, g.l + .05, BT, BT + .14, -.3, .08, white); }
  paving(b, B0 + .25, B1 - .25, 9.65, BZ - .25, BT + .02, { size: 1.6, hex: 0x928e85, bed: false });
  for (let j = 0; j < 3; j++) { const n = 26, y = u => F + 1.05 + j * .62 + Math.sin(u * .82 + j * 1.15) * .24 + u * .035; for (let i = 0; i < n; i++) { const p0 = .6 + i * 11.9 / n, q = p0 + 11.9 / n, h = .34 - j * .06; const c = [0x2f6680, 0x4f8698, 0x8fb0b8][j]; addQuad(b, f(p0, y(p0), .12), f(q, y(q), .12), f(q, y(q) + h, .12), f(p0, y(p0) + h, .12), c); addQuad(b, f(p0, y(p0) + h, .12), f(q, y(q) + h, .12), f(q, y(q) + h, 0), f(p0, y(p0) + h, 0), shade(c, 1.15)); addQuad(b, f(p0, y(p0), 0), f(q, y(q), 0), f(q, y(q), .12), f(p0, y(p0), .12), shade(c, .7)); } }
  glaze(r, 1, 4.6, F + .06, F + 2.9, 3, 1, .7); glaze(l, 1, 4.4, F + .9, F + 2.9, 3, 1, .4);
  signText(b, f, '주암댐 물문화관', 6.55, F + 3.42, .8, { d: .06, bucket: GLOW, gap: .28, hex: 0xeae6da });
  handrail(b, [[B0 + .2, BT + .14, 9.7], [B0 + .2, BT + .14, BZ - .18], [B1 - .2, BT + .14, BZ - .18], [B1 - .2, BT + .14, 9.7]], { h: .95, rails: 4, step: 1.7, r: .022 });
  const m = edge([M.x0, M.z1], [M.x1, M.z1]); bar(b, m, 9.6, 11.2, BT + .02, BT + 2.2, .02, .06, frame); }

// Five-sided hall: glass between white fins under a folded roof, doors to the drive.
const H = [[10, 6.3], [18.5, 2.6], [23.7, -7.7], [11.5, -10.4], [7, -14.3], [2.8, -10.2]], HT = F + 9.2;
{ const inner = H.map(([x, z]) => [12.3 + (x - 12.3) * .96, -3.6 + (z + 3.6) * .96]); for (const g of ring(inner)) panel(b, g, 0, g.l, 0, HT, 0, dark);
  const [s, e, n, w, v] = ring(H);
  for (const g of [s, e, n, w, v]) { footing(g); clad(g, 0, g.l, HT - 1, HT, white, { w: 1.9, h: 1 }); bar(b, g, -.06, g.l + .06, HT, HT + .16, -.4, .14, white); }
  for (const g of [s, e, n]) { const c = Math.round(g.l / 1.45); curtainWall(b, g, .3, g.l - .3, F + .05, F + 3.4, { cols: c, rows: 1, glass, frame, lit: .7, d: -.1, bar: .06, depth: .12 }); curtainWall(b, g, .3, g.l - .3, F + 3.85, HT - 1, { cols: c, rows: 3, glass, frame, lit: .3, d: -.1, bar: .06, depth: .12 });
    bar(b, g, 0, g.l, F + 3.4, F + 3.85, -.1, .14, white); for (const u of [0, g.l - .3]) bar(b, g, u, u + .3, F, HT - 1, -.1, .14, white);
    for (let i = 1; i < c; i++) { const u = .3 + i * (g.l - .6) / c; bar(b, g, u - .035, u + .035, F + 3.85, HT - 1, 0, .42, white); } bar(b, g, .2, g.l - .2, HT - 3.3, HT - 3.22, .05, .4, white); }
  for (const g of [w, v]) { clad(g, 0, g.l, F, HT - 1, pale); glaze(g, 1.4, g.l - 1.4, F + 4.6, F + 6.9, 3, 2, .3); }
  // Folded metal roof rising to an off-centre ridge.
  const A = [9.5, HT + .7, -5.6], C = [16.4, HT + 1.9, -4.2], o = H.map(([x, z]) => { const dx = x - 12.6, dz = z + 3.8, l = Math.hypot(dx, dz); return [x + dx / l * .8, HT + .16, z + dz / l * .8]; });
  const tri = (p, q, r, h) => addQuad(b, p, q, r, r, h); const top = [A, C, C, C, A, A];
  for (let i = 0; i < 6; i++) { const p = o[i], q = o[(i + 1) % 6], a = top[i], c = top[(i + 1) % 6], hue = shade(metal, .92 + (i % 3) * .08); tri(p, q, c, hue); if (a !== c) tri(p, c, a, hue); const dn = v2 => [v2[0], v2[1] - .3, v2[2]]; addQuad(b, dn(p), dn(q), q, p, white); addQuad(b, dn(q), dn(p), [H[i][0], HT - .14, H[i][1]], [H[(i + 1) % 6][0], HT - .14, H[(i + 1) % 6][1]], 0x9c9a92);
    const m = Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / 1.5); for (let k = 0; k <= m; k++) { const t = k / m, f0 = p.map((x, j) => x + (q[j] - x) * t + (j === 1 ? .04 : 0)), f1 = (a === c ? c : a).map((x, j) => x + ((a === c ? 0 : (c[j] - x) * t)) + (j === 1 ? .04 : 0)); if (k && k < m) addStrut(b, f0, f1.map((x, j) => f0[j] + (x - f0[j]) * .8), .03, shade(metal, .75)); else addStrut(b, f0, f1, .06, white); } }
  // Entrance: draught lobby, canopy on two posts, name over the doors.
  const c = e.l / 2; bar(b, e, c - 1.9, c + 1.9, F, F + 2.75, -.1, 1.5, frame); for (const q of [-1.72, .06]) { panel(b, e, c + q, c + q + 1.66, F + .1, F + 2.5, 1.51, 0x8ca1a8, GLOW); panel(b, e, c + q, c + q + 1.66, F + .98, F + 1.06, 1.518, 0x5c7c90); } for (const q of BOTH) bar(b, e, c + q * .16 - .025, c + q * .16 + .025, F + .8, F + 1.55, 1.51, 1.58, 0xb4b7b2); for (const q of [-1, 1]) { const x = c + q * 1.905; addQuad(b, ...(q > 0 ? [e(x, F + .1, 1.4), e(x, F + .1, .1), e(x, F + 2.5, .1), e(x, F + 2.5, 1.4)] : [e(x, F + .1, .1), e(x, F + .1, 1.4), e(x, F + 2.5, 1.4), e(x, F + 2.5, .1)]), glass); }
  bar(b, e, c - 3.6, c + 3.6, F + 3.1, F + 3.42, 0, 3.7, white); for (const q of BOTH) { const p = e(c + q * 3.1, F, 3.2); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: F, y1: F + 3.12, r0: .12, r1: .12, sides: 10, hex: white, capTop: false }); }
  bar(b, e, c - 3.2, c + 3.2, F + 3.42, F + 4.2, 3.45, 3.6, teal); signText(b, e, '물문화관', c, F + 3.54, .54, { d: 3.615, bucket: GLOW, gap: .45, hex: 0xeae6da }); for (const q of [-2.4, 0, 2.4]) { const l = [[-.18, 2.2], [.18, 2.2], [.18, 2.56], [-.18, 2.56]].map(([u, d]) => e(c + q + u, F + 3.09, d)); addQuad(b, ...l, 0xffe9c6, GLOW); }
  // Forecourt in front of the doors.
  const K = [[17.8, 5.5], [27.2, 3.6], [30.6, -6.6], [24.6, -9.4], [20, -6]]; const kr = ring(K); cover(K, F - .02, 0x928e86); for (let i = 0; i < 4; i++) { const g = kr[i]; clad(g, 0, g.l, 0, F - .2, stone, { w: 1.8, h: .85 }); bar(b, g, 0, g.l, F - .2, F + .01, -.35, .06, 0xa8a49a); }
  for (let i = 1; i < 6; i++) for (let j = 0; j < 4; j++) { const p = e(i * 1.9 - .4, F - .005, 1.6 + j * 1.35), q = e(i * 1.9 + 1.46, F - .005, 1.6 + j * 1.35), r = e(i * 1.9 + 1.46, F - .005, .3 + j * 1.35), t = e(i * 1.9 - .4, F - .005, .3 + j * 1.35); addQuad(b, p, q, r, t, jitter(b, 0x9a968d, .07)); }
  const st = kr[1]; for (let k = 0; k < 4; k++) bar(b, st, 1.6, st.l - 1.6, 0, F - .02 - (k + 1) * .17, k * .34, (k + 1) * .34, shade(0x9b978e, k % 2 ? 1.05 : .94)); }

// Lake terrace: paving, rail, benches, viewers, planters and lamps.
const TX0 = -1, TX1 = 19, TZ = 15.4;
addBox(b, TX0, TX1, 0, F - .04, 1, TZ, shade(stone, .7)); paving(b, TX0 + .02, TX1 - .02, 9.62, TZ - .35, F, { size: 1.65, hex: 0x949087, bed: false }); paving(b, 10.02, TX1 - .02, 6.3, 9.62, F, { size: 1.65, hex: 0x949087, bed: false }); addQuad(b, [10, F - .006, 6.3], [TX1, F - .006, 6.3], [TX1, F - .006, 2], [10, F - .006, 2], 0x8d8980);
{ const [f, r] = ring(box(TX0, TX1, 1, TZ)); clad(f, 0, f.l, 0, F - .2, stone, { w: 1.8, h: .8, vary: .1 }); clad(r, 0, r.l, 0, F - .2, stone, { w: 1.8, h: .8, vary: .1 }); addBox(b, TX0, TX1 + .06, F - .2, F + .012, TZ - .35, TZ + .06, 0xa8a49a); addBox(b, TX1 - .35, TX1 + .06, F - .2, F + .011, 5.6, TZ, 0xa8a49a); }
handrail(b, [[TX0 + .1, F, TZ - .15], [TX1 - .15, F, TZ - .15], [TX1 - .15, F, 6]], { h: 1.1, rails: 5, step: 1.85, r: .022 });
for (const x of [3, 9.6, 15.2]) { addPolyFrustum(b, { cx: x, cz: TZ - .9, y0: F, y1: F + 1.1, r0: .1, r1: .07, sides: 8, hex: grey }); addStrut(b, [x, F + 1.32, TZ - 1.15], [x, F + 1.26, TZ - .55], .13, teal); addPolyFrustum(b, { cx: x, cz: TZ - .9, y0: F, y1: F + .1, r0: .26, r1: .24, sides: 8, hex: 0x8e8a82 }); }
for (const x of [5.8, 12.4]) { for (let k = 0; k < 3; k++) slab(x - 1.1, x + 1.1, F + .43, F + .48, 13.1 + k * .17, 13.24 + k * .17, 0x84644a); for (const s of BOTH) addBox(b, x + s * .85 - .05, x + s * .85 + .05, F, F + .43, 13.12, 13.56, frame); }
let seed = 5; for (const [x, z] of [[16.4, 7.6], [1.4, 10.5]]) { addBox(b, x - 1.7, x + 1.7, F, F + .45, z - .5, z + .5, 0x807b73); for (let k = 0; k < 4; k++) addBlob(b, { x: x - 1.2 + k * .8, y: F + .66, z, rx: .5, ry: .34, rz: .42, midHex: k % 2 ? 0x434d33 : 0x5a573b, jit: .3, seed: seed += 7 }); }
for (const [x, z] of [[.2, 14.6], [7.7, 14.7], [18.2, 14.6], [18.3, 6.6]]) { addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: F + 3.4, r0: .07, r1: .05, sides: 8, hex: frame }); slab(x - .32, x + .32, F + 3.4, F + 3.5, z - .16, z + .16, frame); slab(x - .27, x + .27, F + 3.36, F + 3.4, z - .12, z + .12, 0xffe9c6, GLOW); }
await finishModel(b, id, { fine: 1 });
