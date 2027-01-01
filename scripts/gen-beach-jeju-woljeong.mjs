// Woljeongri beach, Gujwa, Jeju: the sea wall beside the coast road (Olle
// course 20 passes here), opposite the mapped row of cafes. Painted chairs in
// a row face the water, surf boards stand by a small lesson hut, and black
// basalt lies in the pale sand. A small toilet house stands at the east end.
// December: no parasols, no lifeguard chair, sand drifted over the paving.
// Sizes, order and look of every part are estimates.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(485, [.6, .5, .34]), id = 'beach-jeju-woljeong', rnd = (a, c) => a + (c - a) * b.rng();
const G = 1.5, D = G + .1, basalt = 0x4b4a49, lime = 0xb9b5a9, sand = 0xb9ab8c, steel = 0x7f878a;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });

// Irregular boulder: rings of a squashed dome with noisy radii.
function rock(x, z, rx, rz, h, y = G - .25, hex = basalt, sides = 9) {
  const levels = [[1, 0], [.96, .5], [.62, .93]], a0 = rnd(0, 6.28), P = levels.map(([r, v]) => Array.from({ length: sides }, (_, i) => { const a = a0 + i / sides * 6.2832, q = r * rnd(.66, 1.2); return [x + Math.cos(a) * rx * q, y + h * v * (v ? rnd(.62, 1.22) : 1), z + Math.sin(a) * rz * q]; }));
  const top = [x + rx * rnd(-.2, .2), y + h, z + rz * rnd(-.2, .2)];
  for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; for (let k = 0; k < 2; k++) addQuad(b, P[k][j], P[k][i], P[k + 1][i], P[k + 1][j], jitter(b, hex, .22)); addTri(b, P[2][j], P[2][i], top, jitter(b, hex, .2)); }
}
// Drifted sand: a low ridge that thins out along its edges.
function drift(x0, x1, z0, z1, h, y = D) {
  const n = 5; for (let i = 0; i < n; i++) { const u = x0 + (x1 - x0) * i / n, v = x0 + (x1 - x0) * (i + 1) / n, a = Math.sin(i / n * 3.1416) * h, c = Math.sin((i + 1) / n * 3.1416) * h, m = z0 + (z1 - z0) * .3;
    addQuad(b, [u, y + .012, z1], [v, y + .012, z1], [v, y + c + .012, m], [u, y + a + .012, m], jitter(b, sand, .05)); addQuad(b, [u, y + a + .012, m], [v, y + c + .012, m], [v, y + .012, z0], [u, y + .012, z0], jitter(b, sand, .05)); }
}

// Promenade: block paving between a kerb by the road and the sea wall.
addBox(b, -24, 24, 0, G + .06, -3.6, 2.6, 0x77736a);
paving(b, -24, 24, -3.35, 2.1, D, { size: 1.25, hex: 0x99948a, bed: false });
addBox(b, -24, 24, 0, D + .06, -3.6, -3.36, 0xa9a599);
// Sea wall in three lengths with two openings; basalt facing on both sides under a lime coping.
const runs = [[-24, -9.2], [-6.4, 10.4], [12.8, 24]], H = D + .52;
for (const [x0, x1] of runs) {
  addBox(b, x0, x1, 0, H - .1, 2.16, 2.66, shade(basalt, .55));
  for (const [z, s] of [[2.67, 1], [2.15, -1]]) { let y = s > 0 ? G - .55 : D; const rows = s > 0 ? 4 : 2, h = (H - .1 - y) / rows;
    for (let j = 0; j < rows; j++, y += h) { let u = x0; while (u < x1 - .05) { const w = Math.min(x1 - u, rnd(.38, .78)), p = .02, a = [u + p + rnd(0, .03), y + p, z], c = [u + w - p, y + p + rnd(0, .03), z], d = [u + w - p - rnd(0, .05), y + h - p, z], e = [u + p, y + h - p - rnd(0, .03), z]; s > 0 ? addQuad(b, a, c, d, e, jitter(b, basalt, .3)) : addQuad(b, c, a, e, d, jitter(b, basalt, .3)); u += w; } } }
  for (let u = x0; u < x1 - .1; u += 2.4) slab(u + .01, Math.min(x1, u + 2.4) - .01, H - .1, H, 2.08, 2.74, jitter(b, lime, .05));
}
for (const [x0, x1] of [[-9.2, -6.4], [10.4, 12.8]]) for (let k = 0; k < 4; k++) addBox(b, x0 + .02, x1 - .02, 0, D - .12 * k - .02, 2.1 + k * .42, 2.54 + k * .42, shade(lime, .92 - (k % 2) * .08));

// Painted chairs in a row with their backs to the road.
function chair(x, z, hex, turn = 0) {
  const c = Math.cos(turn), s = Math.sin(turn), P = (u, y, v) => [x + u * c + v * s, D + y, z - u * s + v * c], w = .24;
  const box = (u0, u1, y0, y1, v0, v1, h) => { const q = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], A = q.map(([u, v]) => P(u, y0, v)), B = q.map(([u, v]) => P(u, y1, v)); addQuad(b, B[3], B[2], B[1], B[0], h); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; addQuad(b, A[j], A[i], B[i], B[j], shade(h, i % 2 ? .82 : .94)); } };
  for (const u of BOTH) { box(u * w - .025, u * w + .025, 0, .45, .19, .24, hex); box(u * w - .025, u * w + .025, 0, 1, -.24, -.19, hex); }
  box(-w - .03, w + .03, .43, .48, -.25, .27, hex); for (const y of [.62, .79, .94]) box(-w, w, y - .05, y + .05, -.235, -.2, hex); box(-w, w, .2, .235, .2, .23, hex);
}
const paint = [0x8f4038, 0xa88b3c, 0x3f6d86, 0xb5b0a2, 0x4e7a5c, 0xa4683f, 0x6a5b84, 0x3f6d86, 0xa88b3c, 0xb5b0a2, 0x8f4038];
paint.forEach((c, i) => { const x = -5.3 + i * 1.32 + (i > 5 ? .5 : 0); chair(x, 1.1 + rnd(-.06, .06), c, rnd(-.12, .12)); });
for (const x of [-3.35, 1.95, 6.45]) { addPolyFrustum(b, { cx: x, cz: 1.62, y0: D, y1: D + .52, r0: .2, r1: .24, sides: 9, hex: 0x7a5a3c }); addPolyFrustum(b, { cx: x, cz: 1.62, y0: D + .52, y1: D + .57, r0: .31, r1: .31, sides: 10, hex: 0x92714c }); }
// Picture frame to sit in, looking out over the wall.
for (const s of BOTH) slab(-14.2 + s * 1.25 - .09, -14.2 + s * 1.25 + .09, D, D + 2.5, .9, 1.08, 0xb8b3a5); slab(-15.54, -12.86, D + 2.5, D + 2.7, .9, 1.08, 0xb8b3a5); slab(-15.36, -13.04, D + .36, D + .46, .72, 1.26, 0x92714c); for (const s of BOTH) slab(-14.2 + s * 1 - .05, -14.2 + s * 1 + .05, D, D + .36, .8, 1.18, 0x7a5a3c);
for (const [n, z, r] of [['back', -.9, 0], ['front', 1.08, 0]]) { const f = wallFrame(n, n === 'back' ? -.9 : 1.08); signText(b, f, '월정리', n === 'back' ? 14.2 : -14.2, D + 2.52, .16, { d: .012, hex: 0x2f5a6c, gap: .4, w: .14 }); }

// Name stone: a tall basalt slab on a rough base; letters on both faces.
{ const x = -20, z = -.6, y = D; rock(x, z, 1.75, .75, .5, y - .1); const q = [[-1.35, .3], [1.3, .3], [1.42, 1.3], [1.05, 2.05], [.1, 2.32], [-.95, 2.12], [-1.45, 1.25]], t = .3;
  for (const s of BOTH) for (let i = 1; i < q.length - 1; i++) { const A = [q[0], q[i], q[i + 1]].map(([u, v]) => [x + u, y + v, z + s * t]); addTri(b, ...(s > 0 ? A : A.reverse()), shade(basalt, 1.12)); }
  q.forEach((p, i) => { const n = q[(i + 1) % q.length]; addQuad(b, [x + p[0], y + p[1], z + t], [x + p[0], y + p[1], z - t], [x + n[0], y + n[1], z - t], [x + n[0], y + n[1], z + t], jitter(b, basalt, .25)); });
  for (const s of BOTH) { const f = (u, yy, d = 0) => [x + s * u, yy, z + s * (t + d)]; signText(b, f, '월정리', 0, y + 1.22, .62, { d: .02, hex: 0xc9c4b4 }); signText(b, f, '해수욕장', 0, y + .72, .36, { d: .02, hex: 0xc9c4b4, gap: .2 }); } }

// Surf lesson hut: a boarded cabin with its shutter up, and the board rack beside it.
{ const x0 = 5.2, x1 = 9.2, z0 = -3.2, z1 = -.7, y1 = D + 2.6, f = wallFrame('front', z1), r = wallFrame('back', -z0), w = 0x54707a; addBox(b, x0, x1, D, y1, z0, z1, w);
  for (const [g, s] of [[f, 1], [r, -1]]) for (let k = 0; k < 11; k++) panel(b, g, s > 0 ? x0 : -x1, s > 0 ? x1 : -x0, D + .04 + k * .232, D + .245 + k * .232, .015, jitter(b, w, .1));
  bar(b, f, x0 + .35, x1 - 1.35, D + .95, D + 2.05, .0, .035, 0x3b454a); panel(b, f, x0 + .43, x1 - 1.43, D + 1.03, D + 1.97, .045, 0x8d8265, GLOW); for (let k = 1; k < 3; k++) bar(b, f, x0 + .35 + k * .76 - .02, x0 + .35 + k * .76 + .02, D + 1, D + 2, .04, .07, 0x3b454a); bar(b, f, x0 + .25, x1 - 1.25, D + .84, D + .95, 0, .32, 0x92714c);
  bar(b, f, x1 - 1.1, x1 - .25, D, D + 2.05, 0, .04, 0xaaa699); panel(b, f, x1 - .98, x1 - .37, D + 1.05, D + 1.85, .05, 0x506770); bar(b, f, x1 - .36, x1 - .32, D + .9, D + 1.1, .04, .09, steel);
  slab(x0 - .25, x1 + .25, y1, y1 + .12, z0 - .2, z1 + .55, 0x8b8d89); slab(x0 - .2, x1 + .2, y1 + .12, y1 + .16, z0 - .15, z1 + .5, 0x6f7472);
  bar(b, f, x0 + .2, x1 - .2, D + 2.12, D + 2.56, .02, .09, 0xb5b0a2); signText(b, f, '서핑 강습', (x0 + x1) / 2, D + 2.2, .29, { d: .1, hex: 0x2f5a6c, gap: .25, w: .14 });
  bar(b, r, -x1 + .5, -x0 - .5, D + 1.75, D + 2.3, .02, .09, 0xb5b0a2); signText(b, r, '보드 대여', -(x0 + x1) / 2, D + 1.86, .34, { d: .1, hex: 0x2f5a6c, gap: .25, w: .14 }); }
// Boards: pointed planks leaning on a rail.
function board(x, z, l, w, hex, lean = .3) {
  const pr = [[0, .18], [.12, .72], [.35, 1], [.62, .98], [.84, .66], [1, .06]], at = (t, s, d) => [x + s * w / 2, D + .05 + t * l * Math.cos(lean), z - t * l * Math.sin(lean) + d];
  for (let i = 0; i < 5; i++) { const [t, q] = pr[i], [v, p] = pr[i + 1], c = i === 2 ? shade(hex, .72) : hex; addQuad(b, at(t, -q, .04), at(t, q, .04), at(v, p, .04), at(v, -p, .04), c); addQuad(b, at(t, q, -.03), at(t, -q, -.03), at(v, -p, -.03), at(v, p, -.03), shade(hex, .8)); for (const s of BOTH) { const A = [at(t, s * q, -.03), at(v, s * p, -.03), at(v, s * p, .04), at(t, s * q, .04)]; addQuad(b, ...(s > 0 ? A : A.reverse()), shade(hex, .88)); } }
  addQuad(b, at(.02, -.05, .046), at(.02, .05, .046), at(.97, .03, .046), at(.97, -.03, .046), 0x5b4a3a);
}
for (const x of [9.75, 14.05]) { addStrut(b, [x, D, -1.9], [x, D + 1.75, -1.9], .04, 0x7a5a3c); addStrut(b, [x, D, -1.1], [x, D + 1.75, -1.9], .035, 0x7a5a3c); } for (const y of [.75, 1.68]) addStrut(b, [9.6, D + y, -1.88], [14.2, D + y, -1.88], .035, 0x92714c);
[0xb9b4a4, 0x4a7384, 0xb09a55, 0xb9b4a4, 0x9b5a45, 0x6f8f80, 0xb9b4a4, 0x4a7384].forEach((c, i) => board(10.05 + i * .52, -1.05 + rnd(0, .1), rnd(2.35, 2.8), .5, c, rnd(.27, .33)));

// Toilet house: rendered walls over basalt, flat roof, two doors to the promenade.
{ const x0 = 16.2, x1 = 22.8, z0 = -3.2, z1 = .3, y1 = D + 3, W = 0xb7b2a5, f = wallFrame('front', z1), r = wallFrame('back', -z0), L = wallFrame('left', -x0), R = wallFrame('right', x1); addBox(b, x0, x1, 0, y1, z0, z1, W);
  const face = (g, a, c, gaps = []) => { for (let j = 0; j < 3; j++) { let u = a; while (u < c - .05) { const w = Math.min(c - u, rnd(.4, .8)); if (!gaps.some(([p, q]) => u + w > p && u < q)) panel(b, g, u + .02, u + w - .02, D + .02 + j * .33, D + .33 + j * .33, .03, jitter(b, basalt, .3)); u += w; } } };
  face(f, x0, x1, [[17, 21.3]]); face(r, -x1, -x0); face(L, z0, z1); face(R, -z1, -z0);
  for (const [u, t, c] of [[17.6, '남', 0x3c6076], [20, '여', 0x87493f]]) { bar(b, f, u - .5, u + .5, D, D + 2.15, -.01, .04, 0x6e7678); panel(b, f, u - .4, u + .4, D + .05, D + 2.05, .05, 0x8e9694); panel(b, f, u - .15, u + .15, D + 1.2, D + 1.8, .056, 0x55676d); bar(b, f, u + .7, u + 1.2, D + 1.45, D + 1.95, .0, .05, c); signText(b, f, t, u + .95, D + 1.55, .3, { d: .06, hex: 0xc9c4b4 }); }
  for (const g of [r]) for (const u of [-21.2, -19.5, -17.8]) { bar(b, g, u - .5, u + .5, D + 1.95, D + 2.5, 0, .05, 0x6e7678); panel(b, g, u - .43, u + .43, D + 2.02, D + 2.43, .055, 0x7f9396, GLOW); }
  slab(x0 - .35, x1 + .35, y1, y1 + .22, z0 - .3, z1 + .95, 0x8d8a81); slab(x0 - .3, x1 + .3, y1 + .22, y1 + .27, z0 - .25, z1 + .9, 0x6f716e); for (const x of [x0 + .1, x1 - .1]) slab(x - .07, x + .07, D, y1, z1 + .72, z1 + .86, 0x6e7678);
  bar(b, r, -21.3, -17.7, D + 2.56, D + 2.94, .01, .06, 0x3b5e6a); signText(b, r, '화장실', -19.5, D + 2.62, .27, { d: .07, hex: 0xc9c4b4, gap: .4, w: .14 }); bar(b, f, 17.4, 20.6, D + 2.4, D + 2.8, .01, .06, 0x3b5e6a); signText(b, f, '공중화장실', 19, D + 2.47, .27, { d: .07, hex: 0xc9c4b4, gap: .3, w: .14 });
  for (const x of [17.6, 20]) slab(x - .2, x + .2, y1 - .05, y1, z1 + .3, z1 + .6, 0xb9ab7c, GLOW); }

// Lamps, life ring box, bench and litter-free corners.
for (const x of [-22.8, -10.6, 3.6, 15]) { addPolyFrustum(b, { cx: x, cz: -2.95, y0: D, y1: D + .35, r0: .12, r1: .09, sides: 8, hex: 0x4c565a }); addPolyFrustum(b, { cx: x, cz: -2.95, y0: D + .35, y1: D + 4.4, r0: .06, r1: .045, sides: 7, hex: 0x4c565a }); slab(x - .06, x + .06, D + 4.36, D + 4.46, -3.05, -1.85, 0x4c565a); slab(x - .12, x + .12, D + 4.3, D + 4.36, -2.3, -1.85, 0xb9ab7c, GLOW); }
{ const x = -11.7, f = wallFrame('front', 1.72), r = wallFrame('back', -1.48); for (const s of BOTH) addStrut(b, [x + s * .3, D, 1.6], [x + s * .3, D + 1.8, 1.6], .035, steel); slab(x - .42, x + .42, D + .85, D + 1.85, 1.48, 1.72, 0x95553a);
  for (const [g, u] of [[f, x], [r, -x]]) { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, c = (i + 1) / 12 * 6.2832, P = (t, q) => g(u + Math.cos(t) * q, D + 1.27 + Math.sin(t) * q, .02); addQuad(b, P(a, .19), P(a, .31), P(c, .31), P(c, .19), i % 3 ? 0xbdb8aa : 0x7d3a2c); } signText(b, g, '인명구조', u, D + 1.65, .14, { d: .012, hex: 0xc9c4b4, w: .15 }); } }
for (const x of [-17.2, -4.6]) { for (let k = 0; k < 4; k++) slab(x - .85, x + .85, D + .42, D + .46, -2.75 + k * .11, -2.66 + k * .11, 0x8a6a48); for (const s of BOTH) slab(x + s * .65 - .05, x + s * .65 + .05, D, D + .42, -2.72, -2.36, 0x55595a); }
drift(-6, 1.5, .55, 2.14, .16); drift(2.5, 9.8, .9, 2.14, .11); drift(-23.8, -15.5, 1, 2.14, .14);

// The beach below the wall: basalt outcrop breaking through the sand, dry grass.
for (const [x, z, r, h] of [[-22, 5.2, 1.7, .75], [-19.6, 6.4, 1.3, .6], [-20.8, 8, 1.1, .5], [-17.4, 5.3, .9, .5], [-12.6, 6.8, 1.2, .45], [-11.2, 5.4, .6, .42], [1.6, 7.2, 1.1, .45], [3.2, 6.2, .7, .42], [15.4, 5.4, 1.5, .7], [17.8, 6.6, 1.9, .8], [20.4, 5.4, 1.3, .65], [22.2, 7.3, 1.2, .55], [19.4, 8.6, .9, .45], [8, 4.6, .5, .4]]) rock(x, z, r, r * rnd(.6, .9), h * 1.25 + .2);
for (let i = 0; i < 26; i++) { const x = rnd(-23.5, 23.5), z = rnd(3, 3.7); if ((x > -9.8 && x < -5.8) || (x > 9.8 && x < 13.4)) continue; for (let k = 0; k < 5; k++) { const a = rnd(0, 6.28), l = rnd(.28, .55), dx = Math.cos(a), dz = Math.sin(a), T = [x + dx * l * .5, G + l, z + dz * l * .5], p = [x - dz * .035, G - .15, z + dx * .035], q = [x + dz * .035, G - .15, z - dx * .035]; addTri(b, p, q, T, jitter(b, 0x857a4e, .2)); addTri(b, q, p, T, jitter(b, 0x857a4e, .2)); } }
await finishModel(b, id, { quantum: .001, fine: 1 });
