// Gwangju convention centre, 30 Sangmunuri-ro (2005): two long orange roof
// ribbons. The east one runs beside the white exhibition hall and bends into a
// raised wing over the plaza steps; the west one flares out to a pointed canopy
// on a splayed mast above an oval glass foyer. Between them lie a grey link roof
// and a solar skylight. Plan and colours follow the aerial picture and one public
// photo; the 31 m overall height is mapped. Roof levels and facade grids are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

// Axes: x east, z south. Ground at the pivot is y = 5.
const b = startModel(2005, [.62, .54, .4]), id = 'civic-gwangju-convention', G = 5;
const orange = 0xb9653a, white = 0xc3c6c5, grey = 0x8f989c, greyD = 0x666f75, sheet = 0xb2b9bb, frame = 0x59646b, glass = 0x49646f, stone = 0x8f887d, dark = 0x3a3431, solar = 0x2c3a4a;
const mix = (a, c, t) => a + (c - a) * t, q4 = (p, q, r, s, hex, k = 0) => addQuad(b, p, q, r, s, hex, k), lerp = (p, q, t) => p.map((v, i) => mix(v, q[i], t)), up = p => [p[0], p[1] + .07, p[2]], dn = (p, d) => [p[0], p[1] - d, p[2]];
// Wall from p to q (plan points), seen from outside with p on the left.
const wall = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), c = (q[0] - p[0]) / L, s = (q[1] - p[1]) / L; return { L, f: (u, y, d = 0) => [p[0] + c * u - s * d, y, p[1] + s * u + c * d] }; };
// Glazing grid; the top may slope from y1 to y2.
function glaze(p, q, y0, y1, cols, rows, { lit = .3, tint = glass, y2 = y1, d = 0 } = {}) {
  const { L, f } = wall(p, q), T = u => mix(y1, y2, u / L);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const a = i / cols * L, c = (i + 1) / cols * L, Y = (u, k) => mix(y0, T(u), k / rows), on = b.rng() < lit; q4(f(a, Y(a, j), d), f(c, Y(c, j), d), f(c, Y(c, j + 1), d), f(a, Y(a, j + 1), d), jitter(b, on ? 0x7f959b : tint, .16), on ? GLOW : 0); }
  for (let i = 0; i <= cols; i++) { const u = i / cols * L; q4(f(u - .09, y0, d + .12), f(u + .09, y0, d + .12), f(u + .09, T(u), d + .12), f(u - .09, T(u), d + .12), white); }
  for (let j = 0; j <= rows; j++) { const y = k => mix(y0, T(k * L), j / rows); q4(f(0, y(0) - .1, d + .15), f(L, y(1) - .1, d + .15), f(L, y(1) + .1, d + .15), f(0, y(0) + .1, d + .15), white); }
}
function clad(p, q, y0, y1, n, m, hex, y2 = y1, d = 0) {
  const { L, f } = wall(p, q), T = u => mix(y1, y2, u / L); q4(f(0, y0, d), f(L, y0, d), f(L, y2, d), f(0, y1, d), shade(hex, .62));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i / n * L + .05, c = (i + 1) / n * L - .05, Y = (u, k) => mix(y0, T(u), k / m); q4(f(a, Y(a, j) + .05, d + .04), f(c, Y(c, j) + .05, d + .04), f(c, Y(c, j + 1) - .05, d + .04), f(a, Y(a, j + 1) - .05, d + .04), jitter(b, hex, .045)); }
}
// Ribbon roof from paired edge points, seamed every few metres, with a white rim.
function ribbon(L, R, { cols = 3, seams = 2, rim = .9, soffit = true, sides = [1, 1] } = {}) {
  for (let i = 0; i < L.length - 1; i++) for (let k = 0; k < seams; k++) {
    const l0 = lerp(L[i], L[i + 1], k / seams), l1 = lerp(L[i], L[i + 1], (k + 1) / seams), r0 = lerp(R[i], R[i + 1], k / seams), r1 = lerp(R[i], R[i + 1], (k + 1) / seams);
    for (let c = 0; c < cols; c++) q4(lerp(l1, r1, c / cols), lerp(l1, r1, (c + 1) / cols), lerp(l0, r0, (c + 1) / cols), lerp(l0, r0, c / cols), jitter(b, orange, .05));
    for (let c = 0; c < cols; c++) { const m = (c + .5) / cols, w = .003; q4(up(lerp(l1, r1, m - w)), up(lerp(l1, r1, m + w)), up(lerp(l0, r0, m + w)), up(lerp(l0, r0, m - w)), shade(orange, .72)); }
    if (k === 0 && soffit) q4(dn(L[i], rim), dn(R[i], rim), dn(R[i + 1], rim), dn(L[i + 1], rim), 0x9a9088);
  }
  for (let i = 0; i < L.length - 1; i++) { if (sides[0]) q4(dn(L[i], rim), dn(L[i + 1], rim), L[i + 1], L[i], shade(orange, .8)); if (sides[1]) q4(dn(R[i + 1], rim), dn(R[i], rim), R[i], R[i + 1], shade(orange, .8)); }
  const l = L.at(-1), r = R.at(-1); q4(dn(l, rim), dn(r, rim), r, l, shade(orange, .8));
}
const top = (pts, y, hex) => { for (let i = 1; i < pts.length - 1; i++) addTri(b, [pts[0][0], y, pts[0][1]], [pts[i][0], y, pts[i][1]], [pts[i + 1][0], y, pts[i + 1][1]], hex); };

// ---- Exhibition hall, east: sheet roof in eleven bays with arched trusses.
const HX0 = -4, HX1 = 56.5, HZ0 = -108, HZ1 = 35, HY = G + 15, N = 11, bay = (HZ1 - HZ0) / N;
for (let i = 0; i < N; i++) {
  const z0 = HZ0 + i * bay, z1 = z0 + bay, m = z0 + bay * .62, y = x => HY + 1.6 * Math.sin(Math.max(0, Math.min(1, (x - HX0) / 47)) * Math.PI);
  for (let k = 0; k < 5; k++) { const a = HX0 + k * 9.4, c = a + 9.4; q4([a, y(a) + .2, z1], [c, y(c) + .2, z1], [c, y(c) + 1.1, m], [a, y(a) + 1.1, m], jitter(b, sheet, .03)); q4([a, y(a) + 1.1, m], [c, y(c) + 1.1, m], [c, y(c) + .2, z0], [a, y(a) + .2, z0], shade(sheet, .86)); }
  const zt = z0 + bay * .25, A = k => [HX0 + k * 47 / 8, HY + 1.2 + 5.4 * Math.sin(k / 8 * Math.PI), zt], B = k => [A(k)[0], HY + 1.3, zt];
  for (let k = 0; k < 8; k++) { addStrut(b, A(k), A(k + 1), .3, white); if (k) addStrut(b, B(k), A(k), .13, white); if (k && k < 7) addStrut(b, k < 4 ? A(k) : B(k), k < 4 ? B(k + 1) : A(k + 1), .1, white); }
  addStrut(b, B(0), B(8), .34, white);
}
addBox(b, HX0 + 47, HX1 + .6, HY - .6, HY + .9, HZ0 - .5, HZ1 + .5, 0xa9b0b2); for (let i = 0; i < 6; i++) addBox(b, 46, 51, HY + .9, HY + 2.6, HZ0 + 12 + i * 23, HZ0 + 17 + i * 23, i % 2 ? 0x8d9497 : 0xa4a9a8);
clad([HX1, HZ1], [HX1, HZ0], G + 6, HY, 12, 2, 0xa7aeb0); clad([HX1, HZ0], [HX0, HZ0], G + 6, HY, 7, 2, 0xa7aeb0); clad([HX1, HZ1], [HX1, HZ0], 0, G + 6, 12, 1, stone); clad([HX1, HZ0], [HX0, HZ0], 0, G + 6, 7, 1, stone);
const dock = wall([HX1, HZ1], [HX1, HZ0]).f;   // loading doors under a canopy
bar(b, dock, 2, 141, G + 5.6, G + 6, 0, 3.4, white);
for (let i = 0; i < 11; i++) { const u = 6.5 + i * 13; panel(b, dock, u - 3, u + 3, 1.5, G + 4.8, .1, 0x5e666a); for (let k = 0; k < 3; k++) panel(b, dock, u - 2.7, u + 2.7, G + .3 + k * 1.5, G + 1.7 + k * 1.5, .16, shade(0x8f8e86, 1 - k % 2 * .08)); }
clad([34.2, 47.5], [HX1, HZ1], 0, HY - 2, 3, 3, 0xa7aeb0); top([[HX0, HZ1], [20, 48], [34.2, 47], [HX1, HZ1]], HY - 2, grey);

// ---- East ribbon and the wing over the plaza.
const EL = [[-27, 9, -118], [-28, 15, -117], [-28, 19, -112.5], [-26, 21, -104], [-25.6, 24.5, -50], [-25.4, 27, -10], [-24.6, 29, 18], [-23, 30.2, 38], [-20.4, 31, 57]];
const ER = [[-3, 9, -118], [-3, 15, -117], [-3, 19, -112.5], [-3, 21.8, -104], [-3, 23.4, -50], [-1, 25, -14], [8.6, 26.6, 8], [20.5, 28, 28.6], [35, 29.4, 47]];
ribbon(EL, ER, { seams: 3, cols: 3 });
const A1 = [-19.3, 59.9], A2 = [27.5, 123.5], A3 = [78.3, 108.3], A4 = [34.2, 46.9];
ribbon([[-20.4, 31, 57], [28.5, 27.4, 125.6]], [[35, 29.4, 47], [81, 27.4, 109.6]], { seams: 9, cols: 3, rim: 1 });
for (let i = 0; i < 8; i++) { const p = ER[i], q = ER[i + 1]; if (i > 1) { const w = wall([q[0] - .3, q[2]], [p[0] - .3, p[2]]).f, L = wall([q[0], q[2]], [p[0], p[2]]).L; q4(w(0, HY - 2, 0), w(L, HY - 2, 0), w(L, p[1] - .8, 0), w(0, q[1] - .8, 0), white); } }
// Wing: a white beam with a glazed band, low shops at the root, posts at the end.
const W = wall(A1, A2), low = G + 6.6, band = G + 10.6, yT = u => mix(30, 26.4, u / W.L);
glaze(A1, A2, low, band, 26, 1, { lit: .55 }); clad(A1, A2, band, 30, 20, 4, 0xc6c7c4, 26.4);
clad(A2, A3, low, 26.4, 10, 4, 0xc6c7c4); glaze(A2, A3, low + 1, band, 14, 1, { lit: .4, d: .12 }); clad(A3, A4, low, 26.4, 11, 4, 0xb9bcba, 28.4); glaze(A3, A4, low + 1, low + 3.4, 18, 1, { d: .12, lit: .2 }); glaze(A3, A4, low + 7, low + 9.4, 18, 1, { d: .12, lit: .2 });
top([A1, A4, A3, A2].reverse(), low, 0x8d8780); { const u = [A1, A2, A3, A4]; q4(...[A1, A4, A3, A2].map(([x, z]) => [x, low, z]), 0x8d8780); }
const at = (u, v) => { const p = [mix(A1[0], A2[0], u), mix(A1[1], A2[1], u)], q = [mix(A4[0], A3[0], u), mix(A4[1], A3[1], u)]; return [mix(p[0], q[0], v), mix(p[1], q[1], v)]; };
const shop = [at(0, .06), at(.45, .06), at(.45, .94), at(0, .94)];
glaze(shop[0], shop[1], G - 1.8, low, 12, 2, { lit: .5 }); glaze(shop[1], shop[2], G - 1.8, low, 9, 2, { lit: .4 }); clad(shop[2], shop[3], 1, low, 6, 2, stone);
for (let i = 0; i < 2; i++) { const { f } = wall(shop[i], shop[i + 1]); panel(b, f, 0, wall(shop[i], shop[i + 1]).L, 0, G - 1.6, .2, stone); }
for (const u of [.56, .7, .84, .97]) for (const v of [.08, .92]) { const [x, z] = at(u, v); addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: low, r0: .6, r1: .6, sides: 10, hex: white, capTop: false }); }
// Broad stair from the plaza up to the terrace under the wing.
const SY = [2.4, G + 1.8], sx = (a, z) => [a, z];
{ const { f } = wall(at(.5, -.28), at(.99, -.28)), L = W.L * .49; for (let i = 0; i < 14; i++) { const y = mix(SY[0], SY[1], (i + 1) / 14), d = -i * .95; q4(f(0, 0, d), f(L, 0, d), f(L, y, d), f(0, y, d), shade(0x6d5d50, i % 2 ? 1.05 : .92)); q4(f(0, y, d), f(L, y, d), f(L, y, d - .95), f(0, y, d - .95), shade(0x75665a, 1.05)); }
  const e = (a, v) => at(a, v), p = [e(.5, -.03), e(.99, -.03), e(.99, .95), e(.5, .95)]; q4(...p.map(([x, z]) => [x, SY[1], z]), 0x857e74); for (const [i, j] of [[1, 2], [2, 3]]) { const w = wall(p[i], p[j]); panel(b, w.f, 0, w.L, 0, SY[1], 0, stone); } 
  for (const u of [0, L]) q4(f(u, 0, 0), f(u, 0, -13.3), f(u, SY[1], -13.3), f(u, SY[0], 0), stone), q4(f(u, SY[0], 0), f(u, SY[1], -13.3), f(u, 0, -13.3), f(u, 0, 0), stone); }
signText(b, W.f, '광주 컨벤션센터', W.L * .7, band + 7.6, 3.4, { d: .1, hex: 0x2b4a72, gap: .16 });
for (let i = 0; i < 3; i++) q4(W.f(W.L * .43 + i, band + 6 + i * .9, .09), W.f(W.L * .43 + 5 - i * .3, band + 7.4 + i * .9, .09), W.f(W.L * .43 + 4.8 - i * .3, band + 7.9 + i * .9, .09), W.f(W.L * .43 + i * .9, band + 6.7 + i * .9, .09), [0xc07a35, 0xb0582f, 0x8f3f2c][i]);

// ---- Link between the ribbons: grey roof, solar skylight, glazed plaza front.
const LY = G + 11.5;
top([[-55.5, -104], [-55.5, 66], [-49.6, 66], [-19.3, 60.4], [-25, 20], [-26, -104]], LY, grey);
{ const S = [[-41, -24.4, -106], [-41, -24.4, -40], [-40, -24.3, 0], [-36.5, -23.4, 24], [-30, -21.5, 42], [-23, -20.5, 54]];
  for (let i = 0; i < 5; i++) { const [a, c, z] = S[i], [e, g, w] = S[i + 1], n = [8, 5, 3, 2, 2][i]; for (let k = 0; k < n; k++) { const t = k / n, s = (k + 1) / n - .06 / n * 2, P = (p, q, h, m) => [mix(p, q, m), h, mix(z, w, m)]; q4(P(a, e, LY + .8, s), P(c, g, LY + 3.4, s), P(c, g, LY + 3.4, t), P(a, e, LY + .8, t), jitter(b, solar, .14)); }
    q4([a, LY, z], [e, LY, w], [e, LY + .8, w], [a, LY + .8, z], white); q4([a, LY + .3, z], [e, LY + .3, w], [g, LY + 2.9, w], [c, LY + 2.9, z], shade(white, .9)); } }
for (let i = 0; i < 9; i++) addBox(b, -54.6, -52.4, LY, LY + 1.3, -96 + i * 15, -92 + i * 15, 0x9aa1a2);
clad([-26, -106], [-56, -106], 0, LY + .6, 5, 3, 0x9fa5a6); 
glaze([-49.6, 64.6], [-19.8, 59.2], G - 1.6, LY - 1.6, 12, 3, { lit: .55 }); { const w = wall([-52, 65.8], [-19.3, 59.9]); panel(b, w.f, 0, w.L, 0, G - 1.5, 0, stone); bar(b, w.f, -3, w.L, LY - 1.6, LY + .5, -1, 1.2, white); bar(b, w.f, 5, 27, G + 2.6, G + 3, -1, 4.2, white);
  for (let i = 0; i < 4; i++) { panel(b, w.f, 8 + i * 4, 11.4 + i * 4, G - 1.45, G + 1.6, .1, 0x7e9094, GLOW); bar(b, w.f, 9.65 + i * 4, 9.75 + i * 4, G - 1.45, G + 1.6, .1, .2, frame); } }

// ---- West ribbon: strip along the link, flare to the street, pointed canopy.
const BR = [[-37, 12, -116], [-37, 18, -114.5], [-37, 20.5, -109], [-54.6, 22, -103], [-54.6, 23, -60], [-54.6, 23.5, -30], [-54.6, 23.8, -20], [-54.6, 24, -2], [-54.4, 24.2, 18], [-54, 24.2, 42], [-53, 23.6, 66], [-52, 22.6, 84]];
const BL = [[-70, 12, -116], [-70, 18, -114.5], [-70, 20, -109], [-69.5, 20.5, -103], [-69, 20.5, -60], [-72, 20, -33], [-98, 15.4, -20], [-98.5, 15.4, -4], [-92.4, 16, 17], [-80.6, 17.6, 42], [-65.6, 20, 67], [-52.6, 22.4, 84]];
ribbon(BL, BR, { seams: 2, cols: 3, rim: .7 });
// Skin folding down to the street, ending in a rising curve.
const skin = [[-98, 15.4, -20, 9], [-98.5, 15.4, -4, 8.6], [-95.6, 15.7, 7, 9], [-92.4, 16, 17, 11], [-86.6, 16.8, 29.5, 14.6], [-80.6, 17.6, 42, 16.9]];
for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) { const E = ([x, y, z, l], t) => [x - 1.7 * Math.sin(t * Math.PI / 2), mix(y, l, t), z], p = skin[i], q = skin[i + 1]; q4(E(p, (k + 1) / 3), E(q, (k + 1) / 3), E(q, k / 3), E(p, k / 3), jitter(b, orange, .05)); }
clad([-70, -21.4], [-98, -20.6], G + 9, 15.4, 3, 1, orange); 
// Dark timber deck of louvres set into the flare.
// Roof surface at depth z, share m from the west edge.
const row = z => { let i = 6; while (BL[i + 1][2] < z) i++; const t = (z - BL[i][2]) / (BL[i + 1][2] - BL[i][2]), l = lerp(BL[i], BL[i + 1], t), k = BR.findIndex(p => p[2] >= z), r = lerp(BR[k - 1], BR[k], (z - BR[k - 1][2]) / (BR[k][2] - BR[k - 1][2])); return m => { const p = lerp(l, r, m); p[1] += .12; return p; }; };
{ const n = 19; for (let i = 0; i < n; i++) { const z0 = -19.6 + i * 3, z1 = z0 + 3, a = row(z0), c = row(z1), h = p => [p[0], p[1] + .3, p[2]], l = z => .13 + .0016 * (z + 20); for (let k = 0; k < 2; k++) { const m = k / 2, o = (k + 1) / 2, M = (f, z, t) => f(mix(l(z), .975, t)); q4(M(c, z1, m), M(c, z1, o), M(a, z0, o), M(a, z0, m), 0x221b18); const e = row(z0 + .5), g = row(z0 + 2.5); q4(h(M(g, z1, m)), h(M(g, z1, o)), h(M(e, z0, o)), h(M(e, z0, m)), jitter(b, 0x4a372d, .14)); } } }
// East glass wall above the link roof.
glaze([-55, 62], [-55, -20], LY, 23, 20, 1, { lit: .3, d: 0, y2: 22.8 }); glaze([-55, -20], [-55, -102], LY, 22.8, 14, 1, { lit: .15, y2: 21.2 });
// Oval glass foyer on a rounded deck.
const oval = [[-94, 8], [-90, 20], [-83, 33], [-74, 46], [-65, 56], [-57.5, 60.5], [-52, 60]], deck = [[-98, 6], [-93.6, 21], [-86, 36], [-76.5, 51], [-66.5, 63.5], [-57, 69.5], [-50, 68], [-49, 62]], oy = [15.4, 15.9, 16.8, 18, 19.4, 21, 22.6];
for (let i = 0; i < 6; i++) glaze(oval[i], oval[i + 1], G + 4.6, oy[i], 3, 3, { lit: .5, y2: oy[i + 1] });
for (let i = 0; i < 7; i++) { const p = deck[i], q = deck[i + 1], { L, f } = wall(p, q); panel(b, f, 0, L, 0, G - 1, 0, stone); glaze(p, q, G - 1, G + 3, 4, 1, { lit: .35, d: -1.2 }); bar(b, f, 0, L, G + 2.8, G + 5.4, -1.4, .2, white); const o = oval[Math.min(i, 5)], n = oval[Math.min(i + 1, 6)]; q4([p[0], G + 4.7, p[1]], [q[0], G + 4.7, q[1]], [n[0], G + 4.7, n[1]], [o[0], G + 4.7, o[1]], 0x99958c); addStrut(b, f(0, G + 5.4, 0), f(0, G + 6.3, 0), .06, frame); addStrut(b, f(0, G + 6.3, 0), f(L, G + 6.3, 0), .07, white); }
for (const [z, m] of [[70, .4], [77, .6], [69, .85], [63, .3]]) { const p = row(z)(m); p[1] -= .7; addStrut(b, [-56.4, 3, 74.5], p, .4, white); }
addBox(b, -57.8, -55, 1, 11, 73.4, 75.6, 0xa9adab); addPolyFrustum(b, { cx: -56, cz: 73, y0: 1, y1: G - .2, r0: 4.4, r1: 4.2, sides: 14, hex: 0x504a45 });
// North-west hall with five fan-shaped solar sheds.
const NW = [[-101, -110], [-102.5, -80], [-102, -50], [-99.6, -21]];
for (let i = 0; i < 3; i++) { const p = NW[i], q = NW[i + 1]; clad(p, q, G + 5.4, G + 9.4, 4, 2, 0xa9b0b2); glaze(p, q, G - 1.5, G + 5.4, 8, 2, { lit: .3 }); panel(b, wall(p, q).f, 0, wall(p, q).L, 0, G - 1.4, .1, stone); q4([p[0] - .4, G + 9.4, p[1]], [q[0] - .4, G + 9.4, q[1]], [-69, G + 12.6, q[1]], [-69, G + 12.6, p[1]], jitter(b, grey, .04)); }
clad([-56, -110], [-101, -110], 0, G + 9.4, 8, 3, 0xa9b0b2, G + 9.4); clad([-37, -110], [-56, -110], 0, 18.6, 3, 3, 0xa9b0b2); clad([-56, -110.05], [-70, -110.05], G + 9.4, 18.6, 2, 1, 0xa9b0b2);
for (let i = 0; i < 5; i++) { const z = -89 + i * 12.6, A = [-95.6, G + 10.6, z], B = [-69.4, G + 13, z + 3.6], C = [-69.4, G + 16.2, z - 3.6]; for (let k = 0; k < 3; k++) q4(lerp(A, B, k / 3 + .01), lerp(A, B, (k + 1) / 3 - .01), lerp(A, C, (k + 1) / 3 - .01), lerp(A, C, k / 3 + .01), jitter(b, solar, .12)); addTri(b, A, C, [-69.4, G + 12.6, z - 3.8], white); addTri(b, B, [-69.4, G + 12.6, z + 3.6], C, white); addTri(b, B, C, [-69.4, G + 12.6, z - 3.6], white); }
q4([-69.2, G + 12, -22], [-69.2, G + 12, -109], [-69.2, 20.2, -109], [-69.2, 19.6, -22], white); q4([-69.2, 20.2, -109], [-69.2, G + 12, -109], [-69.2, G + 12, -22], [-69.2, 19.6, -22], white);
await finishModel(b, id, { quantum: .004, fine: 1 });
