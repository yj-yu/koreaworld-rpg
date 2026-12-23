// Jeonju Zoo, 68 Sori-ro (opened 1978): the main gate between the car park and
// the tree-lined avenue. A newspaper column says that the gate was built in
// hanok style and that a Hangul board reading 전주동물원 replaced the first one.
// The mapped outline (17 x 9 m) and the satellite picture show one long
// hipped-gable roof with a flat canopy behind it; bays, colours, the offices in
// the end bays and all heights are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, brackets, column, finishModel, jitter, paintedBeam, panel, paving, shade, startModel, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1978, [.62, .5, .3]), id = 'zoo-jeonju-park';
const F = 1.15;                              // gate floor; the pivot ground is y = 1
const red = 0x7a3a2c, cream = 0xc9c0ab, stone = 0x9a948a, frame = 0x444a4c, steel = 0x969b9d, glass = 0x4c6670;
const XS = [-7.4, -4.9, -1.75, 1.75, 4.9, 7.4], ZC = 3, U = 7.65;

// Granite floor almost level with the car park, one low step all round.
addBox(b, -8.6, 8.6, 0, F - .012, -4.1, 4.1, stone); addBox(b, -9, 9, 0, F - .09, -4.5, 4.5, shade(stone, .9));
paving(b, -8.5, 8.5, -4, 4, F, { size: 1.45, hex: 0x99948a, bed: false });

// Gate: five bays, three of them open, under one long roof.
const f = wallFrame('front', ZC), k = wallFrame('back', ZC), CT = F + 4.2;
for (const x of XS) for (const z of [-ZC, ZC]) column(b, x, z, F, CT, .27, { hex: red, head: HUE.green, sides: 8, foot: 0xb0a99c });
for (const g of [f, k]) {
  for (let i = 1; i < 4; i++) { const u0 = XS[i], u1 = XS[i + 1], c = (u0 + u1) / 2; bar(b, g, u0 + .2, u1 - .2, CT - .95, CT - .7, -.1, .1, red); panel(b, g, u0 + .2, u1 - .2, CT - .7, CT - .4, .02, cream); for (let j = 0; j < 4; j++) { const u = u0 + .6 + (u1 - u0 - 1.2) * j / 3; panel(b, g, u - .05, u + .05, CT - .7, CT - .4, .035, HUE.teal); } for (const e of BOTH) { const u = c + e * ((u1 - u0) / 2 - .4); addQuad(b, ...(e > 0 ? [g(u - .28, CT - .95, .03), g(u + .28, CT - 1.4, .03), g(u + .28, CT - .95, .03), g(u - .28, CT - .95, .03)] : [g(u - .28, CT - .95, .03), g(u - .28, CT - 1.4, .03), g(u + .28, CT - .95, .03), g(u - .28, CT - .95, .03)]), HUE.green); } }
  paintedBeam(b, g, U, CT - .4, .42, { bays: 5, d: .2 }); bar(b, g, -U - .15, U + .15, CT + .02, CT + .16, -.24, .3, red);
  brackets(b, g, U, CT + .16, .78, { sets: 7, levels: 2, reach: .3, size: .19 });
}
for (const side of ['left', 'right']) { const g = wallFrame(side, U); paintedBeam(b, g, ZC, CT - .4, .42, { bays: 2, d: .12 }); bar(b, g, -ZC, ZC, CT + .02, CT + .16, -.2, .25, red); brackets(b, g, ZC, CT + .16, .78, { sets: 3, levels: 2, reach: .3, size: .19 }); }
tiledRoof(b, { X: 9.1, Z: 4.85, eave: CT + 1.02, ridge: F + 8.2, lift: .5, pitch: .62, seg: 3, rafters: { step: 1.1, inset: 1.7, hex: HUE.green, flying: false }, ridgeH: .55 });
addQuad(b, [-U, CT + .5, -2.9], [U, CT + .5, -2.9], [U, CT + .5, 2.9], [-U, CT + .5, 2.9], 0x4f6b5c); // boarded ceiling
for (const x of [-3.3, 0, 3.3]) for (const e of BOTH) addBox(b, x - .32, x + .32, CT + .36, CT + .48, e * 1.4 - .1, e * 1.4 + .1, 0xffe9c6, GLOW, { bottom: true, top: false });
// Name board, tilted forward under the eave.
{ const t = (u, y, d = 0) => { const q = (y - CT + .35) * .16; return [u, y, ZC + .86 + q + d]; };
  bar(b, t, -2.75, 2.75, CT - .42, CT + .92, -.1, .04, 0x6a4a30); panel(b, t, -2.6, 2.6, CT - .28, CT + .78, .045, 0x23292b); signText(b, t, '전주동물원', 0, CT - .14, .8, { d: .06, hex: 0xe5dcc4, gap: .16, bucket: GLOW, w: .13 }); }

// Entry lanes: turnstiles in the middle bay, wide leaves in the side bays.
for (const x of [-1.3, 0, 1.3]) { addBox(b, x - .13, x + .13, F, F + 1.02, -1.1, .5, steel); addBox(b, x - .15, x + .15, F + 1.02, F + 1.08, -1.14, .54, 0x51585a); addBox(b, x - .05, x + .05, F + .82, F + .92, .5, .515, 0x86a06f, GLOW); }
for (const x of [-1.3, 0]) for (let a = 0; a < 2; a++) { const w = Math.PI * 2 * a / 3 + .5; addStrut(b, [x + .13, F + .86, -.3], [x + .5, F + .86 + Math.sin(w) * .34, -.3 + Math.cos(w) * .34], .024, 0xb1b5b4); }
for (const s of BOTH) { const x0 = s > 0 ? 2.05 : -4.6, g = wallFrame('front', -.3); for (const y of [.12, 1.45]) bar(b, g, x0, x0 + 2.55, F + y, F + y + .07, 0, .06, frame); for (let i = 0; i <= 12; i++) { const u = x0 + 2.5 * i / 12; bar(b, g, u, u + .05, F + .1, F + 1.75 + (i % 2 ? 0 : .12), .01, .05, frame); } }
for (const [t, c] of [['출구', -3.32], ['입구', 3.32]]) { bar(b, f, c - .8, c + .8, CT - 1.62, CT - 1.02, -.06, .08, 0x3e5a4c); signText(b, f, t, c, CT - 1.52, .4, { d: .1, bucket: GLOW, gap: .5 }); }

// End bays: ticket office (right) and guide office (left), full depth.
const pane = (w, u0, u1, y0, y1, lit) => { panel(b, w, u0, u1, y0, y1, .035, lit ? 0x8f9d96 : glass, lit ? GLOW : 0); for (const u of [u0, (u0 + u1) / 2 - .03, u1 - .06]) bar(b, w, u, u + .06, y0, y1, .03, .1, frame); for (const y of [y0, y1 - .06]) bar(b, w, u0, u1, y, y + .06, .03, .1, frame); };
for (const s of BOTH) {
  const c = s * 6.15, H = 1.25, D = 3, T = CT - .4, g = wallFrame('front', D, c), r = wallFrame('back', D, c), sides = [wallFrame('left', H, c), wallFrame('right', H, c)], out = sides[s > 0 ? 1 : 0], inn = sides[s > 0 ? 0 : 1];
  for (const [w, V] of [[g, H], [r, H], [sides[0], D], [sides[1], D]]) {
    panel(b, w, -V, V, F, T, 0, cream);
    const n = Math.round(2 * V / .62); for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) panel(b, w, -V + i * 2 * V / n + .012, -V + (i + 1) * 2 * V / n - .012, F + .05 + j * .27, F + .3 + j * .27, .03, jitter(b, 0x8d6554, .12));
    bar(b, w, -V, V, F + .87, F + .94, 0, .07, stone); bar(b, w, -V, V, F + 2.75, F + 2.9, 0, .1, red);
    if (V > 2) for (const u of [-1, 1]) bar(b, w, u - .1, u + .1, F, T, 0, .1, red);
  }
  pane(g, -.85, .85, F + 1.05, F + 2.55, true); bar(b, g, -.95, .95, F + .96, F + 1.05, .03, .5, 0xaaa496); bar(b, g, -.95, .95, F + 2.95, F + 3.6, .05, .2, 0x3a4a4e); signText(b, g, s > 0 ? '매표소' : '안내소', 0, F + 3.05, .44, { d: .22, bucket: GLOW, gap: .22 });
  pane(r, -.8, .8, F + 1.1, F + 2.4, s > 0); pane(out, -.75, .75, F + 1.1, F + 2.45, true); pane(out, s > 0 ? 1.4 : -2.6, s > 0 ? 2.6 : -1.4, F + 1.1, F + 2.45, false);
  bar(b, inn, s > 0 ? 1.4 : -2.4, s > 0 ? 2.4 : -1.4, F + .02, F + 2.3, .02, .13, 0x4c3a2c);
  // Low wall with a tiled coping to the hedges on either side.
  { const a = s > 0 ? 7.7 : -12.4, e = s > 0 ? 12.4 : -7.7; addBox(b, a, e, 0, F + .75, -.24, .24, stone); for (const z of BOTH) for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) { const x0 = a + (e - a) * i / 5 + .02, x1 = a + (e - a) * (i + 1) / 5 - .02, y = F - .1 + j * .42, q = [[x0, y, z * .25], [x1, y, z * .25], [x1, y + .39, z * .25], [x0, y + .39, z * .25]]; addQuad(b, ...(z > 0 ? q : q.reverse()), jitter(b, stone, .15)); }
    addBox(b, a, e, F + .75, F + 1.5, -.2, .2, cream);
    for (const z of BOTH) { const q = [[a, F + 1.86, 0], [e, F + 1.86, 0], [e, F + 1.53, z * .5], [a, F + 1.53, z * .5]]; addQuad(b, ...(z > 0 ? q.reverse() : q), HUE.tile); for (let x = a + .18; x < e; x += .42) addStrut(b, [x, F + 1.88, 0], [x, F + 1.57, z * .5], .055, HUE.roll); } addBox(b, a, e, F + 1.82, F + 2.02, -.12, .12, HUE.ridge); }
}
// Flat canopy behind the gate, over the way to the avenue.
{ const y = F + 3.3; addBox(b, -8.4, 7, y, y + .3, -8.3, -4.95, 0x77787a, 0, { bottom: true }); addBox(b, -8.55, 7.15, y + .22, y + .42, -8.45, -8.3, 0x8f9294); for (let i = 0; i < 11; i++) addBox(b, -8.4 + i * 1.5, -8.32 + i * 1.5, y + .3, y + .36, -8.3, -4.95, 0x67696b);
  for (const x of [-7.8, -3, 1.8, 6.4]) { addPolyFrustum(b, { cx: x, cz: -7.9, y0: .6, y1: y, r0: .11, r1: .11, sides: 8, hex: frame }); addBox(b, x - .08, x + .08, y - .22, y, -8.2, -5, frame); }
  addBox(b, -8.4, 7, 0, F - .1, -8.3, -4.1, shade(stone, .95)); paving(b, -8.3, 6.9, -8.2, -4.55, F - .085, { size: 1.6, hex: 0x99948a, bed: false }); for (const x of [-5.4, -.6, 4.1]) addBox(b, x - .6, x + .6, y - .06, y - .01, -6.8, -6.6, 0xffe9c6, GLOW, { bottom: true }); }
// Guide map, planters and lamps in front of the end bays.
{ const g = wallFrame('front', 5, -10.6); for (const u of [-1.25, 1.2]) bar(b, g, u, u + .1, .5, F + 2.35, -.06, .04, 0x5b4a3c); bar(b, g, -1.35, 1.4, F + .85, F + 2.2, 0, .07, 0x5b4a3c); panel(b, g, -1.24, 1.29, F + .95, F + 1.82, .075, 0x71835d);
  for (const [u0, u1, y0, y1, h] of [[-1.1, -.35, 1, 1.35, 0x5d7f87], [-.2, .5, 1.3, 1.75, 0xa08c5e], [.62, 1.2, 1.02, 1.4, 0x8d6a4d], [-1, -.5, 1.48, 1.74, 0x4f6647]]) panel(b, g, u0, u1, F + y0, F + y1, .083, h); for (const [u0, u1, y0, y1] of [[-1.24, 1.29, 1.39, 1.44], [.53, .59, .95, 1.82], [-.3, -.24, .95, 1.4]]) panel(b, g, u0, u1, F + y0, F + y1, .09, 0xcfc7b3); signText(b, g, '안내도', .02, F + 1.88, .26, { d: .08, gap: .5 }); bar(b, g, -1.35, 1.4, F + .85, F + 2.2, -.05, -.001, 0x5b4a3c); }
let seed = 5;
for (const x of [-6.1, 6.1, 10.6]) { const z = x > 9 ? 1.2 : 5.1; addBox(b, x - 1, x + 1, .5, F + .34, z - .36, z + .36, 0x8d8a80); for (let i = 0; i < 3; i++) addBlob(b, { x: x - .6 + i * .6, y: F + .48, z, rx: .36, ry: .3, rz: .32, midHex: i % 2 ? 0x46513a : 0x595640, jit: .3, sub: 0, seed: seed += 3 }); }
for (const x of [-8.6, 8.6]) { addPolyFrustum(b, { cx: x, cz: 5.4, y0: .5, y1: F + 2.9, r0: .08, r1: .055, sides: 8, hex: frame }); addPolyFrustum(b, { cx: x, cz: 5.4, y0: F + 2.9, y1: F + 3.3, r0: .15, r1: .19, sides: 8, hex: 0xffe9c6, bucket: GLOW, capTop: false }); addPolyFrustum(b, { cx: x, cz: 5.4, y0: F + 3.3, y1: F + 3.5, r0: .28, r1: .04, sides: 8, hex: frame, capBot: true }); }
for (const x of [-4.2, -2.1, 0, 2.1, 4.2]) addPolyFrustum(b, { cx: x, cz: 7.2, y0: .5, y1: F + .65, r0: .11, r1: .1, sides: 8, hex: 0x7d8284 });
await finishModel(b, id, { fine: 1 });
