// Sinchang-dong site, Gwangju: the Mahan experience centre at the wetland site
// (Historic Site 375). The plan is the mapped outline at the published address: a
// long hall, a wing turned about twelve degrees from it, a neck and a south bar.
// An aerial picture gives the roofs: dark standing-seam gables on the turned wing,
// the south bar and part of the long hall, solar panels on the neck, pale flat
// roofs between. A photograph gives the walls of thin charcoal brick, the dark
// coping with a rail, the brown downpipes, the open corner porch with its glass
// lobby and the white letters. Heights, windows and the other fronts are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, jitter, panel, shade, startModel, steps } from './lib/honam-kit.mjs';
import { runFrame } from './lib/jeju-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(375), id = 'ancient-gwangju-sinchangdong', G = 3, F = G + .55, mix = (a, c, t) => a + (c - a) * t;
const brick = 0x45464a, trim = 0x363b44, copper = 0x6b3f33, zinc = 0x59636b, flatRoof = 0xa4aaa8, paveHex = 0xa8a295, steel = 0x9a9c9c;
const LOW = G - 2.6;   // the ground falls a metre and a half to the court and the west

// Walls run round each block with the outside at d > 0: thin charcoal bricks in long bands over a pale foot.
function wall(p, q, y1, { y0 = F, wins = [] } = {}) {
  const { l, f } = runFrame(p, q), n = Math.max(1, Math.round((y1 - y0) / .34)), h = (y1 - y0) / n;
  panel(b, f, 0, l, LOW, y0, .02, 0x8f8b82); panel(b, f, 0, l, y0, y1, 0, shade(brick, .72));
  for (let j = 0; j < n; j++) { const m = Math.max(1, Math.round(l / 3.4)), o = (j % 3) * .33; for (let i = 0; i <= m; i++) { const a = Math.max(0, (i - o) * l / m), c = Math.min(l, (i + 1 - o) * l / m); if (c - a > .1) panel(b, f, a, c, y0 + j * h + .025, y0 + (j + 1) * h, .014, jitter(b, brick, .13)); } }
  for (const [u0, u1, v0, v1, lit] of wins) { bar(b, f, u0 - .08, u1 + .08, v0 - .08, v1 + .08, 0, .08, trim); const k = Math.max(1, Math.round((u1 - u0) / 1.5)), w = (u1 - u0) / k; for (let i = 0; i < k; i++) panel(b, f, u0 + i * w + .04, u0 + (i + 1) * w - .04, v0, v1, .09, jitter(b, 0x4a5f69, .14), lit && i % 3 === 1 ? GLOW : 0); }
  return { l, f };
}
const pipe = (f, u, y1) => { bar(b, f, u - .07, u + .07, G - .8, y1 - .1, .05, .2, copper); bar(b, f, u - .16, u + .16, y1 - .45, y1 - .1, .04, .28, copper); };
const coping = (f, u0, u1, y) => bar(b, f, u0, u1, y - .1, y + .28, -.3, .1, trim);
// Thin steel rail along the edge of a flat roof.
function rail(p, q, y) { const { l, f } = runFrame(p, q), n = Math.round(l / 1.5); for (const h of [.5, .98]) addStrut(b, f(0, y + h, -.25), f(l, y + h, -.25), .025, steel); for (let i = 0; i <= n; i++) panel(b, f, i * l / n - .02, i * l / n + .02, y, y + 1, -.25, steel); }
function flat(P, y, hex = flatRoof) { for (let i = 1; i + 1 < P.length; i++) addTri(b, ...[P[0], P[i], P[i + 1]].map(([x, z]) => [x, y, z]), hex); }
// Standing-seam gable. P: four eave corners, first side = the front eave, left to right; the ridge joins the middles of the ends.
function gable(P, eave, rise, { pitch = 1.5, wallTo = null, ov = .35 } = {}) {
  const L = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)], r0 = L(P[3], P[0], .5), r1 = L(P[1], P[2], .5), top = eave + rise;
  for (const [a, c, s, e] of [[P[0], P[1], r0, r1], [P[2], P[3], r1, r0]]) {
    const V = (u, v, up = 0) => { const p = L(L(a, c, u), L(s, e, u), v); return [p[0], mix(eave, top, v) + up, p[1]]; }, n = Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / pitch);
    for (let i = 0; i < n; i++) { addQuad(b, V(i / n, 0), V((i + 1) / n, 0), V((i + 1) / n, 1), V(i / n, 1), jitter(b, zinc, .05)); const d = .035 / (n * pitch); addQuad(b, V(i / n - d, 0, .09), V(i / n + d, 0, .09), V(i / n + d, 1, .09), V(i / n - d, 1, .09), shade(zinc, 1.3)); }
    const g = runFrame(a, c); bar(b, g.f, 0, g.l, eave - .3, eave + .03, -.1, .06, trim);
  }
  for (const [p, q, m] of [[P[1], P[2], r1], [P[3], P[0], r0]]) { const { l, f } = runFrame(p, q), y0 = wallTo ?? eave - .3; panel(b, f, 0, l, y0, eave, -.05, brick); addTri(b, f(0, eave, -.05), f(l, eave, -.05), [m[0], top, m[1]], shade(brick, 1.05)); for (const [u, v] of [[p, m], [m, q]]) { const y = o => o === m ? top : eave; addStrut(b, [u[0], y(u) + .02, u[1]], [v[0], y(v) + .02, v[1]], .16, trim); } }
  addStrut(b, [r0[0], top + .06, r0[1]], [r1[0], top + .06, r1[1]], .14, shade(zinc, 1.15));
}
const at = (o, a) => (u, v) => [o[0] + u * Math.cos(a) + v * Math.sin(a), o[1] + u * Math.sin(a) - v * Math.cos(a)];

const hW = F + 5.2, hA = F + 4.6, hN = F + 3.9, hS = F + 4.4;
// Turned wing with the big exhibition gable; behind its east end the roof is flat.
const W = [[-42, -.25], [18.5, 12.3], [18.6, -8.1], [-40.2, -20.4]], T = at(W[0], Math.atan2(12.55, 60.5)), L1 = 37.6;
const WG = [T(-.3, -.4), T(L1, -.4), T(L1, 20.4), T(-.3, 20.4)];
wall(W[0], T(25.4, 0), hW, { wins: [[5, 9.6, F + 1, F + 3.4, 1], [15, 19.6, F + 1, F + 3.4, 1]] });
wall(W[2], W[3], hA, { wins: [[24, 30, F + 2.2, F + 3.6], [36, 42, F + 2.2, F + 3.6], [48, 54, F + 2.2, F + 3.6]] });
{ const { f, l } = wall(W[3], W[0], hW); bar(b, f, l / 2 - 1.5, l / 2 + 1.5, F, F + 4, 0, .1, trim); for (let i = 0; i < 2; i++) panel(b, f, l / 2 - 1.4 + i * 1.42, l / 2 - .04 + i * 1.42, F + .1, F + 3.9, .11, 0x5b757f, i ? GLOW : 0); }
gable(WG, hW + .1, 3.3, { wallTo: hA });
{ const { f, l } = runFrame(W[3], W[2]); panel(b, (u, y, d) => f(l - u, y, -d), l - L1 - .3, l + .2, hA, hW, 0, brick); }
flat([T(L1 - .6, -.2), W[1], W[2], T(L1 - .6, 20.4)], hA + .1); { const { f, l } = runFrame(W[2], W[3]); coping(f, 0, l - L1, hA + .1); } { const { f, l } = runFrame(W[1], W[2]); coping(f, 16, l, hA + .1); }
// Long hall: flat roof with a second gable over the learning rooms, set in from both ends.
const A = [[-17.1, 15.4], [43.6, 15.4], [43.3, -4.6], [-17.1, -4.6]];
const px = 35.4;   // left cheek of the porch
{ const { f, l } = wall([-2.9, 15.4], [px, 15.4], hA, { wins: [[4.2, 9.4, F + .5, F + 3.2, 1], [12, 17.2, F + .5, F + 3.2, 1], [19.8, 25, F + .5, F + 3.2, 1]] }); pipe(f, 35.9, hA); pipe(f, 10.7, hA); coping(f, 0, 46.5, hA + .1); }
{ const { f, l } = wall([43.5, 9.6], A[2], hA, { wins: [[5.6, 11.8, F + 1, F + 3.2]] }); coping(f, -5.9, l, hA + .1); const { f: g } = runFrame(A[1], [43.5, 9.6]); panel(b, g, 0, 5.8, F + 3.05, hA, 0, brick); panel(b, g, 0, 5.8, LOW, F, 0, 0x8f8b82); panel(b, g, 0, 1.2, F, F + 3.05, 0, brick); }
{ const { f, l } = wall(A[2], [18.6, -4.6], hA, { wins: [[3, 9, F + 1.4, F + 3], [14, 20, F + 1.4, F + 3]] }); coping(f, 0, l, hA + .1); }
{ const { f, l } = wall([-17.1, 4.9], A[0], hA, { wins: [[3, 7.5, F + 1, F + 3.2, 1]] }); coping(f, 0, l, hA + .1); pipe(f, 9.6, hA); }
flat([A[0], A[1], A[2], [18.6, -4.6], [-17.1, 4.9]], hA + .1);
rail([33.6, 15.4], A[1], hA + .35); rail(A[1], A[2], hA + .35); rail([-17.1, 6], A[0], hA + .35); rail(A[2], [19, -4.6], hA + .35);
gable([[6.4, 15.6], [32.6, 15.6], [32.6, 4.6], [6.4, 4.6]], hA + .75, 2.5, { wallTo: hA });
{ const f = (u, y, d = 0) => [u, y, 15.45 + d]; panel(b, f, 6.4, 32.6, hA, hA + .75, .02, trim); panel(b, (u, y, d) => [39 - u, y, 4.7 - d], 6.4, 32.6, hA, hA + .75, 0, trim); }
addBox(b, 24, 27, hA + .1, hA + 1.3, -1, 1.4, 0x8d9190); addBox(b, 5, 7, hA + .1, hA + 1.1, -2, 0, 0x8d9190);
// Corner porch: a brick beam on one corner pier, a glass lobby behind, open to the side.
{
  const f = (u, y, d = 0) => [u, y, 15.4 + d], hb = F + 3.05;
  // Take the wall away from the porch: only the beam over it is brick.
  panel(b, f, px, 43.6, hb, hA, .001, brick); for (let j = 0; j < 4; j++) panel(b, f, px, 43.6, hb + .02 + j * .39, hb + .38 + j * .39, .014, jitter(b, brick, .08));
  addQuad(b, [px, hb, 9.6], [43.6, hb, 9.6], [43.6, hb, 15.4], [px, hb, 15.4], 0xc2c1bb); addBox(b, px, 43.6, LOW, F, 9.6, 15.4, paveHex); addBox(b, 42.7, 43.6, F, hb, 14.2, 15.4, brick, 0, { bottom: false });
  const g = (u, y, d = 0) => [u, y, 11.6 + d]; curtainWall(b, g, px + .1, 41.6, F, hb, { cols: 5, rows: 2, glass: 0x5f7f86, frame: steel, lit: .5, d: 0, bar: .07, depth: .1 }); const e = (u, y, d = 0) => [41.6 + d, y, 11.6 - u]; curtainWall(b, e, 0, 2, F, hb, { cols: 1, rows: 2, glass: 0x5f7f86, frame: steel, lit: 0, d: 0, bar: .07, depth: .1 });
  panel(b, (u, y, d) => [px + d, y, 15.4 - u], 0, 3.8, F, hb, .01, brick); panel(b, (u, y, d = 0) => [u, y, 9.62 + d], 41.6, 43.6, F, hb, 0, brick);
  for (const u of [37.7, 38.1]) bar(b, g, u - .03, u + .03, F + .8, F + 1.7, .1, .18, 0x55585a);
  signText(b, f, '광주신창동', 40.2, hb + .92, .56, { d: .16, hex: 0xe6e4dc, gap: .1, w: .15 }); signText(b, f, '마한유적체험관', 39.5, hb + .16, .62, { d: .16, hex: 0xe6e4dc, gap: .12, w: .15 });
  steps(b, { u: 39.4, w: 7, edge: 17.6, y0: G + .1, y1: F, n: 2, tread: .4, hex: paveHex, base: LOW, cheek: false }); addBox(b, 35.9, 42.9, LOW, F, 15.4, 17.6, paveHex); for (const u of [35.95]) { for (let i = 0; i < 4; i++) addStrut(b, [u, F - .1 - i * .1, 15.8 + i * .9], [u, F + .9 - i * .1, 15.8 + i * .9], .03, steel); addStrut(b, [u, F + .9, 15.8], [u, F + .6, 18.5], .035, steel); addStrut(b, [u, F + .5, 15.8], [u, F + .2, 18.5], .025, steel); }
}
// Programme panel on the front wall, as on many days of the year; only colours and the plain name.
{ const f = (u, y, d = 0) => [u, y, 15.4 + d]; bar(b, f, 25.6, 31, F + 1.05, F + 4.05, .05, .16, steel); panel(b, f, 25.7, 30.9, F + 1.15, F + 3.95, .17, 0xb9aecb); panel(b, f, 27.5, 30.7, F + 1.35, F + 3.75, .18, 0xd6d3c8); signText(b, f, '체험', 26.6, F + 2.9, .6, { d: .19, hex: 0x4b3a68, w: .12 }); signText(b, f, '교육', 26.6, F + 2.1, .6, { d: .19, hex: 0x4b3a68, w: .12 }); for (let i = 0; i < 6; i++) panel(b, f, 27.7, 30.5, F + 1.5 + i * .37, F + 1.76 + i * .37, .19, [0xc7b35e, 0x9a90b4, 0xb8b6ad][i % 3]); }
// Neck with solar panels on its roof, and the south bar under its gable.
wall([-17, 15.4], [-17, 31], hN, { wins: [[3, 12.6, F + .6, F + 3.1, 1]] }); { const { f, l } = runFrame([-2.9, 31], [-2.9, 15.4]); panel(b, f, 0, l, LOW, F, 0, 0x8f8b82); curtainWall(b, f, 0, l, F, hN, { cols: 9, rows: 2, glass: 0x5f7f86, frame: trim, lit: .3, d: -.05, bar: .08, depth: .12 }); }
flat([[-17, 31.5], [-2.9, 31.5], [-2.9, 15.3], [-17, 15.3]], hN + .12, 0x5d666b); for (const x of [-17, -2.9]) addBox(b, x - .25, x + .25, hN, hN + .3, 15.4, 31, trim);
for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) { const x = -15.9 + i * 2.44, z = 16.4 + j * 2.35; addQuad(b, [x, hN + .35, z + 2], [x + 2.3, hN + .35, z + 2], [x + 2.3, hN + .85, z + .2], [x, hN + .85, z + .2], jitter(b, 0x2f3a49, .1)); addQuad(b, [x, hN + .2, z + .2], [x, hN + .85, z + .2], [x + 2.3, hN + .85, z + .2], [x + 2.3, hN + .2, z + .2], 0x74797b); }
const S = [[-23.6, 44.4], [14.4, 44.4], [14.2, 31], [-23.8, 30.8]];
{ const { f } = wall(S[0], S[1], hS, { wins: [[3, 9, F + .9, F + 3.2, 1], [12, 18, F + .9, F + 3.2, 1], [21, 27, F + .9, F + 3.2], [30, 35, F + .9, F + 3.2]] }); pipe(f, 10.5, hS); pipe(f, 28.5, hS); }
wall(S[1], S[2], hS, { wins: [[4, 9.4, F + .9, F + 3.2]] }); wall(S[2], [-2.9, 31], hS, { wins: [[4, 13, F + .9, F + 3.2, 1]] }); wall([-17, 31], S[3], hS); wall(S[3], S[0], hS, { wins: [[4, 9.4, F + .9, F + 3.2]] });
gable([[-24.1, 45], [14.9, 45], [14.7, 30.3], [-24.3, 30.3]], hS + .1, 3, { wallTo: hS });
// Paved court between the wings, falling to the south, with planted strips and a low hedge under the front.
for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const x = -2.6 + i * 3.6, z = 16.2 + j * 3.6; addQuad(b, [x, G + .05, z + 3.56], [x + 3.56, G + .05, z + 3.56], [x + 3.56, G + .05, z], [x, G + .05, z], jitter(b, paveHex, .05)); }
addBox(b, -2.6, 19, LOW, G + .035, 16.2, 30.6, 0x7a766d); addBox(b, 21, 35, LOW + .6, G + .12, 15.5, 17.4, 0x6a4a35); addBox(b, 20.5, 34.8, LOW, G + .1, 22.4, 25.2, 0x6f5a41);
for (let i = 0; i < 44; i++) { const front = i < 30, x = front ? 21.4 + i * .46 : 21 + (i - 30) * 1, z = front ? 16.3 + b.rng() * .5 : 23.8 + b.rng() * .5, h = .45 + b.rng() * .4, c = jitter(b, front ? 0x6b6a3f : 0x57583a, .2); for (let k = 0; k < 3; k++) { const a = k * 2.1 + b.rng(), q = [Math.cos(a) * .32, Math.sin(a) * .32]; addTri(b, [x - q[1] * .4, G, z + q[0] * .4], [x + q[1] * .4, G, z - q[0] * .4], [x + q[0], G + h, z + q[1]], c); addTri(b, [x + q[1] * .4, G, z - q[0] * .4], [x - q[1] * .4, G, z + q[0] * .4], [x + q[0], G + h, z + q[1]], c); } }
for (const [x, z] of [[18.6, 19], [44.6, 19]]) { addPolyFrustum(b, { cx: x, cz: z, y0: LOW, y1: G + 3.2, r0: .07, r1: .05, sides: 7, hex: 0x5a3a30 }); for (const s of BOTH) { addStrut(b, [x, G + 2.9, z], [x + s * .5, G + 3.1, z], .03, 0x5a3a30); addPolyFrustum(b, { cx: x + s * .5, cz: z, y0: G + 2.7, y1: G + 3.05, r0: .1, r1: .16, sides: 6, hex: 0xd8cfb4, bucket: GLOW }); } }
addBox(b, -10, -9, 0, 1.6, 20, 21, 0x57524b); // buried footing, marks y = 0
await finishModel(b, id, { quantum: .002, fine: .8 });
