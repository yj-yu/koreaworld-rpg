// Jeonju Zoo, 68 Sori-ro (opened 1978): the main gate. A newspaper column says
// the gate was built in hanok style and that its first name board gave way to a
// Hangul one reading 전주동물원. The number of bays, sizes, colours, the ticket
// office and the guide office beside it, and the exact spot are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, brackets, column, finishModel, handrail, jitter, paintedBeam, panel, paving, shade, startModel, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1978, [.62, .5, .3]), id = 'zoo-jeonju-park';
const F = 4.2;                               // gate floor; the pivot ground is y = 3.6
const red = 0x7a3a2c, cream = 0xc9c0ab, stone = 0x9a948a, frame = 0x444a4c, steel = 0x969b9d, glass = 0x4c6670;
const XS = [-6.7, -2.75, 2.75, 6.7], ZC = 2.35;

// Terrace: coursed stone, granite paving, steps down to the forecourt.
stoneBase(b, -17.6, 17.6, 0, F, -4.2, 5.2, { course: .84, block: 3.4, hex: stone, cap: .2 });
paving(b, -17.4, 17.4, -4, 5.05, F + .012, { size: 2.2, hex: 0x99948a, bed: false });
for (let k = 0; k < 8; k++) addBox(b, -7.4, 7.4, 0, F - (k + 1) * .165, 5.2 + k * .34, 5.2 + (k + 1) * .34 + .02, shade(0x9d988e, k % 2 ? 1.05 : .95));
for (const x of [-7.55, 7.55]) { addBox(b, x - .16, x + .16, 0, F + .02, 5.2, 6.6, shade(stone, 1.08)); addBox(b, x - .16, x + .16, 0, F - .75, 6.6, 8, shade(stone, 1.08)); }
for (const x of [-2.6, 2.6]) handrail(b, [[x, F, 5.25], [x, F - 1.32, 7.9]], { h: .9, rails: 2, step: 1.7, hex: steel });
for (const s of BOTH) handrail(b, [[s * 7.7, F, 5.05], [s * 17.4, F, 5.05], [s * 17.4, F, 2.9]], { h: 1.05, rails: 2, step: 3.2, hex: 0x5b4a3c, r: .032 });

// Central gate: three open bays between eight round columns, painted beams,
// brackets and a hipped-gable tiled roof.
const f = wallFrame('front', ZC), k = wallFrame('back', ZC), CT = F + 4.35;
for (const x of XS) for (const z of [-ZC, ZC]) column(b, x, z, F, CT, .27, { hex: red, head: HUE.green, sides: 8, foot: 0xb0a99c });
for (const g of [f, k]) {
  for (let i = 0; i < 3; i++) { const u0 = XS[i], u1 = XS[i + 1], c = (u0 + u1) / 2; bar(b, g, u0 + .2, u1 - .2, CT - .95, CT - .7, -.1, .1, red); panel(b, g, u0 + .2, u1 - .2, CT - .7, CT - .4, .02, cream); for (let j = 0; j < 4; j++) { const u = u0 + .6 + (u1 - u0 - 1.2) * j / 3; panel(b, g, u - .05, u + .05, CT - .7, CT - .4, .035, HUE.teal); } for (const e of BOTH) { const u = c + e * ((u1 - u0) / 2 - .5); addQuad(b, g(u - e * .28, CT - .95, .03), g(u + e * .28, CT - 1.4, .03), g(u + e * .28, CT - .95, .03), g(u - e * .28, CT - .95, .03), HUE.green); } }
  paintedBeam(b, g, 6.95, CT - .4, .42, { bays: 3, d: .2 }); bar(b, g, -7.1, 7.1, CT + .02, CT + .16, -.24, .3, red);
  brackets(b, g, 6.95, CT + .16, .78, { sets: 5, levels: 2, reach: .34, size: .19 });
}
for (const side of ['left', 'right']) { const g = wallFrame(side, 6.95); paintedBeam(b, g, ZC, CT - .4, .42, { bays: 1, d: .12 }); bar(b, g, -ZC, ZC, CT + .02, CT + .16, -.2, .25, red); brackets(b, g, ZC, CT + .16, .78, { sets: 2, levels: 2, reach: .34, size: .19 }); }
tiledRoof(b, { X: 9, Z: 4.5, eave: CT + 1.02, ridge: F + 8.35, lift: .62, pitch: .7, seg: 3, rafters: { step: 1.4, inset: 2, hex: HUE.green, flying: false }, ridgeH: .55 });
addQuad(b, [-6.9, CT + .5, -2.3], [6.9, CT + .5, -2.3], [6.9, CT + .5, 2.3], [-6.9, CT + .5, 2.3], 0x4f6b5c); // boarded ceiling
for (const x of [-4.7, 0, 4.7]) for (const e of BOTH) addBox(b, x - .32, x + .32, CT + .36, CT + .48, e * 1.1 - .1, e * 1.1 + .1, 0xffe9c6, GLOW, { bottom: true, top: false });
// Name board, tilted forward under the eave.
{ const t = (u, y, d = 0) => { const q = (y - CT + .35) * .16; return [u, y, ZC + .92 + q + d]; };
  bar(b, t, -2.75, 2.75, CT - .42, CT + .92, -.1, .04, 0x6a4a30); panel(b, t, -2.6, 2.6, CT - .28, CT + .78, .045, 0x23292b); signText(b, t, '전주동물원', 0, CT - .14, .8, { d: .06, hex: 0xe5dcc4, gap: .16, bucket: GLOW, w: .13 }); }

// Entry lanes: turnstiles in the middle bay, wide leaves in the side bays.
for (const x of [-1.95, -.65, .65, 1.95]) { addBox(b, x - .13, x + .13, F, F + 1.02, -1.1, .5, steel); addBox(b, x - .15, x + .15, F + 1.02, F + 1.08, -1.14, .54, 0x51585a); addBox(b, x - .05, x + .05, F + .82, F + .92, .5, .515, 0x86a06f, GLOW); }
for (const x of [-1.95, -.65, .65]) for (let a = 0; a < 2; a++) { const w = Math.PI * 2 * a / 3 + .5; addStrut(b, [x + .13, F + .86, -.3], [x + .5, F + .86 + Math.sin(w) * .34, -.3 + Math.cos(w) * .34], .024, 0xb1b5b4); }
for (const s of BOTH) { for (let j = 0; j < 2; j++) { const x0 = s * (3.15 + j * 1.6), g = wallFrame('front', -.3), u0 = Math.min(x0, x0 + s * 1.55), u1 = Math.max(x0, x0 + s * 1.55); for (const y of [.12, 1.45]) bar(b, g, u0, u1, F + y, F + y + .07, 0, .06, frame); for (let i = 0; i <= 5; i++) { const u = u0 + (u1 - u0 - .05) * i / 5; bar(b, g, u, u + .05, F + .1, F + 1.75 + (i % 2 ? 0 : .12), .01, .05, frame); } } }
for (const [t, c] of [['출구', -4.72], ['입구', 4.72]]) { bar(b, f, c - .9, c + .9, CT - 1.62, CT - 1.02, -.06, .08, 0x3e5a4c); signText(b, f, t, c, CT - 1.52, .4, { d: .1, bucket: GLOW, gap: .5 }); }

// Side houses with tiled gable roofs: ticket office (right), guide office (left).
for (const s of BOTH) {
  const c = s * 12.65, H = 3.9, D = 2.3, T = F + 3.05, g = wallFrame('front', D, c), r = wallFrame('back', D, c), sides = [wallFrame('left', H, c), wallFrame('right', H, c)];
  for (const [w, U] of [[g, H], [r, H], [sides[0], D], [sides[1], D]]) {
    panel(b, w, -U, U, F, T, 0, cream);
    const n = Math.round(2 * U / .95); for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) panel(b, w, -U + i * 2 * U / n + .012, -U + (i + 1) * 2 * U / n - .012, F + .06 + j * .36, F + .39 + j * .36, .03, jitter(b, 0x8d6554, .12));
    bar(b, w, -U, U, F + .79, F + .86, 0, .07, stone); bar(b, w, -U, U, T - .32, T, 0, .12, red); bar(b, w, -U, U, T, T + .22, 0, .2, HUE.green);
    const m = U > 3 ? 4 : 2; for (let i = 0; i <= m; i++) { const u = -U + 2 * U * i / m; bar(b, w, Math.max(-U, u - .11), Math.min(U, u + .11), F, T, 0, .1, red); }
  }
  tiledRoof(b, { cx: c, X: H + .95, Z: D + 1.3, gx: H + .95, eave: T + .28, ridge: F + 5.15, lift: .22, pitch: .72, seg: 2, ends: false, rafters: { step: 2.4, inset: 1.2, flying: false, r: .06 }, ridgeH: .4, ridgeW: .28 });
  for (const e of BOTH) { const x = c + e * H; addQuad(b, ...[[x, T, D], [x, T, -D], [x, F + 4.95, 0], [x, F + 4.95, 0]].slice(0, 3), [x, F + 4.95, 0], cream); addQuad(b, [x, T, -D], [x, T, D], [x, F + 4.95, 0], [x, F + 4.95, 0], cream); }
  const window = (w, u0, u1, y0, y1, lit) => { panel(b, w, u0, u1, y0, y1, .035, lit ? 0x8f9d96 : glass, lit ? GLOW : 0); for (const u of [u0, (u0 + u1) / 2 - .03, u1 - .06]) bar(b, w, u, u + .06, y0, y1, .03, .1, frame); for (const y of [y0, y1 - .06]) bar(b, w, u0, u1, y, y + .06, .03, .1, frame); };
  if (s > 0) {
    for (const u of [-2.92, -.97, .97]) { window(g, u - .72, u + .72, F + 1, F + 2.55, true); bar(b, g, u - .85, u + .85, F + .92, F + 1, .03, .5, 0xaaa496); addPolyFrustum(b, { cx: c + u, cz: D + .11, y0: F + 1.08, y1: F + 1.3, r0: .16, r1: .16, sides: 8, hex: frame }); }
    bar(b, g, 2.15, 3.7, F + 1.05, F + 2.5, .02, .1, 0x3e5a4c); for (const [i, t] of ['어른', '청소년', '어린이'].entries()) signText(b, g, t, 2.92, F + 2.05 - i * .4, .24, { d: .115, gap: .18 });
    bar(b, g, -1.5, 1.5, T - .34, T + .34, .2, .42, 0x3a4a4e); signText(b, g, '매표소', 0, T - .24, .46, { d: .44, bucket: GLOW, gap: .5 });
    for (const u of [-1.95, 0]) { handrail(b, [[c + u, F, D + .55], [c + u, F, D + 2.1]], { h: .95, rails: 2, step: 1.5, hex: steel }); }
  } else {
    window(g, -3.55, -.35, F + 1, F + 2.55, true); window(g, .35, 1.7, F + 1, F + 2.55, false);
    bar(b, g, 2.25, 3.5, F + .02, F + 2.45, .02, .13, 0x4c3a2c); panel(b, g, 2.4, 3.35, F + 1.05, F + 2.3, .135, 0x7e8f8c, GLOW); bar(b, g, 2.4, 2.45, F + .95, F + 1.2, .13, .2, steel);
    bar(b, g, -1.5, 1.5, T - .34, T + .34, .2, .42, 0x3a4a4e); signText(b, g, '안내소', 0, T - .24, .46, { d: .44, bucket: GLOW, gap: .5 });
    bar(b, g, -3.6, -.3, F + .92, F + 1, .03, .42, 0xaaa496);
  }
  window(r, -2.8, -1.2, F + 1.1, F + 2.4, false); window(r, 1.2, 2.8, F + 1.1, F + 2.4, s > 0); window(sides[s > 0 ? 1 : 0], -.9, .9, F + 1.1, F + 2.4, false);
  // Link wall with a tiled coping between gate and house, and out to the fence.
  for (const [x0, x1] of [[s * 7.1, s * 8.6], [s * 16.7, s * 20.6]]) { const a = Math.min(x0, x1), e = Math.max(x0, x1), base = Math.abs(x0) > 10 ? 0 : F; stoneBase(b, a, e, base, F + 1.1, -.24, .24, { course: .55, block: 1.1, hex: stone, cap: .02, lip: 0 }); addBox(b, a, e, F + 1.1, F + 1.85, -.2, .2, cream);
    for (const z of BOTH) { const q = [[a, F + 2.2, 0], [e, F + 2.2, 0], [e, F + 1.88, z * .5], [a, F + 1.88, z * .5]]; addQuad(b, ...(z > 0 ? q.reverse() : q), HUE.tile); for (let x = a + .18; x < e; x += .7) addStrut(b, [x, F + 2.22, 0], [x, F + 1.92, z * .5], .055, HUE.roll); } addBox(b, a, e, F + 2.16, F + 2.36, -.12, .12, HUE.ridge); }
}
// Guide map on posts, planters, lamps and litter bins on the terrace.
{ const g = wallFrame('front', 4.35, -14.2); for (const u of [-1.25, 1.2]) bar(b, g, u, u + .1, F, F + 2.35, -.06, .04, 0x5b4a3c); bar(b, g, -1.35, 1.4, F + .85, F + 2.2, 0, .07, 0x5b4a3c); panel(b, g, -1.24, 1.29, F + .95, F + 1.82, .075, 0x71835d);
  for (const [u0, u1, y0, y1, h] of [[-1.1, -.35, 1, 1.35, 0x5d7f87], [-.2, .5, 1.3, 1.75, 0xa08c5e], [.62, 1.2, 1.02, 1.4, 0x8d6a4d], [-1, -.5, 1.48, 1.74, 0x4f6647]]) panel(b, g, u0, u1, F + y0, F + y1, .083, h); for (const [u0, u1, y0, y1] of [[-1.24, 1.29, 1.39, 1.44], [.53, .59, .95, 1.82], [-.3, -.24, .95, 1.4]]) panel(b, g, u0, u1, F + y0, F + y1, .09, 0xcfc7b3); signText(b, g, '안내도', .02, F + 1.88, .26, { d: .08, gap: .5 }); }
let seed = 5;
for (const x of [10.6, 14.4, -10.9]) { addBox(b, x - .95, x + .95, F, F + .42, 4.05, 4.75, 0x8d8a80); for (let i = 0; i < 2; i++) addBlob(b, { x: x - .38 + i * .76, y: F + .58, z: 4.4, rx: .37, ry: .3, rz: .32, midHex: i % 2 ? 0x46513a : 0x595640, jit: .3, seed: seed += 3 }); }
for (const x of [-8.2, 8.2]) { addPolyFrustum(b, { cx: x, cz: 4.5, y0: F, y1: F + 2.9, r0: .08, r1: .055, sides: 8, hex: frame }); addPolyFrustum(b, { cx: x, cz: 4.5, y0: F + 2.9, y1: F + 3.3, r0: .15, r1: .19, sides: 8, hex: 0xffe9c6, bucket: GLOW, capTop: false }); addPolyFrustum(b, { cx: x, cz: 4.5, y0: F + 3.3, y1: F + 3.5, r0: .28, r1: .04, sides: 8, hex: frame, capBot: true }); }
await finishModel(b, id, { fine: 1 });
