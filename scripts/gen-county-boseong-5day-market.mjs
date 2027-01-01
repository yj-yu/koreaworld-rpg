// Boseong Hyangto Market ("Nokchagol"), Boseong-eup: three white membrane vaults over the lanes between four low rows of shops.
// Plan: mapped outlines and the aerial view (vaults 68, 113 and 113 m long). Seen in one public photograph: white fabric on round steel arches,
// tan brick below teal window frames, louvred curbs, round columns, an asphalt lane and the long name board. Heights are estimates.
// Model x runs across the lanes to the south-west, -z to the south-east. Real ground is y = 1.5 at the pivot and follows the terrain.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(275, [.74, .6, .4]), id = 'county-boseong-5day-market';
const gx = [-40, -30, -20, -10, 0, 10, 20, 30, 40], gz = [-72, -60, -45, -30, -15, 0, 15, 30, 45, 60];
const gh = [[0, -.2, -.3, .2, .5, .8, 1, 1.6, 2], [.6, .4, .4, .7, .8, .7, .8, 1.3, 1.7], [1.3, 1, 1, .9, .7, .7, .7, .7, .8], [1.8, 1.7, 1.8, 1.1, .6, .5, .6, .8, .8], [1.7, 1.8, 1.4, .4, -.2, -.4, 0, .6, .8], [1.7, 1.8, 1.3, .4, 0, -.4, -.4, 0, .5], [1.8, 1.6, 1.1, .8, .6, .1, -.2, .1, .7], [1.8, 1.7, 1.1, .7, .7, .6, .6, 1.2, 2.1], [1.7, 1.8, 1.7, 1.5, 1.7, 1.5, 1.4, 1.9, 2.9], [2.5, 2.4, 2.3, 2.1, 2.6, 2.9, 3.2, 3.7, 4.3]];
const cell = (g, v) => { let i = 0; while (i < g.length - 2 && v > g[i + 1]) i++; return [i, Math.max(0, Math.min(1, (v - g[i]) / (g[i + 1] - g[i])))]; };
const G = (x, z) => { const [i, s] = cell(gx, x), [j, t] = cell(gz, z), m = (p, q, k) => p + (q - p) * k; return 1.5 + m(m(gh[j][i], gh[j][i + 1], s), m(gh[j + 1][i], gh[j + 1][i + 1], s), t); };
const white = 0xe3e3dd, steel = 0xb4b8b8, wall = 0xc9c5b9, brick = 0xb08d66, teal = 0x4b8483, louvre = 0x7d8688, roofHex = 0x9b9891, dark = 0x3b4648, SH = 4.1;
const both = (q, hex, under = hex) => { addQuad(b, ...q, hex); addQuad(b, ...q.slice().reverse().map(v => [v[0], v[1] - .03, v[2]]), under); };

// Lanes: centre x, half width of the vault, half width of the road, z range (front end first), rise.
const lanes = [{ c: -23.4, r: 7.4, w: 7.1, a: 34, e: 56.3, z0: -11.6, z1: 56.3, h: 4.3 }, { c: -1.1, r: 7.1, w: 6.6, z0: -57, z1: 57.4, h: 4.5 }, { c: 22.9, r: 5.9, w: 4.4, z0: -57, z1: 54.6, h: 3.9 }];
// Rows of shops: x range, runs in z, which sides open.
const rows = [{ x0: -36.4, x1: -30.5, runs: [[-11.6, 56.3]], sides: 'LR' }, { x0: -16.3, x1: -9.2, runs: [[-11.6, 56.3]], sides: 'LR' }, { x0: 5.4, x1: 18.4, runs: [[-57, -3.6], [2, 52]], sides: 'LR' }, { x0: 27.4, x1: 35.4, runs: [[-57, -4.6], [2, 51]], sides: 'LR' }];

for (const L of lanes) { // asphalt with a pale centre line and drains, laid on the slope
  const n = Math.round((L.z1 - L.z0) / 11); for (let j = 0; j < n; j++) { const z0 = L.z0 + j * (L.z1 - L.z0) / n, z1 = z0 + (L.z1 - L.z0) / n; for (const [p, q, hex, up] of [[-L.w, 0, 0x5e5f61, .06], [0, L.w, 0x5e5f61, .06], [-L.w + 1.4, -L.w + 1.52, 0xc9c8c2, .075], [L.w - 1.52, L.w - 1.4, 0xc9c8c2, .075]]) { const P = (x, z) => [L.c + x, G(L.c + x, z) + up, z]; addQuad(b, P(p, z1), P(q, z1), P(q, z0), P(p, z0), jitter(b, hex, .05)); } }
}
const trades = ['녹차', '국밥', '꼬막', '떡', '채소', '생선', '반찬', '과일', '녹돈', '쌀', '참기름', '건어물'], hues = [0xc2a24a, 0x5a7e58, 0x8d4a3a, 0xd6d0c2, 0x43656f, 0xbfb9ab], goods = [0x6f8450, 0x9a4030, 0xb8752e, 0xc6bda0, 0x8a6b45];
let s = 0;
for (const R of rows) for (const [z0, z1] of R.runs) {
  const n = Math.round((z1 - z0) / 6.8), W = (z1 - z0) / n, xc = (R.x0 + R.x1) / 2;
  for (let i = 0; i < n; i++) {
    const a = z0 + i * W, c = a + W, zc = (a + c) / 2, y = G(xc, zc), T = y + SH;
    addBox(b, R.x0, R.x1, 0, T, a, c, wall); // the unit
    addQuad(b, [R.x0 + .25, T + .03, c - (i < n - 1 ? 0 : .25)], [R.x1 - .25, T + .03, c - (i < n - 1 ? 0 : .25)], [R.x1 - .25, T + .03, a + (i ? 0 : .25)], [R.x0 + .25, T + .03, a + (i ? 0 : .25)], jitter(b, roofHex, .05));
    if (i % 9 === 1) addBox(b, xc - .9, xc + .9, T, T + .85, zc - .6, zc + .6, 0x8c9192);
    for (const e of BOTH) {
      const lane = lanes.find(L => Math.abs((e < 0 ? R.x0 : R.x1) - L.c) < L.r + 1.2), f = wallFrame(e > 0 ? 'right' : 'left', 0, e > 0 ? R.x1 : R.x0, zc), k = s++, u = W / 2, g = Math.max(y - .3, G(e > 0 ? R.x1 + .5 : R.x0 - .5, zc));
      panel(b, f, -u, u, g - .5, g + .85, .03, jitter(b, brick, .07)); // brick wainscot
      if (!lane && k % 4 !== 0) { panel(b, f, -u * .6, u * .2, g + 1.3, g + 2.5, .03, jitter(b, 0x4d6468, .15)); continue; }
      panel(b, f, -u + .25, u - .25, g + .85, g + 2.75, .06, teal); // teal frames
      const m = 3; for (let q = 0; q < m; q++) { const p = -u + .33 + q * (2 * u - .6) / m, on = (q + k) % 4 === 0; panel(b, f, p, p + (2 * u - .6) / m - .08, g + (q === 1 ? .1 : .95), g + 2.1, .075, on ? 0xb39d72 : jitter(b, 0x4a6066, .16), on ? GLOW : 0); } panel(b, f, -u + .33, u - .33, g + 2.17, g + 2.67, .075, jitter(b, 0x5b7276, .1));
      if (!lane) continue;
      const hue = hues[k * 5 % 6]; panel(b, f, -u + .2, u - .2, g + 2.95, g + 3.75, .1, hue); if (k % 3 === 0) signText(b, f, trades[k * 7 % 12], 0, g + 3.08, .5, { d: .12, hex: hue > 0xb00000 ? 0x4a3527 : 0xeee6d4, gap: .4 });
      if (k % 3 === 1) { const q = 0, p = -.6; if (lane.w > 5) bar(b, f, p - .6, p + .6, g, g + .55, .4, 1.3, 0x8a7355); panel(b, f, p - .5, p + .5, g + .56, g + .85, .9, goods[(q + k) % 5]); }
    }
  }
}

for (const R of rows) for (const [z0, z1] of R.runs) for (const e of BOTH) { const xc = (R.x0 + R.x1) / 2, z = e > 0 ? z1 : z0, f = wallFrame(e > 0 ? 'front' : 'back', 0, xc, z), u = (R.x1 - R.x0) / 2, y = G(xc, z); panel(b, f, -u, u, y - 1, y + .95, .03, brick); panel(b, f, -u + .7, u - .7, y + 1.05, y + 2.4, .03, 0x4a6268); } // end walls

// Vaults: white fabric bulging a little between round steel arches, on louvred curbs or lattice trusses.
for (const [li, L] of lanes.entries()) {
  const K = 7, n = Math.round((L.z1 - L.z0) / 7.4), W = (L.z1 - L.z0) / n, S = z => G(L.c, z) + 5.35;
  const P = (t, z, out = 0) => { const a = Math.PI * t; return [L.c - Math.cos(a) * (L.r + out), S(z) + Math.sin(a) * (L.h + out), z]; };
  for (let i = 0; i < n; i++) { const z0 = L.z0 + i * W, zm = z0 + W / 2, z1 = z0 + W; for (let k = 0; k < K; k++) { for (const [a, c, p, q] of [[z0, zm, 0, .34], [zm, z1, .34, 0]]) addQuad(b, P(k / K, c, q), P((k + 1) / K, c, q), P((k + 1) / K, a, p), P(k / K, a, p), jitter(b, white, .02)); addQuad(b, P(k / K, z0, -.03), P((k + 1) / K, z0, -.03), P((k + 1) / K, z1, -.03), P(k / K, z1, -.03), 0xd2d3ce); } }
  for (let i = 0; i <= n; i++) { const z = L.z0 + i * W, h = .11, end = i === 0 || i === n, hex = end ? 0xd8d8d4 : steel, o = end ? .34 : -.03, d = end ? .5 : .28;
    for (let k = 0; k < K; k++) { const A = P(k / K, z, o), B = P((k + 1) / K, z, o), C = P((k + 1) / K, z, o - d), D = P(k / K, z, o - d), at = (v, e) => [v[0], v[1], v[2] + e * h]; if (!end) { addQuad(b, at(D, 0), at(C, 0), at(B, 1), at(A, 1), hex); addQuad(b, at(C, 0), at(D, 0), at(A, -1), at(B, -1), hex); continue; } addQuad(b, at(D, 1), at(C, 1), at(B, 1), at(A, 1), hex); addQuad(b, at(C, -1), at(D, -1), at(A, -1), at(B, -1), hex); addQuad(b, at(D, -1), at(C, -1), at(C, 1), at(D, 1), hex); addQuad(b, at(A, 1), at(B, 1), at(B, -1), at(A, -1), hex); } }
  for (const e of BOTH) for (let i = 0; i < n; i++) { const z0 = L.z0 + i * W, z1 = z0 + W, x = L.c + e * (L.r - .06), y0 = S(z0), y1 = S(z1), truss = e < 0 || (li === 2);
    if (truss) { const tie = (p, m, r, q, h, hex = steel) => both([[x, m - h, p], [x, q - h, r], [x, q + h, r], [x, m + h, p]], hex); tie(z0, y0, z1, y1, .11); tie(z0, y0 - .95, z1, y1 - .95, .1); for (let q = 0; q < 2; q++) { const p = z0 + q * W / 2, r = p + W / 2, up = q ? 0 : -.95; tie(p, S(p) + up, r, S(r) - .95 - up, .07); } }
    else both([[x, y0 - 1.25, z0], [x, y1 - 1.25, z1], [x, y1, z1], [x, y0, z0]], i % 2 ? 0x5b8d8d : louvre);
    const zc = z0, cx = L.c + e * (L.r - .3); if (i % 2 === 0 || i === n - 1) { const zz = i === n - 1 && i % 2 ? z1 - .3 : zc + .3; addPolyFrustum(b, { cx, cz: zz, y0: G(cx, zz) - .4, y1: S(zz), r0: .17, r1: .17, sides: 6, hex: 0xd3d4d1, capTop: false }); } }
  for (let i = 1; i < n; i += 3) { const z = L.z0 + i * W; addPolyFrustum(b, { cx: L.c, cz: z, y0: S(z) + L.h - 1.15, y1: S(z) + L.h - .95, r0: .32, r1: .12, sides: 6, hex: 0xffecc4, bucket: GLOW, capBot: true }); }
}
// Flat fabric across the cross lane, and over the south-east end of the first row.
for (const [x0, x1, z0, z1] of [[5.4, 18.2, -4.2, 2.6], [27.8, 35.4, -5.2, 2.6], [-16.3, -9.2, -14.5, -11.6]]) { const q = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]].map(([x, z]) => [x, G(x, z) + 5.25, z]); both(q, white, 0xd0d1cc); for (const [x, y, z] of q) addStrut(b, [x + (x > 20 ? -.2 : .2), 0, z], [x + (x > 20 ? -.2 : .2), y, z], .09, steel); }

// Goods laid out on mats along the middle of the lanes, some under parasols.
for (const L of lanes) for (let i = 0; i < Math.round((L.z1 - L.z0) / 10); i++) { const z = L.z1 - 8 - i * 9.6, x = L.c + (i % 2 ? .9 : -.8), y = G(x, z) + .07; addQuad(b, [x - 1.2, y + .03, z + 1.6], [x + 1.2, y + .03, z + 1.6], [x + 1.2, y + .03, z - 1.6], [x - 1.2, y + .03, z - 1.6], i % 3 ? 0x4c6f86 : 0x93998f); for (let k = 0; k < 4; k += 1 + i % 2) { const c = goods[(i * 3 + k) % 5], X = x - .65 + (k % 2) * 1.3, Z = z - .85 + (k > 1 ? 1.6 : 0); addBox(b, X - .45, X + .45, y, y + .34 + (k % 3) * .08, Z - .4, Z + .4, jitter(b, c, .15)); }
  if (i % 3 === 1) { addStrut(b, [x, y, z], [x, y + 2.5, z], .035, dark); addPolyFrustum(b, { cx: x, cz: z, y0: y + 2, y1: y + 2.55, r0: 1.5, r1: .05, sides: 8, hex: i % 2 ? 0x3f6d92 : 0xa8483c }); } }

// Name boards at both ends of the middle lane.
for (const [side, z] of [['front', 57.4], ['back', -57]]) { const f = wallFrame(side, .35, -1.1, z), y = G(-1.1, z) + 4.85, U = 6.6;
  addBox(b, -1.1 - U, -1.1 + U, y, y + 1.55, z - .25, z + .25, 0x8b8b82, 0, { bottom: true }); panel(b, f, -U, U, y, y + 1.55, 0, 0xe6e1cd, GLOW); for (const [p, q] of [[y, y + .07], [y + 1.48, y + 1.55]]) panel(b, f, -U, U, p, q, .012, 0x9b9a90);
  signText(b, f, '녹차골', -3.3, y + .42, .66, { d: .03, hex: 0x35806a, gap: .1, w: .13 }); signText(b, f, '보성향토시장', 1.35, y + .3, .98, { d: .03, hex: 0x3a55a0, gap: .1, w: .13 });
  for (let k = 0; k < 8; k++) { const a = Math.PI * k / 8, c = Math.PI * (k + 1) / 8, p = (t, d) => f(Math.cos(t) * 1.75, y + 1.55 + Math.sin(t) * 1.1, d); addQuad(b, f(0, y + 1.55, 0), p(a, 0), p(c, 0), f(0, y + 1.55, 0), 0xa5a49e); addQuad(b, f(0, y + 1.55, -.4), p(c, -.4), p(a, -.4), f(0, y + 1.55, -.4), 0x94938d); addQuad(b, p(a, -.4), p(c, -.4), p(c, 0), p(a, 0), 0x8b8a85); }
  signText(b, f, '녹차수도 보성', 0, y + 1.72, .4, { d: .02, hex: 0x2f5560, gap: .06, w: .13 });
  for (const e of BOTH) { const x = -1.1 + e * (U + .2); addPolyFrustum(b, { cx: x, cz: z, y0: G(x, z) - .5, y1: y + 1.9, r0: .24, r1: .24, sides: 8, hex: 0xdcdcd8 }); } }
await finishModel(b, id, { indoors: 6, fine: 1, quantum: .002 });
