// Jungmun Saekdal beach, Seogwipo: the way down to the sand. The beach lies
// under a steep bank, so a long stone stair comes down from the parking side
// to a service house on the mapped 19 by 6 m outline, a terrace in front of
// it, and a last flight to the sand. Black columnar basalt, as in the cliffs
// of this coast, breaks through beside it. December: shower room shut, no
// parasols, surf boards still out. The use of the mapped building, its design,
// the stair line and all sizes above ground are estimates.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(560, [.62, .5, .32]), id = 'beach-jeju-jungmun', rnd = (a, c) => a + (c - a) * b.rng();
const G = 5.5, D = G + .14, basalt = 0x474544, lime = 0xb3ada0, wood = 0x80634a, pale = 0x977a59, steel = 0x7b8385, frame = 0x566065, paint = 0xb5b0a2, blue = 0x33596b;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
// Rough basalt masonry in a wall frame.
function rubble(f, u0, u1, y0, y1, h = .42, d = .045) { panel(b, f, u0, u1, y0, y1, .014, shade(basalt, .5)); const n = Math.max(1, Math.round((y1 - y0) / h)); h = (y1 - y0) / n; for (let j = 0; j < n; j++) { let u = u0; while (u < u1 - .04) { const w = u1 - u < .9 ? u1 - u : rnd(.45, .95), y = y0 + j * h; addQuad(b, f(u + .02, y + rnd(.01, .05), d), f(u + w - .02, y + rnd(.01, .05), d), f(u + w - rnd(.02, .07), y + h - .02, d), f(u + rnd(.02, .07), y + h - rnd(.01, .04), d), jitter(b, basalt, .32)); u += w; } } }

// Service house on the outline: x -11..8.3, z -3..3.4, cut into the bank.
const X0 = -11, X1 = 8.3, Z0 = -3, Z1 = 3.4, T = D + 3.3, f = wallFrame('front', Z1), L = wallFrame('left', -X0), R = wallFrame('right', X1), K = wallFrame('back', -Z0);
addBox(b, X0, X1, 0, T, Z0, Z1, paint); rubble(L, Z0, Z1, D - .6, T, .45); rubble(R, -Z1, -Z0, D - .6, T, .45); rubble(K, -X1, -X0, D + .6, T, .5);
// Roof terrace: slab edge, timber floor, rail.
slab(X0 - .35, X1 + .35, T, T + .28, Z0 - .2, Z1 + 1.5, 0xa39e92); { const n = 40, w = (X1 - X0 + .5) / n; for (let i = 0; i < n; i++) addQuad(b, [X0 - .25 + i * w + .01, T + .292, Z1 + 1.4], [X0 - .25 + (i + 1) * w - .01, T + .292, Z1 + 1.4], [X0 - .25 + (i + 1) * w - .01, T + .292, Z0 - .1], [X0 - .25 + i * w + .01, T + .292, Z0 - .1], jitter(b, wood, .13)); }
const rail = (P, h = 1.05) => { handrail(b, P, { h, step: 1.5, hex: steel, r: .024, rails: 4 }); for (let i = 1; i < P.length; i++) addStrut(b, [P[i - 1][0], P[i - 1][1] + h + .04, P[i - 1][2]], [P[i][0], P[i][1] + h + .04, P[i][2]], .05, pale); };
const RT = T + .28; rail([[X0 - .2, RT, -.4], [X0 - .2, RT, Z1 + 1.35], [X1 + .2, RT, Z1 + 1.35], [X1 + .2, RT, Z0 - .05], [X0 + 1.4, RT, Z0 - .05]]);
for (const x of [-10.6, -5.9, -1.2, 3.5, 7.9]) { slab(x - .14, x + .14, D, T, Z1 + 1.05, Z1 + 1.33, 0x8e8a80); }
// Front, west to east: toilets, shower room (shuttered), duty office, stores.
const bay = (u0, u1, hex) => { for (let y = D; y < D + .9; y += .3) for (let u = u0; u < u1 - .05; u += .6) panel(b, f, u + .015, Math.min(u1, u + .6) - .015, y + .015, y + .285, .02, jitter(b, hex, .12)); };
bay(-11, 8.3, 0x7d7a73);
const door = (u, w, hex, h = 2.15) => { bar(b, f, u - w / 2 - .08, u + w / 2 + .08, D, D + h + .08, .02, .1, frame); panel(b, f, u - w / 2, u + w / 2, D + .04, D + h, .11, hex); bar(b, f, u + w / 2 - .16, u + w / 2 - .11, D + .95, D + 1.2, .11, .17, steel); };
const plate = (u, y, w, h, text, s, hex = blue) => { bar(b, f, u - w / 2, u + w / 2, y, y + h, .02, .09, hex); signText(b, f, text, u, y + (h - s) / 2, s, { d: .11, hex: 0xc6c1b2, gap: .28, w: .14 }); };
for (const [u, t, c] of [[-9.9, '남', 0x3a5d73], [-7.4, '여', 0x844539]]) { door(u, 1, 0x8f9793); panel(b, f, u - .3, u + .3, D + 1.35, D + 1.85, .12, 0x6d878e, GLOW); plate(u + 1.05, D + 1.4, .56, .56, t, .36, c); }
plate(-8.6, D + 2.55, 3.6, .48, '화장실', .3);
for (const u of [-4.9, -3.1]) { bar(b, f, u - .84, u + .84, D, D + 2.3, .02, .1, frame); for (let y = D + .05; y < D + 2.2; y += .18) addQuad(b, f(u - .76, y, .14), f(u + .76, y, .14), f(u + .76, y + .15, .105), f(u - .76, y + .15, .105), jitter(b, 0x8b9391, .05)); } plate(-4, D + 2.55, 3.4, .48, '샤워실', .3); bar(b, f, -4.35, -3.65, D + 1.2, D + 1.62, .15, .17, 0xb9b4a4); signText(b, f, '휴장', -4, D + 1.31, .2, { d: .18, hex: 0x7a3b30, w: .15 });
curtainWall(b, f, -1.4, 2.6, D + .92, D + 2.35, { cols: 4, rows: 1, glass: 0x466270, frame, lit: .7, d: .03, bar: .07, depth: .08 }); door(3.35, .95, 0x5f767d); plate(1.2, D + 2.55, 4.6, .48, '해변 상황실', .3);
for (const u of [5.2, 7.1]) { bar(b, f, u - .84, u + .84, D, D + 2.3, .02, .1, frame); for (let y = D + .05; y < D + 2.2; y += .18) addQuad(b, f(u - .76, y, .14), f(u + .76, y, .14), f(u + .76, y + .15, .105), f(u - .76, y + .15, .105), jitter(b, 0x5b7480, .05)); } plate(6.15, D + 2.55, 3.4, .48, '구조장비', .3, 0x844539);
for (const x of [-8.6, -4, 1.2, 6.1]) slab(x - .3, x + .3, T - .07, T, Z1 + .4, Z1 + .62, 0xbbb08c, GLOW);
// The name along the terrace edge toward the sea.
{ const g = wallFrame('front', Z1 + 1.5); bar(b, g, -7.9, 5.2, RT + .06, RT + 1.12, .0, .07, 0x4b5558); signText(b, g, '중문색달해수욕장', -1.35, RT + .2, .78, { d: .1, bucket: GLOW, hex: 0xc9c3b2, gap: .85, w: .13 }); }

// Terrace before the house on a basalt retaining wall, then the flight to the sand.
const E = 9.4, sx0 = -4.2, sx1 = 1.4; addBox(b, -14.4, 8.6, 0, D - .02, -.2, E - .05, 0x716e67); paving(b, -14.4, 8.6, Z1, E - .4, D, { size: 1.15, hex: 0x8d887e, bed: false }); paving(b, -14.4, X0, -.2, Z1, D, { size: 1.15, hex: 0x8d887e, bed: false });
const wf = wallFrame('front', E); rubble(wf, -14.4, sx0, 1.2, D - .1, .5); rubble(wf, sx1, 8.6, 1.2, D - .1, .5); rubble(wallFrame('left', 14.4), -.2, E, 1.8, D - .1, .5);
rubble(wallFrame('right', 8.6), -E, -Z1, 1.8, D - .1, .5);
for (const [a, c] of [[-14.45, sx0], [sx1, 8.65]]) for (let u = a; u < c - .1; u += 1.5) slab(u + .01, Math.min(c, u + 1.5) - .01, D - .1, D + .08, E - .42, E + .1, jitter(b, lime, .06)); rail([[-14.2, D, 1.4], [-14.2, D, E - .15], [sx0 - .1, D, E - .15]]); rail([[sx1 + .1, D, E - .15], [8.4, D, E - .15], [8.4, D, 3.8]]);
{ const n = 18, y1 = 2.7, h = (D - y1) / n; for (let i = 0; i < n; i++) addBox(b, sx0, sx1, 0, D - (i + 1) * h, E - .05 + i * .36, E + .33 + i * .36, jitter(b, i % 2 ? 0x8b867b : 0x7f7a70, .06)); for (const x of [sx0 - .15, sx1 + .15]) { for (let i = 0; i < n; i += 3) addBox(b, x - .15, x + .15, 0, D - i * h + .02, E + i * .36, E + (i + 3) * .36, jitter(b, basalt, .15)); rail([[x, D, E], [x, y1 + .3, E + n * .36 - .1]], .95); } rail([[(sx0 + sx1) / 2, D - h, E + .3], [(sx0 + sx1) / 2, y1 + .02, E + n * .36 - .2]], .9); }

// Long stair down the bank on the west side, from the parking path.
{ const n = 30, zt = -24, y1 = G + 4.75, h = (y1 - D) / n, d = 23.6 / n, x0 = -14.3, x1 = -11.7; for (let i = 0; i < n; i++) { const z0 = zt + i * d, y = y1 - i * h; addBox(b, x0, x1, y - 2.4, y, z0, z0 + d + .02, 0x79756b); addBox(b, x0, x1, y - .14, y + .015, z0 + d - .2, z0 + d + .03, jitter(b, 0x9d978a, .06)); }
  addBox(b, x0 - .3, x1 + .3, y1 - 3, y1 + .01, zt - 3, zt, 0x7f7b71); for (const x of [x0 - .2, x1 + .2]) for (let i = 0; i < n; i += 2) { const y = y1 - i * h, z0 = zt + i * d; addBox(b, x - .2, x + .2, y - 2.6, y + rnd(.14, .26), z0 + .02, z0 + 2 * d - .02, jitter(b, basalt, .3)); }
  rail([[x0 + .1, y1, zt], [x0 + .1, D + h, -.6]], .95); rail([[x1 - .1, y1, zt], [x1 - .1, D + 9 * h, zt + 21 * d]], .95);
  // Short bridge from the stair to the roof terrace.
  const yb = RT; slab(x1 - .1, X0 + 1.6, yb - .22, yb, -4.4, Z0 - .1, wood); for (let i = 0; i < 9; i++) { const z = -4.4 - i * .34, y = yb - i * .16; if (y < G + 1.6) break; slab(x1 + .2, X0 + 1.5, y - .14, y, z - .34, z, i % 2 ? pale : wood); } for (const x of [x1 + .25, X0 + 1.45]) { rail([[x, yb, -3.2], [x, yb, -4.4], [x, yb - 8 * .16, -7.4]], .95); addStrut(b, [x, G, -4.6], [x, yb - .2, -4.6], .08, 0x4d4640); } slab(x1 - .5, X0 + 1.5, yb - 9 * .16 - .3, yb - 9 * .16, -9, -7.4, 0x8d887e); addBox(b, x1 - .5, X0 + 1.5, G, yb - 9 * .16 - .3, -9, -7.4, shade(basalt, .9));
  // Direction post at the top of the stair.
  const g = wallFrame('back', -zt + 1.9, 0), g2 = wallFrame('front', zt - 1.6); for (const x of [-14.1, -11.9]) addStrut(b, [x, y1 - .5, zt - 1.75], [x, y1 + 2.5, zt - 1.75], .07, 0x4d4640); slab(-14.45, -11.55, y1 + 1.62, y1 + 2.42, zt - 1.9, zt - 1.6, 0x5b4836); signText(b, g, '중문색달해변', 13, y1 + 1.86, .32, { d: .02, hex: 0xc9c3b2, gap: .22, w: .14 }); signText(b, g2, '올라가는 길', -13, y1 + 1.88, .28, { d: .02, hex: 0xc9c3b2, gap: .22, w: .14 }); }

// Columnar basalt: six sided shafts in broken steps down the east side.
for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { const q = 1, x = 9.6 + j * q * .88 + rnd(-.05, .05), z = -5.6 + i * q * 1.02 * 1.02 + (j % 2) * q * .5, r = q * .58; const h = G + 2.6 - i * .52 - Math.max(0, j - 2) * .36 + rnd(-.45, .55); addPolyFrustum(b, { cx: x, cz: z, y0: Math.max(0, h - 4.6), y1: h, r0: r * 1.02, r1: r * .97, sides: 6, hex: jitter(b, 0x4f4c4a, .28) }); }
function rock(x, z, rx, rz, h, y) { const s = 8, a0 = rnd(0, 6), P = [[1, 0], [.95, .5], [.6, .93]].map(([r, v]) => Array.from({ length: s }, (_, i) => { const a = a0 + i / s * 6.2832, q = r * rnd(.7, 1.2); return [x + Math.cos(a) * rx * q, y + h * v * rnd(.75, 1.15), z + Math.sin(a) * rz * q]; })), t = [x, y + h, z]; for (let i = 0; i < s; i++) { const j = (i + 1) % s; for (let k = 0; k < 2; k++) addQuad(b, P[k][j], P[k][i], P[k + 1][i], P[k + 1][j], jitter(b, basalt, .22)); addTri(b, P[2][j], P[2][i], t, jitter(b, basalt, .2)); } }
for (const [x, z, r, h, y] of [[10.6, 4, 1.4, 1.6, 3.6], [12.6, 5.2, 1.7, 1.8, 2.9], [10.2, 7.6, 1.1, 1.3, 2.9], [14.6, 3.6, 1.2, 1.3, 3], [12.2, 9.4, 1.3, 1.2, 2.6], [9.6, 11, .8, .9, 2.7], [-13, 11.6, 1.2, 1.1, 2.6], [-10.6, 12.6, .8, .8, 2.7], [-14.6, 13.6, .9, .9, 2.1]]) rock(x, z, r, r * .8, h, y);

// On the terrace: surf boards, foot wash, benches, evacuation sign, rescue ring.
function board(x, z, l, w, hex, lean) { const pr = [[0, .18], [.12, .72], [.35, 1], [.62, .98], [.84, .66], [1, .06]], at = (t, s, d) => [x + s * w / 2, D + .05 + t * l * Math.cos(lean), z - t * l * Math.sin(lean) + d]; for (let i = 0; i < 5; i++) { const [t, q] = pr[i], [v, p] = pr[i + 1], c = i === 1 ? shade(hex, .7) : hex; addQuad(b, at(t, -q, .04), at(t, q, .04), at(v, p, .04), at(v, -p, .04), c); addQuad(b, at(t, q, -.03), at(t, -q, -.03), at(v, -p, -.03), at(v, p, -.03), shade(hex, .8)); for (const s of BOTH) { const A = [at(t, s * q, -.03), at(v, s * p, -.03), at(v, s * p, .04), at(t, s * q, .04)]; addQuad(b, ...(s > 0 ? A : A.reverse()), shade(hex, .88)); } } }
[0xb5b0a0, 0x4d7181, 0xa98f4f, 0xb5b0a0, 0x935743].forEach((c, i) => board(-14 + i * .5, 2.4, rnd(2.3, 2.75), .47, c, .3)); addStrut(b, [-14.3, D + 1.55, 1.92], [-11.5, D + 1.55, 1.92], .035, wood); for (const x of [-14.3, -11.5]) addStrut(b, [x, D, 1.92], [x, D + 1.65, 1.92], .04, wood);
{ slab(2.6, 5.8, D, D + .12, 6.7, 7.9, 0x9a958a); slab(2.6, 5.8, D + .12, D + 1, 7.2, 7.4, lime); for (let i = 0; i < 4; i++) { const x = 3 + i * .8; for (const s of BOTH) addStrut(b, [x, D + .75, 7.3], [x, D + .68, 7.3 + s * .26], .02, steel); } }
for (const x of [-12, -7.4]) { for (let k = 0; k < 4; k++) slab(x - .85, x + .85, D + .42, D + .46, 7.6 + k * .11, 7.69 + k * .11, pale); for (const s of BOTH) slab(x + s * .65 - .05, x + s * .65 + .05, D, D + .42, 7.62, 8, 0x55595a); }
{ const x = 7.4, z = 8.3; addStrut(b, [x, D, z], [x, D + 2.5, z], .04, steel); slab(x - .5, x + .5, D + 1.7, D + 2.5, z - .03, z + .03, 0x2f5a72); for (const [n, d, s] of [['front', z + .03, 1], ['back', .03 - z, -1]]) { const g = wallFrame(n, d); signText(b, g, '지진해일', s * x, D + 2.18, .17, { d: .012, hex: 0xc6c1b2, w: .14 }); signText(b, g, '대피로', s * x, D + 1.85, .19, { d: .012, hex: 0xc6c1b2, w: .14 }); } }
for (const [x, z] of [[-10.8, 8.9], [-4.9, 8.9], [2.1, 8.9]]) { addPolyFrustum(b, { cx: x, cz: z, y0: D, y1: D + 3.9, r0: .08, r1: .05, sides: 7, hex: 0x4d5355 }); slab(x - .05, x + .05, D + 3.86, D + 3.96, z - .9, z + .05, 0x4d5355); slab(x - .11, x + .11, D + 3.8, D + 3.86, z - .9, z - .45, 0xbbb08c, GLOW); }
// Evergreen shrubs and dry grass on the bank.
for (let i = 0; i < 24; i++) { const west = i % 3 === 0, x = west ? rnd(-17.2, -15.4) : rnd(-10.6, 7.5), z = west ? rnd(-20, 2) : rnd(-16, -4.6); if (!west && x < -8.2 && z > -10) continue; const y = G + (z < -10 ? 2.1 + (-10 - z) * .17 : z < -5 ? 1 + (-5 - z) * .22 : Math.max(-.2, -z * .22)) - (x > 4 ? .7 : 0); const r = rnd(.55, 1), s = 7, a0 = rnd(0, 6), c = i % 4 ? 0x46513a : 0x7d7148; const P = [[.75, -.4], [1, .35], [.62, .85]].map(([q, v]) => Array.from({ length: s }, (_, k) => { const a = a0 + k / s * 6.2832, m = q * r * rnd(.8, 1.2); return [x + Math.cos(a) * m, y + r * v * rnd(.85, 1.15), z + Math.sin(a) * m]; })); for (let k = 0; k < s; k++) { const j = (k + 1) % s; for (let l = 0; l < 2; l++) addQuad(b, P[l][j], P[l][k], P[l + 1][k], P[l + 1][j], jitter(b, c, .25)); addTri(b, P[2][j], P[2][k], [x, y + r * 1.02, z], jitter(b, c, .2)); } }
await finishModel(b, id, { quantum: .001, fine: 1 });
