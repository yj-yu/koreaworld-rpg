// International Convention Center Jeju, Jungmun. The plan follows the aerial
// picture: one great ellipse (roof about 158 by 100 m, long axis 32 degrees east of
// north) with a broad white rim, a grey metal roof and two fields of solar panels
// either side of a central seam; a round tower with a glass dome at the south-west
// end, an L-shaped annex beside it, a low podium with a green roof terrace along
// the south-east road, a canopy to the north-east and a footbridge to the
// north-west. Mapped height 35 m. Storeys, facade joinery, doors are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2003, [.6, .55, .43]), id = 'civic-jeju-icc', G = 1.5;
const F = 3.6, H = 5.3, FL = 5, E = F + FL * H, T = E + 1.9, TOP = 36.5;   // hall floor, storey, eaves, roof edge, top
const white = 0xc9cccb, alu = 0xa5adb0, dark = 0x434c51, glass = 0x476676, sea = 0x3f6379, basalt = 0x55565a, metal = 0x959ea2, stone = 0x8d8a83, deckGreen = 0x4d8069;
// Offsets from the old map pin (x east, z south) to model axes: +X along the ellipse, +Z east-south-east.
const PX0 = -39.5, PZ0 = 1, RY = 1.01, cc = Math.cos(RY), ss = Math.sin(RY), W = (x, z) => [(x - PX0) * cc - (z - PZ0) * ss, (x - PX0) * ss + (z - PZ0) * cc];

const wall = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ex = (q[0] - p[0]) / l, ez = (q[1] - p[1]) / l, f = (u, y, d = 0) => [p[0] + ex * u - ez * d, y, p[1] + ez * u + ex * d]; f.L = l; return f; };
const pane = (f, u0, u1, y0, y1, d, lit = .2, hex = glass) => { const on = b.rng() < lit; panel(b, f, u0, u1, y0, y1, d, on ? shade(0x64828e, .9 + b.rng() * .2) : jitter(b, hex, .13), on ? GLOW : 0); };
const outward = P => { let a = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a > 0 ? [...P].reverse() : P; };
const mid = P => P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]);
// Flat-roofed block on any convex plan. under: also close the bottom (canopies, bridges).
const block = (P0, y0, y1, side, top, under = false) => { const P = outward(P0), m = mid(P); P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if (side !== null) panel(b, wall(p, q), 0, Math.hypot(q[0] - p[0], q[1] - p[1]), y0, y1, 0, side); addTri(b, [m[0], y1, m[1]], [p[0], y1, p[1]], [q[0], y1, q[1]], top); if (under) addTri(b, [m[0], y0, m[1]], [q[0], y0, q[1]], [p[0], y0, p[1]], shade(side, .8)); }); return P; };
const ring = (at, n, y0, y1, k0, k1, hex) => { for (let i = 0; i < n; i++) { const [a, c, e, g] = [at(i, k0), at(i + 1, k0), at(i, k1), at(i + 1, k1)]; addQuad(b, [e[0], y0, e[1]], [g[0], y0, g[1]], [g[0], y1, g[1]], [e[0], y1, e[1]], hex); addQuad(b, [a[0], y1, a[1]], [e[0], y1, e[1]], [g[0], y1, g[1]], [c[0], y1, c[1]], hex); addQuad(b, [e[0], y0, e[1]], [a[0], y0, a[1]], [c[0], y0, c[1]], [g[0], y0, g[1]], shade(hex, .8)); } };

// 1. Great ellipse: glass wall in five tall bands under an oversailing white rim.
const A = 75, B = 46, N = 80, ell = (i, k = 0) => { const a = -i / N * 6.28319; return [Math.cos(a) * (A + k), Math.sin(a) * (B + k)]; };
for (let i = 0; i < N; i++) {
  const f = wall(ell(i), ell(i + 1)), L = f.L; panel(b, f, 0, L, 0, F + .5, .12, basalt); panel(b, f, 0, L, F, E, -.06, sea);
  for (let j = 0; j < FL; j++) { const y = F + j * H; pane(f, .06, L - .06, y + .55, y + H, .02, j ? .14 : .4, sea); }
  panel(b, f, L / 2 - .05, L / 2 + .05, F + .5, E, .06, alu); bar(b, f, -.09, .09, F + .5, E, 0, i % 4 ? .2 : .5, i % 4 ? alu : white);
}
for (let j = 1; j < FL; j++) ring(ell, N, F + j * H - .05, F + j * H + .5, 0, .45, white);
ring(ell, N, F + .3, F + .55, 0, .5, stone);
for (let i = 2; i < N; i += 5) { const [x, z] = ell(i, 2.3); addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: E, r0: .36, r1: .3, sides: 8, hex: white, capTop: false }); }
// Rim, gutter, then the shallow metal shell.
ring(ell, N, E, T, -.2, 4, white); ring(ell, N, E + .55, E + .8, 3.95, 4.06, shade(metal, .75));
for (let i = 0; i < N; i++) { const [p, q, a, c] = [ell(i, 3.2), ell(i + 1, 3.2), ell(i, -1.6), ell(i + 1, -1.6)]; addQuad(b, [p[0], T + .02, p[1]], [q[0], T + .02, q[1]], [c[0], T + 1.15, c[1]], [a[0], T + 1.15, a[1]], 0xd3d5d3); addQuad(b, [a[0], T + 1.15, a[1]], [c[0], T + 1.15, c[1]], [c[0] * .985, T + .7, c[1] * .985], [a[0] * .985, T + .7, a[1] * .985], 0x565d60);
  if (i % 3 === 1) { const m = ell(i + .5, 2); addBox(b, m[0] - .3, m[0] + .3, E - .05, E, m[1] - .3, m[1] + .3, 0xffe9c6, GLOW, { bottom: true, top: false }); } }
const top = (x, z) => { const r = Math.min(1, (x / (A - 1.6)) ** 2 + (z / (B - 1.6)) ** 2); return T + .7 + (TOP - T - 1.3) * (1 - r); };
const grid = (i, k) => { const [x, z] = ell(i, -2); return [x * k, top(x * k, z * k), z * k]; }, KR = [1, .8, .55, .28];
for (let i = 0; i < N; i += 2) { for (let k = 0; k < 3; k++) addQuad(b, grid(i, KR[k]), grid(i + 2, KR[k]), grid(i + 2, KR[k + 1]), grid(i, KR[k + 1]), jitter(b, metal, .03)); addTri(b, grid(i, .28), grid(i + 2, .28), [0, top(0, 0), 0], metal); }
// Central seam and cross seams.
for (let x = -70; x < 70; x += 10) { const p = [x, top(x, 0) + .14, 0], q = [x + 10, top(x + 10, 0) + .14, 0]; addQuad(b, [p[0], p[1], .55], [q[0], q[1], .55], [q[0], q[1], -.55], [p[0], p[1], -.55], 0xb9bfc1); }
// Solar fields: rows across the roof, 2.5 m apart.
for (const [z0, z1] of [[-33.6, -1.4], [1.4, 34.4]]) for (let r = 0; r < 26; r++) { const x = -24.4 + r * 2.5, n = 3; for (let k = 0; k < n; k++) { const a = z0 + (z1 - z0) * k / n + .12, c = z0 + (z1 - z0) * (k + 1) / n - .12, y = Math.max(top(x, a), top(x, c)) + .25, hex = jitter(b, 0x2c3440, .12);
  addQuad(b, [x, y, a], [x, y, c], [x + 1.75, y + .42, c], [x + 1.75, y + .42, a], hex); addQuad(b, [x + 1.75, y - .3, c], [x + 1.75, y - .3, a], [x + 1.75, y + .42, a], [x + 1.75, y + .42, c], 0x7d8488); } }

// 2. Round tower with a glass dome.
{ const [cx, cz] = W(-98.3, 69), K = 28, R = 10.4, t = F + 17.6, y0 = F + 3, rim = (i, k = 0) => { const a = -i / K * 6.28319; return [cx + Math.cos(a) * (R + k), cz + Math.sin(a) * (R + k)]; };
  for (let i = 0; i < K; i++) { const f = wall(rim(i), rim(i + 1)), L = f.L; panel(b, f, 0, L, 0, y0 + .5, .1, basalt); panel(b, f, 0, L, y0, t, -.06, glass); for (let j = 0; j < 4; j++) pane(f, .05, L - .05, y0 + .5 + j * 3.85, y0 + 3.75 + j * 3.85, .02, .35); bar(b, f, -.07, .07, y0 + .5, t, 0, .24, white);
    for (const [r0, r1, h, hex] of [[8.6, 6.6, 1.9, 0x3f7478], [6.6, 3.6, 3.1, 0x4a8285], [3.6, 0, 3.8, 0x568d8e]]) { const y1 = { 8.6: .9, 6.6: 1.9, 3.6: 3.1 }[r0], p = (j, r, y) => { const a = -j / K * 6.28319; return [cx + Math.cos(a) * r, t + y, cz + Math.sin(a) * r]; }; if (r1) addQuad(b, p(i, r0, y1), p(i + 1, r0, y1), p(i + 1, r1, h), p(i, r1, h), jitter(b, hex, .1)); else addTri(b, p(i, r0, y1), p(i + 1, r0, y1), p(0, 0, h), hex); if (i % 4 === 0) addStrut(b, p(i, r0, y1 + .04), p(i, r1, h + .04), .09, white); } }
  for (let j = 1; j < 4; j++) ring(rim, K, y0 + j * 3.85 - .15, y0 + j * 3.85 + .45, 0, .4, white); ring(rim, K, t, t + .9, -1.9, 1.9, white); ring(rim, K, t + .9, t + 1.15, -2, -1.6, alu); }
// L-shaped annex beside the tower.
for (const P of [[[-94.5, 81], [-86.5, 74], [-72, 94.5], [-77.5, 100.5]], [[-78, 93], [-68, 84.2], [-65, 89.8], [-73, 97.5]]]) { const Q = P.map(p => W(...p)), m = mid(Q), I = outward(Q.map(p => [m[0] + (p[0] - m[0]) * .92, m[1] + (p[1] - m[1]) * .92])); I.forEach((p, i) => { const f = wall(p, I[(i + 1) % 4]), n = Math.max(1, Math.round(f.L / 3)); panel(b, f, 0, f.L, 0, 10.7, -.05, 0x7f8c90); for (let k = 0; k < n; k++) pane(f, k * f.L / n + .1, (k + 1) * f.L / n - .1, 6.9, 10.5, 0, .3); }); block(Q, 10.7, 11.4, white, 0xcfd1ce, true); }
{ const P = [W(-88, 69), W(-80, 66), W(-56, 79), W(-66, 84)]; block(P, 0, 5.2, basalt, 0x55633f); for (let i = 0; i < 9; i++) { const [x, z] = W(-83 + i * 2.7, 70 + (i % 3) * 3 + i * .6); addBlob(b, { x, y: 5.5, z, rx: 1.3, ry: .8, rz: 1.1, hex: [0x44562f, 0x55643a][i % 2], jit: .2, sub: 0, seed: 30 + i }); } }

// 3. Podium along the south-east road: green roof terrace, long glazed gallery.
const PT = 9.6, Q0 = W(33.2, 18.6), Q1 = W(-50.5, 92.4);
{ const P = [W(12, -20), W(21, -20), W(41, 4), Q0, Q1, W(-58.5, 84), W(-40, 48)], I = [W(-20, 0)]; block([P[0], P[1], P[2], Q0], 0, PT, 0xb3b0a6, deckGreen); block([P[0], Q0, W(-8.6, 55.4), W(-20, 20)], 0, PT, null, deckGreen); block([W(-20, 20), W(-8.6, 55.4), Q1, P[5], P[6]], 0, PT, 0xb3b0a6, 0x9b9d93);
  const f = wall(Q1, Q0), L = f.L, n = 30; panel(b, f, 0, L, 0, PT, 0, 0x6f7678); panel(b, f, 0, L, 0, 4.5, .1, basalt); for (let i = 0; i < n; i++) { pane(f, i * L / n + .12, (i + 1) * L / n - .12, 4.6, PT - .5, .05, .35); if (i % 2 === 0) bar(b, f, i * L / n - .16, i * L / n + .16, 1, PT + 3.3, 1.2, 1.55, white); }
  bar(b, f, 0, L, PT - .4, PT + .15, 0, 1.7, white); bar(b, f, 6, L - 2, PT + 3.3, PT + 3.65, -3.6, 1.8, white); { const u = wall(Q0, Q1); panel(b, u, 2, L - 6, PT + 3.3, PT + 3.65, 3.6, white); } addQuad(b, f(6, PT + 3.3, -3.6), f(L - 2, PT + 3.3, -3.6), f(L - 2, PT + 3.3, 1.8), f(6, PT + 3.3, 1.8), 0xaeb1ac);
  for (let i = 0; i < 12; i++) { const p = f(8 + i * (L - 12) / 11, 0, -3.2); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: PT, y1: PT + 3.3, r0: .16, r1: .16, sides: 6, hex: white, capTop: false }); }
  // Entrance from the lower road, name over it.
  const C = L * .52; bar(b, f, C - 9, C + 9, 7.3, 7.9, 1.7, 5.6, white); for (const k of [-8, -2.7, 2.7, 8]) { const p = f(C + k, 0, 5.1); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: 0, y1: 7.3, r0: .2, r1: .2, sides: 8, hex: white, capTop: false }); } bar(b, f, C - 5.6, C + 5.6, 4, 7.2, .1, .5, dark); for (let k = 0; k < 5; k++) panel(b, f, C - 5.4 + k * 2.2, C - 3.4 + k * 2.2, 4.1, 7.1, .52, k % 2 ? 0x93a5a6 : 0x5d7986, k % 2 ? GLOW : 0); bar(b, f, C - 9.5, C + 9.5, 0, 4, .1, 6, stone);
  signText(b, f, '제주국제컨벤션센터', C, 8.02, 1.2, { d: 5.3, hex: 0xdadedc, w: .12 });
  for (const [p, q] of [[W(41, 4), W(21, -20)], [Q0, W(41, 4)], [W(21, -20), W(12, -20)]]) { const g = wall(p, q), m = Math.max(2, Math.round(g.L / 3.4)); panel(b, g, 0, g.L, 0, 5, .06, basalt); for (let i = 0; i < m; i++) pane(g, i * g.L / m + .3, (i + 1) * g.L / m - .3, 5.9, 8.3, .05, .3); bar(b, g, 0, g.L, PT - .35, PT + .9, -.2, .14, white); }
  // Terrace blocks: stair heads and the grey plant roofs.
  for (const R of [[[21.5, 3.5], [31.5, -3], [38.5, 8], [30, 15]], [[-45.5, 70.5], [-36, 66.5], [-31, 74.5], [-38, 81]]]) block(R.map(p => W(...p)), PT, PT + 3.4, 0xa9a79e, 0xb7b6ad);
  { const [x, z] = W(34.6, 12); addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: PT + 4.6, r0: 3, r1: 3, sides: 16, hex: 0xc4c4bc }); }
  handrail(b, [f(2, PT + .15, 1.4), f(L - 1, PT + .15, 1.4)], { h: 1.1, step: 5.6, rails: 2, r: .04 }); }

// 4. North-east porch, sail canopy, footbridge to the hotel side.
{ const P = [W(12.5, -49.5), W(34, -50), W(34, -43.6), W(15, -42.8)]; block(P, 9.6, 10.3, white, 0xd3d5d3, true); for (const [x, z] of [[33, -49], [33, -44.6], [24, -49.2], [24, -44.2]]) { const p = W(x, z); addPolyFrustum(b, { cx: p[0], cz: p[1], y0: 0, y1: 9.6, r0: .28, r1: .24, sides: 8, hex: white, capTop: false }); }
  block([W(8, -50), W(31, -50), W(31, -43), W(11, -42.5)], 0, F + 1.65, stone, 0x99958c); const f = wall(W(14.6, -42.8), W(13, -49.4)); panel(b, f, .2, 6.4, F + 1.7, 9.5, 0, dark); for (let k = 0; k < 3; k++) panel(b, f, .4 + k * 2.05, 2.25 + k * 2.05, F + 1.75, 9.1, .04, k % 2 ? 0x5d7986 : 0x93a5a6, k % 2 ? 0 : GLOW); }
{ const s = [W(19.5, -22), W(17, -14), W(35, -4.4)], y = [13.6, 11.4, 11], v = s.map((p, i) => [p[0], y[i], p[1]]); addTri(b, ...v, 0xd3d5d3); addTri(b, v[0], v[2], v[1], 0xb9bcba); for (const p of v) addStrut(b, [p[0], 0, p[2]], p, .14, white); }
{ const a = W(-83.5, -84), c = W(-52, -59.5), l = Math.hypot(c[0] - a[0], c[1] - a[1]), n = [-(c[1] - a[1]) / l * 2.6, (c[0] - a[0]) / l * 2.6], P = [[a[0] - n[0], a[1] - n[1]], [a[0] + n[0], a[1] + n[1]], [c[0] + n[0], c[1] + n[1]], [c[0] - n[0], c[1] - n[1]]];
  block(P, 11.2, 12, white, 0x9b9d99, true); block(P, 15, 15.4, white, 0xd3d5d3, true); for (const [p, q] of [[P[0], P[3]], [P[2], P[1]]]) { const f = wall(p, q); for (let i = 0; i < 9; i++) { pane(f, i * l / 9 + .08, (i + 1) * l / 9 - .08, 12, 15, -.1, .3); } } for (const t of [.06, .38, .7]) { const x = a[0] + (c[0] - a[0]) * t, z = a[1] + (c[1] - a[1]) * t; addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: 11.2, r0: .7, r1: .6, sides: 10, hex: 0xb7b4ad, capTop: false }); } }
await finishModel(b, id, { quantum: .004, fine: 1.6 });
