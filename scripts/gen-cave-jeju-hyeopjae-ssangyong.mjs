// Ticket hall of the garden that holds Hyeopjaegul and Ssangyonggul, Hallim,
// Jeju. The two lava tubes lie underground and show nothing from above, so the
// visible entrance is this low hall: white walls, a front slope of orange tiles,
// skylights on a flat rear roof, a broad stone stair and grey block paving.
// Plan from the mapped outline and satellite pictures, front after a photograph
// looked at only; sides, rear and exact heights are estimates. +Z faces north-west.
import { GLOW, addBox, addPolyFrustum, addQuad, addTri, bar, curtainWall, finishModel, jitter, panel, paving, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(236, [.7, .56, .34]), id = 'cave-jeju-hyeopjae-ssangyong', G = 2, F = G + 1.35, P = G - .22;   // pivot ground, hall floor, paving
const white = 0xc4c1b8, stone = 0x85857f, basalt = 0x47443f, tile = 0xb0603f, wood = 0x7d5238, concrete = 0x9b9a93;
const X0 = -11.2, X1 = 10.2, EAVE = F + 4.05, RIDGE = F + 6.15, FLAT = F + 4.1;
// Slope of rolled tiles between an upper and a lower edge, given as end points.
function tiles(a0, a1, c0, c1, n, hex) {
  const L = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), up = v => [v[0], v[1] + .085, v[2]];
  for (let i = 0; i < n; i++) { const t0 = i / n, tm = (i + .62) / n, t1 = (i + 1) / n, h = jitter(b, hex, .1), rows = 2;
    for (let j = 0; j < rows; j++) { const k0 = j / rows, k1 = (j + 1) / rows, A = t => L(L(a0, a1, t), L(c0, c1, t), k0), C = t => L(L(a0, a1, t), L(c0, c1, t), k1), m = (t0 + tm) / 2, g = shade(h, j ? 1 : .94);
      addQuad(b, C(t0), up(C(m)), up(A(m)), A(t0), g); addQuad(b, up(C(m)), C(tm), A(tm), up(A(m)), shade(g, .9)); addQuad(b, C(tm), C(t1), A(t1), A(tm), shade(g, .72)); } }
}
// Hall: plinth, walls and porch.
addBox(b, X0 + .3, X1 - .3, 0, F, -9.2, 7.9, 0x77756e); addBox(b, X0 + .2, X1 - .2, F - .16, F, -9.3, 8.1, concrete);
addBox(b, X0 + .7, X1 - .5, F, FLAT, -8.9, 5.6, white);
const front = wallFrame('front', 5.6), back = wallFrame('back', 8.9), east = wallFrame('left', -(X0 + .7)), west = wallFrame('right', X1 - .5);
{ const n = 11, m = 7, U0 = X0 + .75, U1 = 3.7; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const w = (U1 - U0) / n, o = j % 2 ? w * .4 : 0, a = Math.max(U0, U0 + i * w - o), c = i === n - 1 ? U1 : U0 + (i + 1) * w - o, y = F + j * .56; panel(b, front, a + .02, c - .02, y + .02, y + .55, .04 + b.rng() * .05, jitter(b, basalt, .22)); } }
for (const u of [-7.4, -2.2]) { bar(b, front, u - 1, u + 1, F + 1.1, F + 2.9, .05, .16, 0x514a44); curtainWall(b, front, u - .9, u + .9, F + 1.2, F + 2.8, { cols: 2, rows: 1, d: .17, lit: .6 }); }
curtainWall(b, front, 3.9, 8.9, F + .05, F + 2.75, { cols: 4, rows: 1, d: .04, lit: .6 }); bar(b, front, 3.8, 9, F + 2.8, F + 3.6, .04, .14, 0x5f7f96);
signText(b, front, '매표소 입구', 6.4, F + 3, .42, { d: .16, bucket: GLOW, gap: .04, w: .055 });
for (const x of [X0 + .55, -4.2, 3.7, X1 - .75]) addBox(b, x - .32, x + .32, F, FLAT - .6, 7, 7.64, white);
addBox(b, X0 + .1, X1 - .1, FLAT - .62, EAVE + .02, 6.9, 8.15, white); addBox(b, X0 + .1, X1 - .1, FLAT - .1, FLAT, 5.5, 7, shade(white, .8));
// Front slope with its verges, a short rear slope behind the ridge.
tiles([X0, RIDGE, .1], [X1, RIDGE, .1], [X0, EAVE, 8.6], [X1, EAVE, 8.6], 46, tile); tiles([X1, RIDGE, 0], [X0, RIDGE, 0], [X1, FLAT + 1.1, -1.7], [X0, FLAT + 1.1, -1.7], 40, 0xb87a58);
addBox(b, X0 - .05, X1 + .05, RIDGE - .05, RIDGE + .2, -.18, .28, shade(tile, .85)); addBox(b, X0, X1, EAVE - .1, EAVE - .01, 8.1, 8.62, shade(white, .85));
for (const [x, s] of [[X0 + .3, -1], [X1 - .3, 1]]) { const q = [[8.15, EAVE - .02], [.1, RIDGE - .02], [-1.7, FLAT + 1.08], [-1.7, FLAT - .1], [8.15, FLAT - .1]].map(([z, y]) => [x, y, z]); for (const [i, j, k] of [[0, 1, 4], [1, 2, 3], [1, 3, 4]]) s > 0 ? addTri(b, q[i], q[k], q[j], white) : addTri(b, q[i], q[j], q[k], white);
  const e = x + s * .32; for (const [z0, y0, z1, y1] of [[8.7, EAVE, .1, RIDGE], [.1, RIDGE, -1.7, FLAT + 1.1]]) { const v = [[e - .16, y0 + .2, z0], [e + .16, y0 + .2, z0], [e + .16, y1 + .2, z1], [e - .16, y1 + .2, z1]], d = p => [p[0], p[1] - .34, p[2]]; addQuad(b, ...v, shade(tile, .9)); addQuad(b, d(v[1]), d(v[2]), v[2], v[1], white); addQuad(b, d(v[3]), d(v[0]), v[0], v[3], white); addQuad(b, d(v[0]), d(v[1]), v[1], v[0], white); } }
// Flat rear roof with five skylights, tiled skirt round it.
addQuad(b, [X0 + .4, FLAT + .06, -1.7], [X1 - .4, FLAT + .06, -1.7], [X1 - .4, FLAT + .06, -7.6], [X0 + .4, FLAT + .06, -7.6], 0x9c9689); addQuad(b, [X1, FLAT, -1.7], [X0, FLAT, -1.7], [X0, FLAT + 1.1, -1.7], [X1, FLAT + 1.1, -1.7], white);
for (let i = 0; i < 5; i++) { const x = -7.6 + i * 2.75; addBox(b, x - .7, x + .7, FLAT, FLAT + .3, -5.4, -4, 0x8a877f); addPolyFrustum(b, { cx: x, cz: -4.7, y0: FLAT + .3, y1: FLAT + .72, r0: .62, r1: .25, sides: 8, hex: 0xc3c9c8, bucket: i % 2 ? 0 : GLOW }); }
for (const x of [X0 + .3, X1 - .3]) addBox(b, x - .14, x + .14, FLAT, FLAT + .55, -7.7, -1.7, white); addBox(b, X0 + .2, X1 - .2, FLAT, FLAT + .55, -7.9, -7.62, white);
tiles([X1 + .1, FLAT + .5, -7.85], [X0 - .1, FLAT + .5, -7.85], [X1 + .5, EAVE - .62, -10.1], [X0 - .4, EAVE - .62, -10.1], 44, tile); tiles([X1 + .02, FLAT + .5, -2.6], [X1 + .02, FLAT + .5, -7.85], [X1 + 1.1, EAVE - .4, -2.6], [X1 + 1.1, EAVE - .4, -10.1], 14, tile);
addBox(b, X0 - .3, X1 + .4, EAVE - .85, EAVE - .7, -9.95, -8.8, shade(white, .85));
for (let i = 0; i < 5; i++) { const u = -8 + i * 4; bar(b, back, u - 1.15, u + 1.15, F + .75, F + 2.7, .02, .12, 0x6b6d69); curtainWall(b, back, u - 1.05, u + 1.05, F + .85, F + 2.6, { cols: 2, rows: 1, d: .13, lit: .4 }); }
for (const [f, us] of [[east, [-4.5, 0, 4.5]], [west, [-3.2]]]) for (const u of us) { bar(b, f, u - .95, u + .95, F + .9, F + 2.6, .02, .12, 0x6b6d69); curtainWall(b, f, u - .85, u + .85, F + 1, F + 2.5, { cols: 2, rows: 1, d: .13, lit: .4 }); }
for (const [f, u0, u1] of [[east, -8.9, 5.6], [west, -5.6, 8.9]]) bar(b, f, u0, u1, F, F + .5, .01, .07, shade(basalt, 1.3));
// Side terrace with a small grey annexe and its flat canopy.
addBox(b, X1 - .3, 16.4, 0, F - .02, -6.6, 9.4, 0x7f7d76); paving(b, X1 - .1, 16.2, -6.4, 9.3, F + .005, { size: 1.5, hex: 0x8b8a84, bed: false });
addBox(b, 11.2, 15, F, F + 3.3, -6.2, -1.6, 0x8c8f8f); addBox(b, 10.9, 15.4, F + 3.3, F + 3.5, -6.5, .4, white); for (const x of [11.2, 15]) addBox(b, x - .1, x + .1, F, F + 3.3, .1, .3, 0xa9a9a3);
{ const f = wallFrame('front', -1.6, 13.1); panel(b, f, -1.6, -.2, F + .1, F + 2.4, .03, 0x4f6a55); curtainWall(b, f, .1, 1.7, F + .05, F + 2.3, { cols: 2, rows: 1, d: .03, lit: 1 }); }
// Broad stair with a timber ramp on its left, slanting and level stone parapets.
const ZT = 9.4, N = 10, TR = .4; steps(b, { u: 11.8, w: 8.2, edge: ZT, y0: P, y1: F, n: N, tread: TR, cheek: false, base: 0, hex: 0x8d8c85 });
addBox(b, 5.6, X1, 0, F - .01, 7.9, ZT, 0x7f7d76);
{ const z1 = ZT + N * TR, q = [[5.7, F + .01, ZT], [7.7, F + .01, ZT], [7.7, P + .06, z1], [5.7, P + .06, z1]]; for (let i = 0; i < 12; i++) { const L = (a, c, t) => a.map((v, k) => v + (c[k] - v) * t), t = i / 12, e = (i + .93) / 12; addQuad(b, L(q[0], q[3], e), L(q[1], q[2], e), L(q[1], q[2], t), L(q[0], q[3], t), jitter(b, wood, .14)); }
  for (const x of [5.4, 7.7]) { const w = x < 6 ? .3 : .16, h = x < 6 ? .95 : .2, hex = x < 6 ? stone : wood, t = [[x, F + h, ZT], [x + w, F + h, ZT], [x + w, P + h, z1], [x, P + h, z1]], lo = v => [v[0], 0, v[2]]; addQuad(b, t[3], t[2], t[1], t[0], shade(hex, 1.08)); addQuad(b, lo(t[3]), lo(t[2]), t[2], t[3], hex); addQuad(b, lo(t[2]), lo(t[1]), t[1], t[2], hex); addQuad(b, lo(t[0]), lo(t[3]), t[3], t[0], hex); }
  addBox(b, 5.25, 5.85, 0, P + 1.15, z1, z1 + .6, stone); addPolyFrustum(b, { cx: 5.55, cz: z1 + .3, y0: P + 1.15, y1: P + 1.4, r0: .3, r1: .08, sides: 4, hex: stone, rot: Math.PI / 4 });
  addBox(b, 5.4, 5.7, F - .1, F + .95, 8.15, ZT, stone);
  for (let i = 0; i < 6; i++) { const a = 9 + i * .84; for (let j = 0; j < 3; j++) { const y = [0, P + .5, P + 1.15][j], t = [P + .49, P + 1.14, F + .75][j]; addBox(b, 15.95, 16.4, y, t, a, a + .82, jitter(b, 0x8f8e88, .1)); } } addBox(b, 15.88, 16.47, F + .75, F + .87, -6.6, 14.1, 0xa3a29b); addBox(b, 16, 16.35, F, F + .75, -6.6, 9, stone); }
// Grey block paving, low basalt kerbs, notice board and the name stone.
addBox(b, 1.5, 21, 0, P - .01, 13.3, 20.8, 0x605f5b); paving(b, 1.5, 21, 13.4, 20.8, P, { size: 1.15, hex: 0x7a7975, bed: false });
for (const [x0, z0, x1, z1, n] of [[1, 14.4, 1, 20.5, 7], [21.6, 14.6, 21.6, 20.5, 7], [16.9, 13.4, 21.2, 13.2, 5], [-9.5, 9.4, 4.8, 9.8, 12]]) for (let i = 0; i < n; i++) { const t = (i + b.rng() * .5) / (n - .5), r = .34 + b.rng() * .24; addBlob(b, { x: x0 + (x1 - x0) * t, y: G - (z0 < 10 ? .7 : .2) + r * .3, z: z0 + (z1 - z0) * t, rx: r * 1.3, ry: r, rz: r, hex: 0x4d4a46, midHex: 0x4d4a46, shadeHex: 0x35332f, sunHex: 0x625e58, sub: 0, seed: i + 3 }); }
{ const f = wallFrame('front', 13.4, -1.2); addBox(b, -2.6, .2, G - .6, G + .9, 13.1, 13.3, 0x6f6e69); bar(b, f, -1.7, 1.7, G + .5, G + 2, -.2, 0, 0x8a8b87); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) panel(b, f, -1.55 + i * 1.05, -.6 + i * 1.05, G + .6 + j * .68, G + 1.2 + j * .68, .02, jitter(b, [0x57704f, 0x5b6670, 0x7c6a52][(i + j) % 3], .1)); }
{ const f = wallFrame('front', 15.1, 18.6); addPolyFrustum(b, { cx: 18.6, cz: 14.7, y0: G - .5, y1: P + .35, r0: 2, r1: 1.8, sides: 8, hex: 0x5a5751 }); addBox(b, 17, 20.2, P + .3, P + 1.75, 14.4, 15, basalt); addBox(b, 17.3, 19.7, P + 1.75, P + 1.95, 14.45, 14.95, shade(basalt, 1.15)); panel(b, f, -1.45, 1.45, P + .5, P + 1.6, -.08, 0x5b5852); signText(b, f, '협재굴', 0, P + 1.12, .4, { d: -.05, bucket: GLOW, gap: .05, w: .055 }); signText(b, f, '쌍용굴', 0, P + .58, .4, { d: -.05, bucket: GLOW, gap: .05, w: .055 }); }
// Clipped junipers beside the porch.
for (const [x, z, h, r] of [[-8.6, 11.2, 2.7, 1], [-6.2, 11.6, 3.1, 1.15], [-3.7, 11.3, 2.6, 1], [2.6, 11.4, 2.3, .85]]) { const y = G - 1; addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + h * .45, r0: r * .75, r1: r, sides: 7, hex: 0x3c4a32 }); addPolyFrustum(b, { cx: x, cz: z, y0: y + h * .45, y1: y + h * 1.15, r0: r, r1: .12, sides: 7, hex: jitter(b, 0x46563a, .1) }); }
await finishModel(b, id, { quantum: .001, fine: .9 });
