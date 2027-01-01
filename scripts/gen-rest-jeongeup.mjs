// Jeongeup Nokdu Janggun service area on the Honam Expressway, Suncheon bound
// side, on the building of about 2,650 m2 mapped at 35.60149 N, 126.86203 E next
// to the map point of the southbound service area. An aerial picture (looked at
// for proportions only) shows a modern, strictly square layout: two flat roofed
// halls in stepped strips of tan gravel, a glazed white frame colonnade along the
// whole front, a grid of open white frames with louvres and rooflights at the
// left end, and two long green glass canopies that reach out to the crossing in
// the car park. Storey heights, facades, shops and signs are estimates. The
// pivot ground is y = 5.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1894, [.62, .52, .36]), id = 'rest-jeongeup';
const F = 5.15, FW = 6.45, plaster = 0xb9ad96, wood = 0x70543f, frame = 0x40484a, glass = 0x4a626b, stone = 0x928c80, grey = 0x83857f, white = 0xcac8bf, gravel = 0x9c8b72, roofG = 0x5b706c, green = 0x3b7a58, teal = 0x33646a;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
const front = z => (u, y, d = 0) => [u, y, z + d], rear = z => (u, y, d = 0) => [-u, y, z - d];
const skin = (f, a, c, y0, y1, w = 2.1) => { const n = Math.max(1, Math.round((c - a) / w)), e = (c - a) / n; panel(b, f, a, c, y0, y1, .01, shade(plaster, .7)); for (let i = 0; i < n; i++) panel(b, f, a + i * e + .02, a + (i + 1) * e - .02, y0 + .02, y1 - .02, .02, jitter(b, plaster, .04)); };
function shop(f, a, c, y, name, hex, door) {
  const m = (a + c) / 2;
  curtainWall(b, f, a + .3, c - .3, y + .04, y + 2.7, { cols: 3, rows: 1, glass, frame, lit: .65, d: .03, bar: .07, depth: .12 }); bar(b, f, a + .28, c - .28, y, y + .3, .03, .13, shade(hex, .7));
  bar(b, f, a + .25, c - .25, y + 2.8, y + 3.6, .03, .2, hex); signText(b, f, name, m, y + 2.95, .48, { d: .22, bucket: GLOW, gap: .35, hex: 0xefe6d0, w: .11 });
  if (door) { bar(b, f, m - .95, m + .95, y, y + 2.42, .06, .18, frame); for (const s of BOTH) { panel(b, f, m + (s < 0 ? -.86 : .03), m + (s < 0 ? -.03 : .86), y + .06, y + 2.33, .19, 0x87999d, GLOW); bar(b, f, m + s * .14 - .02, m + s * .14 + .02, y + .9, y + 1.5, .19, .25, white); } }
}
// Flat roofed strip: solid walls, gravel deck, white kerb.
function strip(x0, x1, z0, z1, T, deck = gravel, kerb = .4) {
  addBox(b, x0, x1, 0, T, z0, z1, plaster); addQuad(b, [x0, T + .02, z1], [x1, T + .02, z1], [x1, T + .02, z0], [x0, T + .02, z0], jitter(b, deck, .03));
  for (const [a, c, p, q] of [[x0, x1, z0, z0 + .3], [x0, x1, z1 - .3, z1], [x0, x0 + .3, z0 + .3, z1 - .3], [x1 - .3, x1, z0 + .3, z1 - .3]]) addBox(b, a - .001, c + .001, T - .3, T + kerb, p, q, white, 0, {});
}
strip(-21, 12.6, -13.4, -6, F + 5.2); strip(-21, 12.6, -6, -2, F + 4.5, 0xa08a6b, .2); strip(-21, 12.6, -2, 6.5, F + 5.2); strip(2.6, 12, -11.6, -6, F + 7.6, 0xa7998a);
strip(14.2, 47.4, -11, -4.4, F + 4.2, 0x99907f); strip(14.2, 47.4, -4.4, 6.5, F + 5.2); strip(40.4, 51.4, 1.8, 9, F + 7.4); addBox(b, 12.6, 14.2, 0, F + 3.6, -9, 5.6, 0x6d6a62);
for (const [x, z, y] of [[-15, -10, 5.2], [-10, -10, 5.2], [-15, 1.5, 5.2], [26, -8, 4.2], [31, -8, 4.2], [38, 2, 5.2]]) { addBox(b, x - 1, x + 1, F + y, F + y + 1.2, z - .8, z + .8, 0x8d9290); addPolyFrustum(b, { cx: x, cz: z, y0: F + y + 1.2, y1: F + y + 1.35, r0: .6, r1: .6, sides: 8, hex: 0x4d5557 }); }
// Rooflight strips.
const lights = (x0, x1, z0, z1, y, n, hex) => { const w = (x1 - x0) / n; slab(x0, x1, y - .35, y, z0, z1, white); for (let i = 0; i < n; i++) addQuad(b, [x0 + i * w + .14, y + .02, z1 - .16], [x0 + (i + 1) * w - .14, y + .02, z1 - .16], [x0 + (i + 1) * w - .14, y + .02, z0 + .16], [x0 + i * w + .14, y + .02, z0 + .16], jitter(b, hex, .1)); };
lights(14.5, 34.5, -4, -.6, F + 5.7, 5, roofG); lights(-6.4, 12.2, 4, 6.2, F + 5.75, 4, green);

// Glazed colonnade along the front: posts, two long beams, cross beams, glass.
const P = 4.18, CY = F + 4.6, X0 = -28.6, NB = 19, X1 = X0 + NB * P;
for (let i = 0; i <= NB; i++) { const x = X0 + i * P; addBox(b, x - .17, x + .17, x < -21 ? 0 : F - .6, CY - .3, 10.3, 10.64, white, 0, {}); slab(x - .13, x + .13, CY - .35, CY + .12, 6.5, 10.4, white);
  if (i < NB) { const h = x > -7 && x < 11 ? green : roofG; addQuad(b, [x + .13, CY, 10.3], [x + P - .13, CY, 10.3], [x + P - .13, CY, 6.6], [x + .13, CY, 6.6], jitter(b, h, .1)); addQuad(b, [x + .13, CY - .06, 6.6], [x + P - .13, CY - .06, 6.6], [x + P - .13, CY - .06, 10.3], [x + .13, CY - .06, 10.3], jitter(b, 0x7f9691, .1)); if (i % 2 && x > -21) slab(x + 1.4, x + 2.8, CY - .5, CY - .42, 8.2, 8.4, 0xf0dcb4, GLOW); } }
slab(X0 - .2, 51.4, CY - .4, CY + .25, 10.25, 10.75, white); slab(X0, 47.4, CY - .1, CY + .15, 6.4, 6.7, white);

// Hall front behind the colonnade.
{ const f = front(6.5), names = [['우동', 0x3d5a66], ['한식', 0x7b4a38], ['간식', 0x8a6a34], ['쌍화차', 0x5f4636], ['편의점', 0x3e5c74], ['특산품', 0x4d6b52], ['호두과자', 0x6b4f3a], ['커피', 0x4a4640]];
  for (let i = 0; i < 16; i++) { const a = -21 + i * P + (i > 7 ? 1.75 : 0), c = Math.min(a + P, 47.4); if (a > 45) break; bar(b, f, a - .15, a + .15, F, F + 3.9, 0, .2, white); if (i === 0 || i === 4 || i === 12) { curtainWall(b, f, a + .2, c - .2, F + .04, F + 3.6, { cols: 4, rows: 1, glass, frame, lit: .75, d: .03, bar: .07, depth: .12 }); bar(b, f, a + .6, c - .6, F, F + 2.75, .05, .32, frame); for (const s of BOTH) { const m = (a + c) / 2; panel(b, f, m + (s < 0 ? -1.35 : .04), m + (s < 0 ? -.04 : 1.35), F + .06, F + 2.6, .33, 0x90a3a5, GLOW); } } else shop(f, a, c, F, ...names[(i * 3) % 8], i % 2 === 1); }
  skin(f, -21, 12.6, F + 4.55, F + 5, 4.2); skin(f, 14.2, 40.4, F + 4.55, F + 5, 4.2);
  const g = front(9); panel(b, g, 40.4, 51.4, 0, F + .1, .02, stone); curtainWall(b, g, 41, 50.8, F + .1, F + 3.6, { cols: 6, rows: 1, glass, frame, lit: .5, d: .03, bar: .07, depth: .12 }); skin(g, 40.4, 51.4, F + 4.75, F + 7.1); signText(b, g, '정읍 관광 홍보관', 45.9, F + 5.4, .85, { d: .06, bucket: GLOW, gap: .22, hex: 0x4a4238, w: .12 }); }
// Back and ends: stone foot, high windows, service doors.
for (const [x0, x1, z, T] of [[-21, 12.6, -13.4, 4.9], [14.2, 47.4, -11, 3.9]]) { const f = rear(z), n = 8, w = (x1 - x0) / n; panel(b, f, -x1, -x0, 0, F + .1, .03, stone); skin(f, -x1, -x0, F + .1, F + T, w); for (let i = 0; i < n; i++) { const u = -x1 + (i + .5) * w; if (i % 3 === 1) { bar(b, f, u - 1, u + 1, F, F + 2.3, .02, .08, 0x616a66); bar(b, f, u - 1.2, u + 1.2, F + 2.45, F + 2.56, 0, .9, grey); slab(-u - 1.2, -u + 1.2, 0, F, z - 1.3, z, stone); } else curtainWall(b, f, u - 1.5, u + 1.5, F + 2.2, F + 3.4, { cols: 2, rows: 1, glass, frame, lit: .4, d: .04, bar: .06, depth: .1 }); } }
{ const g = wallFrame('right', 51.4, 0, 5.4), h = wallFrame('right', 47.4, 0, 0), l = wallFrame('left', 21, 0, 0); panel(b, g, -3.6, 3.6, 0, F + .1, .02, stone); curtainWall(b, g, -2.8, 2.8, F + .9, F + 3.4, { cols: 4, rows: 1, glass, frame, lit: .4, d: .03, bar: .06, depth: .1 }); panel(b, h, -1.8, 11, 0, F + .1, .02, stone); curtainWall(b, h, 0, 9.5, F + 2.2, F + 3.4, { cols: 6, rows: 1, glass, frame, lit: .4, d: .03, bar: .06, depth: .1 }); curtainWall(b, l, -12, -7.5, F + 2.4, F + 3.6, { cols: 4, rows: 1, glass, frame, lit: .4, d: .03, bar: .06, depth: .1 }); }
// Blue lean-to behind the left hall.
addBox(b, -25, -21, 0, F + 3.2, -22.6, -6.2, 0x9b978c); addQuad(b, [-25.3, F + 3.25, -6], [-20.6, F + 3.7, -6], [-20.6, F + 3.7, -22.9], [-25.3, F + 3.25, -22.9], 0x4b7ea6); addQuad(b, [-20.6, F + 3.2, -13.4], [-20.6, F + 3.2, -22.9], [-20.6, F + 3.7, -22.9], [-20.6, F + 3.7, -13.4], white); addQuad(b, [-20.6, F + 3.1, -22.9], [-25.3, F + 3.1, -22.9], [-25.3, F + 3.25, -22.9], [-20.6, F + 3.7, -22.9], white);

// Left end: two toilet courts under open white frames, a frame walk between them.
const WY = FW + 4;
for (const [z0, z1, t, hex] of [[-9.4, .2, '남자 화장실', 0x3f5f78], [9.8, 19.4, '여자 화장실', 0x7a4b46]]) {
  const x0 = -45.6, x1 = -29, y = FW + 3.3, inn = z0 < 0; addBox(b, x0 + .5, x1 - .5, 0, y, z0 + .5, z1 - .5, plaster); addQuad(b, [x0 + .5, y + .02, z1 - .5], [x1 - .5, y + .02, z1 - .5], [x1 - .5, y + .02, z0 + .5], [x0 + .5, y + .02, z0 + .5], 0xaca798);
  lights(-36.6, -30.4, z0 + 2, z1 - 2.2, y + .5, 4, roofG); for (let k = 0; k < 5; k++) addBox(b, -44, -38.6, y + .1, y + .4, z0 + 1.9 + k * 1.25, z0 + 2.35 + k * 1.25, white, 0, {});
  for (const z of [z0, z1]) slab(x0, x1, WY - .4, WY, z - .18, z + .18, white); for (const x of [x0, -37.4, x1]) { slab(x - .18, x + .18, WY - .4, WY, z0, z1, white); for (const z of [z0, z1]) addBox(b, x - .16, x + .16, 0, WY - .4, z - .16, z + .16, white); }
  const f = inn ? front(z1 - .5) : rear(z0 + .5), s = inn ? 1 : -1, m = -37.2 * s; panel(b, f, m - 1.4, m + 1.4, FW, FW + 2.6, .03, 0x2f3637); panel(b, f, m - 1.15, m + 1.15, FW + .04, FW + 2.45, .05, 0x93a3a0, GLOW); bar(b, f, m - 2.1, m + 2.1, FW + 2.65, FW + 3.25, .02, .16, hex); signText(b, f, t, m, FW + 2.76, .38, { d: .18, bucket: GLOW, gap: .22, hex: 0xefe6d0 }); for (const k of BOTH) curtainWall(b, f, m + k * 5 - 1.7, m + k * 5 + 1.7, FW + 1.7, FW + 2.8, { cols: 3, rows: 1, glass, frame, lit: .4, d: .03, bar: .06, depth: .08 });
  const o = inn ? rear(z0 + .5) : front(z1 - .5), q = inn ? 37.2 : -37.2; panel(b, o, q - 7.8, q + 7.8, 0, FW + .3, .02, stone); for (let k = 0; k < 12; k++) bar(b, o, q - 7.4 + k * 1.34 - .09, q - 7.4 + k * 1.34 + .09, FW + .4, FW + 3.1, .02, .16, wood);
  const w = wallFrame('left', 45.1, 0, (z0 + z1) / 2); panel(b, w, -4.3, 4.3, 0, FW + .3, .02, stone); curtainWall(b, w, -3, 3, FW + 1.7, FW + 2.8, { cols: 4, rows: 1, glass, frame, lit: .4, d: .03, bar: .06, depth: .08 });
}
for (const z of [2.4, 6, 9.4]) slab(-46.4, X0, WY - .45, WY - .1, z - .15, z + .15, white); for (let i = 0; i <= 4; i++) { const x = -46.2 + i * 4.4; slab(x - .13, x + .13, WY - .45, WY - .1, 2.4, 9.4, white); if (i < 4) for (const [p, q] of [[2.55, 5.85], [6.15, 9.25]]) addQuad(b, [x + .13, WY - .2, q], [x + 4.27, WY - .2, q], [x + 4.27, WY - .2, p], [x + .13, WY - .2, p], jitter(b, roofG, .1)); for (const z of [2.4, 9.4]) addBox(b, x - .14, x + .14, 0, WY - .4, z - .14, z + .14, white, 0, {}); }
slab(-55, -46.4, WY - .4, WY - .1, 5.85, 6.15, white); for (const [a, c, p, q] of [[-55, -51.6, 2, 2.3], [-55, -51.6, 5.8, 6.1], [-55, -54.7, 2, 6.1], [-51.9, -51.6, 2, 6.1]]) slab(a, c, WY - .4, WY - .1, p, q, white); for (const x of [-54.8, -51.8]) for (const z of [2.2, 5.95]) addBox(b, x - .14, x + .14, 0, WY - .4, z - .14, z + .14, white);
addBox(b, -46.6, X0, 0, FW - .02, .1, 9.9, stone); paving(b, -46.5, X0, .2, 9.8, FW + .005, { size: 2.6, hex: 0x99948a, bed: false }); for (let k = 0; k < 6; k++) addBox(b, X0 + k * .36, X0 + (k + 1) * .36 + .02, 0, FW - (k + 1) * .19, .2, 9.8, shade(stone, k % 2 ? 1.1 : 1));
// Glazed lobby grid between the frames and the hall.
lights(X0 + .2, -21, -.8, 6.3, CY + .15, 2, roofG); for (const x of [X0 + .2, -24.8]) addBox(b, x - .14, x + .14, 0, CY - .2, -.8, -.5, white, 0, {});
addBox(b, X0 + 2.1, -21, 0, F, -.9, 10.8, stone); 

// Two long green glass canopies out to the crossing, name on the front beam.
{ const z0 = 10.7, z1 = 26.6, y = CY + .1, gx = -11.1;
  for (const [a, c, hex] of [[X0 + .5, -21.6, green], [-20.1, -13.6, teal]]) { const n = 6, w = (z1 - .8 - z0 - .3) / n; for (let k = 0; k < n; k++) { const p = z0 + .3 + k * w, q = p + w; addQuad(b, [a, y + .1, q], [c, y + .1, q], [c, y + .1, p], [a, y + .1, p], jitter(b, hex, .07)); addQuad(b, [a, y + .04, p], [c, y + .04, p], [c, y + .04, q], [a, y + .04, q], shade(hex, 1.5)); slab(a, c, y - .1, y + .06, q - .06, q + .06, white); } }
  for (const [a, c] of [[X0 - .1, X0 + .5], [-21.6, -20.1], [-13.6, gx]]) { slab(a, c, y - .3, y + .3, z0, z1, white); const m = (a + c) / 2; for (const z of [14.6, 20.4, 26]) addBox(b, m - .22, m + .22, 0, y - .3, z - .22, z + .22, white, 0, {}); for (const z of [12.6, 17.5, 23.2]) slab(m - .12, m + .12, y - .35, y - .3, z - .9, z + .9, 0xf0dcb4, GLOW); }
  slab(X0 - .1, gx, y - .35, y + .45, z1 - .8, z1, white); const f = front(z1 - .1), m = (X0 + gx) / 2; bar(b, f, m - 8, m + 8, y + .45, y + 2.35, -.25, .05, 0x3f4f48); panel(b, rear(z1 - .35), -m - 8, -m + 8, y + .45, y + 2.35, 0, 0x5b6661); signText(b, f, '정읍녹두장군휴게소', m, y + .76, 1.28, { d: .08, bucket: GLOW, gap: .26, w: .125, hex: 0xe9e2cf }); }
// Teal awning beside them, terrace, steps, seats, planting.
slab(-10, .8, F + 3.3, F + 3.42, 11, 17.4, teal); for (const x of [-9.8, .6]) for (const z of [14, 17.2]) addBox(b, x - .07, x + .07, F - .4, F + 3.3, z - .07, z + .07, frame);
const Z1 = 17.6, T0 = -11, T1 = 51.4; addBox(b, T0, T1, 0, F - .02, 6.4, Z1, stone); paving(b, -21, T1, 6.6, 10.6, F, { size: 2.1, hex: 0x99948a, bed: false }); paving(b, T0, T1, 10.6, Z1 - .35, F, { size: 2.4, hex: 0xa39784, bed: false }); addBox(b, T0, T1, F - .2, F + .012, Z1 - .35, Z1 + .04, 0xaba69b); addBox(b, T0, T1, F, F + .015, Z1 - .95, Z1 - .65, 0x93793c, 0, {});
for (let k = 0; k < 8; k++) addBox(b, T0, T1, 0, F - (k + 1) * .17, Z1 + k * .34, Z1 + (k + 1) * .34 + .02, shade(stone, k % 2 ? 1.1 : 1));
for (const x of [4, 18, 33, 49]) handrail(b, [[x, F, Z1 - .1], [x, F - 1.5, Z1 + 3]], { h: .95, rails: 2, step: 2 });
for (const x of [6, 15, 27]) { slab(x - .9, x + .9, F + .7, F + .76, 13.6, 14.4, wood); addBox(b, x - .1, x + .1, F, F + .7, 13.8, 14.2, frame); for (const s of BOTH) { slab(x - .9, x + .9, F + .42, F + .47, 14 + s * .75 - .15, 14 + s * .75 + .15, wood); addBox(b, x - .5, x + .5, F, F + .42, 14 + s * .75 - .04, 14 + s * .75 + .04, frame); } }
{ const x = 43, z = 14; addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: F + 2.3, r0: .05, r1: .05, sides: 6, hex: white, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: F + 2.2, y1: F + 2.9, r0: 2.2, r1: .1, sides: 8, hex: 0x4a6385, capBot: true }); addPolyFrustum(b, { cx: x, cz: z, y0: F + .7, y1: F + .76, r0: .6, r1: .6, sides: 10, hex: wood, capBot: true }); }
let seed = 5; for (const x of [10, 21.5, 31.5, 47]) { addBox(b, x - 1.5, x + 1.5, F, F + .45, 15.4, 16.4, stone); for (let i = 0; i < 3; i++) addBlob(b, { x: x - .95 + i * .95, y: F + .66, z: 15.9, rx: .62, ry: .45, rz: .45, midHex: i % 2 ? 0x46523a : 0x3c4833, jit: .3, sub: 0, seed: seed += 7 }); }
await finishModel(b, id, { fine: 1, quantum: .002 });
