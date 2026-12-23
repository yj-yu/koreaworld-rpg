// Gunsan Port coastal passenger terminal, Soryong-dong. It stands next to the
// international terminal (Imhae-ro 378-14); the 54.4 by 19.8 m outline with a
// porch on its land side is the one mapped just east of that building. Boats
// leave the quay on the other side for the Gogunsan islands, Yeondo, Gaeyado
// and Eocheongdo. Two storeys, arched metal roof, storey heights, facade
// materials, gates and fittings are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(378, [.62, .54, .4]), id = 'ferry-gunsan-coastal';
const G = .8, F = G + .3, U = 27.2, V = 9.9, L2 = F + 4.4, EAVE = F + 8.3, RISE = 2.3, N = 12, W = 2 * U / N;
const white = 0xb9bbb7, grey = 0x868c8e, dark = 0x3a4348, frame = 0x59646a, glass = 0x46636f, blue = 0x2f5876, stone = 0x8c867c, roofC = 0x71828b;
const f = wallFrame('front', V), r = wallFrame('back', V), L = wallFrame('left', U), Rr = wallFrame('right', U);
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
function cassette(g, u0, u1, y0, y1, d, hex, w = 1.5, h = 1.1) {
  const nx = Math.max(1, Math.round((u1 - u0) / w)), ny = Math.max(1, Math.round((y1 - y0) / h)), a = (u1 - u0) / nx, c = (y1 - y0) / ny;
  panel(b, g, u0, u1, y0, y1, d, shade(hex, .55));
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) panel(b, g, u0 + i * a + .012, u0 + (i + 1) * a - .012, y0 + j * c + .012, y0 + (j + 1) * c - .012, d + .015, jitter(b, hex, .04));
}

// Podium and forecourt.
addBox(b, -U - .15, U + .15, 0, F - .02, -V - .15, V + .15, stone);
addBox(b, -U - 1, U + 1, 0, G + .02, V, V + 6, 0x7f7b74); paving(b, -U - .95, U + .95, V + .1, V + 5.7, G + .05, { size: 1.6, hex: 0x8d8a83, bed: false });
addBox(b, -U - 1, U + 1, 0, G + .1, V + 5.7, V + 6, 0xa5a198); addBox(b, -U, U, G + .02, G + .066, V + 4.7, V + 5, 0x9f843f);
addBox(b, -U - 1, U + 1, 0, G + .02, -V - 5.5, -V, 0x7f7b74); paving(b, -U - .95, U + .95, -V - 5.4, -V - .1, G + .05, { size: 1.8, hex: 0x888680, bed: false });

// Land front. Middle three bays: double height hall glass; wings with ribbons.
const M = 2.5 * W / 1.25;
curtainWall(b, f, -M, M, L2 + .1, EAVE + .1, { cols: 12, rows: 3, glass, frame, lit: .35, bar: .06, depth: .14, d: .05 });
curtainWall(b, f, -M, M, F, L2 - .1, { cols: 12, rows: 2, glass, frame, lit: .55, bar: .06, depth: .14, d: .05 });
bar(b, f, -M, M, L2 - .15, L2 + .15, 0, .3, white);
for (const s of BOTH) {
  bar(b, f, s * M - .3, s * M + .3, F, EAVE + .8, 0, .5, white);
  const a = s < 0 ? -U : M + .3, c = s < 0 ? -M - .3 : U;
  for (let j = 0; j < 2; j++) for (let i = 0; i < 12; i++) panel(b, f, a + i * (c - a) / 12 + .012, a + (i + 1) * (c - a) / 12 - .012, F + j * .45 + .012, F + (j + 1) * .45 - .012, .06, jitter(b, stone, .1));
  panel(b, f, a, c, F, F + .9, .045, 0x55524c);
  curtainWall(b, f, a, c, F + .9, F + 3.1, { cols: 10, rows: 1, glass, frame, lit: .4, bar: .06, depth: .12 });
  cassette(f, a, c, F + 3.1, L2 + 1, .05, white); bar(b, f, a, c, L2 - .12, L2 + .06, .05, .16, blue);
  curtainWall(b, f, a, c, L2 + 1, L2 + 3, { cols: 10, rows: 1, glass, frame, lit: .3, bar: .06, depth: .12 });
  cassette(f, a, c, L2 + 3, EAVE + .2, .05, white);
  for (let i = 0; i <= 5; i++) { const u = a + (c - a) * i / 5; bar(b, f, u - .16, u + .16, F, EAVE + .5, .02, .34, white); }
  for (const y of [F + 3.12, L2 + 3.02]) bar(b, f, a, c, y, y + .07, .05, .8, grey); // sun shades
}
// Porch: white portal on the mapped projection, two glazed lobbies.
const P0 = -4.75, P1 = 4.05, PZ = V + 4, g = wallFrame('front', PZ, (P0 + P1) / 2), h = (P1 - P0) / 2, C = (P0 + P1) / 2;
slab(P0 - .7, P1 + .7, F + 3.6, F + 4.05, V, PZ + .9, white); slab(P0 - .74, P1 + .74, F + 3.86, F + 3.96, V, PZ + .94, blue);
slab(P0 - .5, P1 + .5, F + 4.05, F + 4.1, V + .1, PZ + .7, 0x6f7679);
for (let k = 0; k < 6; k++) for (let j = 0; j < 2; j++) slab(P0 + .5 + k * 1.45, P0 + .9 + k * 1.45, F + 3.57, F + 3.605, V + 1.1 + j * 2, V + 1.5 + j * 2, 0xffeccb, GLOW);
for (const x of [P0 - .3, P1 + .3]) { addBox(b, x - .28, x + .28, 0, F + 3.6, PZ - .1, PZ + .46, white); addBox(b, x - .3, x + .3, G, F + .5, PZ - .12, PZ + .48, stone); }
addBox(b, P0 - .8, P1 + .8, 0, F - .01, V, PZ + 1, 0x96928a); addBox(b, P0 - 1.1, P1 + 1.1, 0, G + .17, V, PZ + 1.35, 0x8b877e);
{ const q = wallFrame('front', V + 2.2, C); // draught lobby
  for (const s of BOTH) { panel(b, q, s < 0 ? -h : .15, s < 0 ? -.15 : h, F, F + 3.6, 0, 0x7a949c, GLOW); for (const [a, c] of [[.25, 1.2], [1.24, 2.2]]) { const u0 = s < 0 ? -c : a, u1 = s < 0 ? -a : c; bar(b, q, u0, u0 + .06, F, F + 2.4, 0, .07, frame); bar(b, q, u1 - .06, u1, F, F + 2.4, 0, .07, frame); bar(b, q, u0, u1, F + 2.34, F + 2.42, 0, .07, frame); bar(b, q, u0, u1, F, F + .1, 0, .07, frame); bar(b, q, s * 1.22 - s * .12 - .02, s * 1.22 - s * .12 + .02, F + .85, F + 1.45, .07, .14, 0xb4b7b2); }
    panel(b, q, s < 0 ? -h : .15, s < 0 ? -.15 : h, F + 1.15, F + 1.22, .012, 0x5a7f98); }
  bar(b, q, -h, h, F + 2.44, F + 2.6, 0, .12, white); for (let k = 0; k <= 6; k++) bar(b, q, -h + k * h / 3 - .04, -h + k * h / 3 + .04, F + 2.6, F + 3.6, 0, .1, frame); bar(b, q, -.15, .15, F, F + 3.6, 0, .14, white);
  for (const s of BOTH) { const e = wallFrame(s < 0 ? 'left' : 'right', h, C, V + 1.1); curtainWall(b, e, -1.1, 1.1, F, F + 3.6, { cols: 2, rows: 2, glass, frame, lit: .5, bar: .05, depth: .08 }); } }
// Name over the hall front.
bar(b, f, -M + .4, M - .4, EAVE - 1.05, EAVE + .02, .2, .42, blue);
signText(b, f, '군산항 연안여객선터미널', 0, EAVE - .87, .7, { d: .44, bucket: GLOW, gap: .22, hex: 0xefeade });
signText(b, g, '연안여객선 타는 곳', 0, F + 3.64, .2, { d: .92, hex: 0x2f4a5e, gap: .3 });

// Ends.
for (const [e, k] of [[L, 0], [Rr, 1]]) {
  for (let j = 0; j < 2; j++) for (let i = 0; i < 12; i++) panel(b, e, -V + i * V / 6 + .012, -V + (i + 1) * V / 6 - .012, F + j * .45 + .012, F + (j + 1) * .45 - .012, .03, jitter(b, stone, .1));
  panel(b, e, -V, V, F, F + .9, .015, 0x55524c); cassette(e, -V, V, F + .9, EAVE + .1, .015, white);
  for (let i = 0; i < 14; i++) { const z0 = -V + i * V / 7, z1 = z0 + V / 7, y = z => EAVE - .1 + RISE * (1 - (z / 12) ** 2); addQuad(b, e(z0, EAVE + .1, .02), e(z1, EAVE + .1, .02), e(z1, y(z1), .02), e(z0, y(z0), .02), jitter(b, white, .04)); }
  for (const u of [-5.4, 0, 5.4]) curtainWall(b, e, u - 1.7, u + 1.7, L2 + 1, L2 + 3, { cols: 3, rows: 1, glass, frame, lit: .3, d: .05, bar: .06, depth: .1 });
  for (const u of k ? [-5.4, 5.4] : [-5.4, 0]) curtainWall(b, e, u - 1.7, u + 1.7, F + 1, F + 3, { cols: 3, rows: 1, glass, frame, lit: .3, d: .05, bar: .06, depth: .1 });
  const u = k ? 0 : 5.4; bar(b, e, u - .75, u + .75, F, F + 2.3, .03, .14, frame); panel(b, e, u - .65, u + .65, F + .05, F + 2.2, .15, 0x6d7a7e); bar(b, e, u + .42, u + .47, F + .95, F + 1.25, .15, .22, 0xb4b7b2); bar(b, e, u - 1, u + 1, F + 2.6, F + 2.72, .03, 1.1, white);
  addStrut(b, e(-V + .25, F + .1, .12), e(-V + .25, EAVE, .12), .06, grey); addStrut(b, e(V - .25, F + .1, .12), e(V - .25, EAVE, .12), .06, grey);
}

// Quay side: five boarding gates under a canopy, waiting room glass above.
const dest = ['개야도', '연도', '어청도', '선유도', '도착'];
cassette(r, -U, U, F + 3.1, L2 + .9, .02, white); cassette(r, -U, U, EAVE - 1, EAVE + .2, .02, white);
curtainWall(b, r, -U + .3, U - .3, L2 + .9, EAVE - 1, { cols: 26, rows: 1, glass, frame, lit: .35, d: .03, bar: .06, depth: .12 });
panel(b, r, -U, U, F, F + 3.1, .01, shade(white, .8));
for (let i = 0; i < 5; i++) {
  const c = -U + 5.44 + i * 10.88, w = 5.1;
  curtainWall(b, r, c - w, c + w, F + .05, F + 2.95, { cols: 6, rows: 1, glass, frame, lit: .55, d: .04, bar: .06, depth: .1 });
  bar(b, r, c - 1, c + 1, F, F + 2.5, .1, .2, frame); for (const s of BOTH) { panel(b, r, c + (s < 0 ? -.9 : .03), c + (s < 0 ? -.03 : .9), F + .07, F + 2.4, .21, 0x86a0a8, GLOW); bar(b, r, c + s * .12 - .02, c + s * .12 + .02, F + .9, F + 1.4, .21, .27, 0xb4b7b2); }
  bar(b, r, c - 2, c + 2, F + 2.7, F + 3.3, .1, .26, blue); signText(b, r, dest[i], c, F + 2.8, .4, { d: .275, bucket: GLOW, gap: .4, hex: 0xefeade });
  for (const s of BOTH) { for (let k = 0; k < 3; k++) bar(b, r, c + s * 3.3 - .9, c + s * 3.3 + .9, F + .32, F + .36, .5 + k * .16, .63 + k * .16, 0x5b6b73); for (const t of BOTH) bar(b, r, c + s * 3.3 + t * .7 - .03, c + s * 3.3 + t * .7 + .03, G, F + .32, .52, .94, frame); }
}
addBox(b, -U, U, 0, F - .01, -V - 1.6, -V, 0x918e86);
const CY = F + 3.75; slab(-U, U, CY, CY + .22, -V - 4, -V, white); slab(-U - .04, U + .04, CY + .05, CY + .15, -V - 4.04, -V, blue);
for (let i = 0; i <= 10; i++) { const x = -U + .4 + i * (2 * U - .8) / 10; addPolyFrustum(b, { cx: x, cz: -V - 3.4, y0: G, y1: CY - .8, r0: .1, r1: .1, sides: 8, hex: white, capTop: false }); for (const s of BOTH) addStrut(b, [x, CY - .85, -V - 3.4], [x + s * .9, CY + .02, -V - 3.4], .06, white); if (i < 10) slab(x + 1.6, x + 3.8, CY - .035, CY + .005, -V - 2.2, -V - 2.02, 0xffeccb, GLOW); }

// Arched roof with standing seams, eaves two metres clear of both fronts.
const E = 12, X = U + 1.3, roofY = z => EAVE + RISE * (1 - (z / E) ** 2), S = 12, zs = Array.from({ length: S + 1 }, (_, i) => -E + 2 * E * i / S);
for (let i = 0; i < 34; i++) { const x0 = -X + i * 2 * X / 34, x1 = x0 + 2 * X / 34, c = jitter(b, roofC, .05); for (let k = 0; k < S; k++) addQuad(b, [x0, roofY(zs[k + 1]), zs[k + 1]], [x1, roofY(zs[k + 1]), zs[k + 1]], [x1, roofY(zs[k]), zs[k]], [x0, roofY(zs[k]), zs[k]], c);
  if (i % 2 === 0) for (let k = 0; k < S; k += 2) for (const s of BOTH) { const q = [[x0, roofY(zs[k]) - .01, zs[k]], [x0, roofY(zs[k + 2]) - .01, zs[k + 2]], [x0 + s * .001, roofY(zs[k + 2]) + .07, zs[k + 2]], [x0 + s * .001, roofY(zs[k]) + .07, zs[k]]]; if (s < 0) q.reverse(); addQuad(b, ...q.reverse(), 0x5b6b74); } }
for (const s of BOTH) { // gutters, gable trims, soffit
  slab(-X, X, EAVE - .3, EAVE + .06, s * E - .12, s * E + .12, white);
  for (let k = 0; k < S; k++) { const [a, c] = [zs[k], zs[k + 1]], x = s * X, q = [[x, roofY(a) - .34, a], [x, roofY(c) - .34, c], [x, roofY(c) + .05, c], [x, roofY(a) + .05, a]]; addQuad(b, ...(s > 0 ? q.reverse() : q), white); }
}
for (let k = 0; k < S; k++) addQuad(b, [-X, roofY(zs[k]) - .32, zs[k]], [X, roofY(zs[k]) - .32, zs[k]], [X, roofY(zs[k + 1]) - .32, zs[k + 1]], [-X, roofY(zs[k + 1]) - .32, zs[k + 1]], 0x9aa09f);
for (let i = 0; i <= 10; i++) for (const s of BOTH) { const x = -U + .3 + i * (2 * U - .6) / 10; if (s > 0 && Math.abs(x) < M) continue; addStrut(b, [x, EAVE - 1.1, s * (V + .3)], [x, EAVE - .1, s * (E - .3)], .05, white); }
for (const x of [-16, -5.4, 5.4, 16]) { addPolyFrustum(b, { cx: x, cz: 0, y0: roofY(0) - .1, y1: roofY(0) + .35, r0: .3, r1: .3, sides: 10, hex: grey }); addPolyFrustum(b, { cx: x, cz: 0, y0: roofY(0) + .35, y1: roofY(0) + .55, r0: .48, r1: .12, sides: 10, hex: white }); }

// Forecourt fittings: planters, benches, flagpoles, lamps, bollards, route board.
let seed = 3;
for (const x of [-21.5, -13.5, 12.5, 21]) { addBox(b, x - 1.9, x + 1.9, G, G + .5, V + 1.3, V + 2.3, 0x7f7a71); addBox(b, x - 1.78, x + 1.78, G + .5, G + .53, V + 1.42, V + 2.18, 0x4f4536); for (let k = 0; k < 4; k++) addBlob(b, { x: x - 1.25 + k * .83, y: G + .72, z: V + 1.8, rx: .5, ry: .32, rz: .4, midHex: k % 2 ? 0x46523a : 0x515a3e, sub: 1, seed: seed++ });
  for (let k = 0; k < 3; k++) slab(x - .9, x + .9, G + .44, G + .48, V + 3 + k * .17, V + 3.14 + k * .17, 0x7e6247); for (const s of BOTH) addBox(b, x + s * .7 - .04, x + s * .7 + .04, G, G + .44, V + 3.02, V + 3.46, frame); }
for (const x of [-10.5, -9.3, -8.1]) { addPolyFrustum(b, { cx: x, cz: V + 5.1, y0: G, y1: G + 7.2, r0: .06, r1: .035, sides: 8, hex: 0xa3a8a8 }); addPolyFrustum(b, { cx: x, cz: V + 5.1, y0: G, y1: G + .25, r0: .2, r1: .16, sides: 8, hex: stone }); }
for (const x of [-25, -17.5, 8.5, 17, 25]) { addPolyFrustum(b, { cx: x, cz: V + 5.2, y0: G, y1: G + 3.9, r0: .07, r1: .05, sides: 8, hex: frame }); slab(x - .4, x + .4, G + 3.9, G + 3.98, V + 4.9, V + 5.4, frame); slab(x - .33, x + .33, G + 3.865, G + 3.905, V + 4.95, V + 5.35, 0xffeccb, GLOW); }
for (let i = 0; i < 12; i++) { const x = P0 - 1.5 + i * 1.08; if (Math.abs(x - C) < 1.4) continue; addPolyFrustum(b, { cx: x, cz: V + 5.55, y0: G, y1: G + .78, r0: .075, r1: .07, sides: 8, hex: 0x9b9f9e }); addPolyFrustum(b, { cx: x, cz: V + 5.55, y0: G + .55, y1: G + .63, r0: .08, r1: .08, sides: 8, hex: 0xa08440, capTop: false }); }
{ const q = wallFrame('front', V + 1.6, 7.4); for (const s of BOTH) bar(b, q, s * .95 - .04, s * .95 + .04, G, G + 2.2, -.04, .04, frame); addBox(b, 6.45, 8.35, G + .8, G + 2.2, V + 1.55, V + 1.61, dark); panel(b, q, -.88, .88, G + .86, G + 2.14, .02, 0xb9b8ae); signText(b, q, '여객선 가는 곳', 0, G + 1.87, .15, { d: .03, hex: 0x2b4a60, gap: .3 }); ['어청도', '연도', '개야도', '선유도'].forEach((t, i) => { signText(b, q, t, 0, G + 1.62 - i * .2, .11, { d: .03, hex: 0x3c4245, gap: .2 }); panel(b, q, -.82, .82, G + 1.57 - i * .2, G + 1.58 - i * .2, .025, 0x83898a); }); }
handrail(b, [[-U + .3, G, -V - 5.3], [-14, G, -V - 5.3]], { h: 1.05, step: 1.9, rails: 3 }); handrail(b, [[14, G, -V - 5.3], [U - .3, G, -V - 5.3]], { h: 1.05, step: 1.9, rails: 3 });
await finishModel(b, id, { fine: .9 });
