// Gunsan service area on the Seohaean Expressway, Seoul bound side. The model
// stands on the 78 by 32 m building mapped at 36.01889 N, 126.79770 E, next to
// the map point of the service area's pharmacy, and faces the parking lot. An
// aerial picture (looked at for proportions only) shows one long white flat
// roof with two short wings forward, a square court near the left end holding a
// round green roof with a white rim, a green roofed plant house behind it, a
// small cooling plant and four dark louvre slots at the right end. Storey
// heights, facade, shop order and signs are estimates. The pivot ground is
// y = 3; the ground climbs 4 m towards the left front.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(15, [.62, .52, .36]), id = 'rest-gunsan';
const F = 6, FL = 7.7, ZB = -13.4, ZF = 11.6, XL = -22.4, XR = 30.5, XA = -36.6, XZ = 38.6, RT = F + 6, TOP = RT + .7;
const white = 0xcbcac3, shell = 0xbfbeb6, brick = 0x7b6a5c, frame = 0x4b545a, glass = 0x4a6470, grey = 0x85888a, stone = 0x98938a, green = 0x3f8050, greenD = 0x33504a, wood = 0x8a6a4c;
const f = wallFrame('front', ZF), r = wallFrame('back', -ZB);
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
// Metal panels in two courses with open joints.
function skin(g, a, c, y0, y1, w = 2.6) { const n = Math.max(1, Math.round((c - a) / w)), e = (c - a) / n; panel(b, g, a, c, y0, y1, 0, shade(shell, .72)); for (let i = 0; i < n; i++) panel(b, g, a + i * e + .02, a + (i + 1) * e - .02, y0 + .02, y1 - .02, .015, jitter(b, white, .025)); }

// Body: hall between two wings that step forward, all under one flat roof.
addBox(b, XA, XZ, 0, RT, ZB, ZF - .1, shell); addBox(b, XA, XL, 0, RT, ZF - .2, 16.3, shell); addBox(b, XR, XZ, 0, RT, ZF - .2, 17.5, shell);
for (const [x0, x1, z0, z1] of [[XA + 2.2, XL, ZB, 16.4], [XL, -17, ZB, ZF], [-17, -5, ZB, .6], [-5, 13, ZB, ZF], [13, XR, ZB, ZF], [XR, XZ, ZB, 17.6]]) addQuad(b, [x0, RT + .3, z1], [x1, RT + .3, z1], [x1, RT + .3, z0], [x0, RT + .3, z0], jitter(b, 0xc3c1b9, .02));
addQuad(b, [XA, RT + .02, 16.4], [XA + 2.2, RT + .02, 16.4], [XA + 2.2, RT + .02, ZB], [XA, RT + .02, ZB], 0xb4b2aa);
for (const x of [-28, 4, 22]) slab(x - .04, x + .04, RT + .3, RT + .34, ZB + .3, ZF - .3, 0xa7a59d);
const rim = (pts) => { for (let i = 0; i < pts.length; i++) { const [a, z] = pts[i], [c, q] = pts[(i + 1) % pts.length]; addBox(b, Math.min(a, c) - .14, Math.max(a, c) + .14, RT - .25, TOP, Math.min(z, q) - .14, Math.max(z, q) + .14, white, 0, { bottom: true }); } };
rim([[XA, ZB], [XZ, ZB], [XZ, 17.6], [XR, 17.6], [XR, ZF], [XL, ZF], [XL, 16.4], [XA, 16.4]]);

// Court with the round green roof, plant house behind it.
{
  const cx = -11, cz = 5.3, H = RT + 1.9, x0 = -16.6, x1 = -5.4, z0 = -.4, R = 4.35;
  addQuad(b, [x0, RT - .2, ZF], [x1, RT - .2, ZF], [x1, RT - .2, z0], [x0, RT - .2, z0], greenD);
  for (const [a, c, p, q] of [[x0 - .25, x0 + .2, z0, ZF], [x1 - .2, x1 + .25, z0, ZF], [x0 - .25, x1 + .25, ZF - .45, ZF + .3]]) slab(a, c, RT - .3, H, p, q, white);
  addPolyFrustum(b, { cx, cz, y0: RT - .2, y1: RT + 1.15, r0: R, r1: R, sides: 28, hex: white }); addPolyFrustum(b, { cx, cz, y0: RT + 1.15, y1: RT + 1.18, r0: R - .28, r1: R - .28, sides: 28, hex: green });
  addPolyFrustum(b, { cx, cz, y0: RT - .19, y1: RT - .1, r0: R + .5, r1: R + .5, sides: 28, hex: 0x5b6b62 });
  const p0 = -20.3, p1 = -4.6, q0 = -5.4, q1 = -.4, T = RT + 2.7; addBox(b, p0, p1, RT, T, q0, q1, white); for (const [a, c, p, q] of [[p0, p1, q0, q0 + .3], [p0, p1, q1 - .3, q1], [p0, p0 + .3, q0, q1], [p1 - .3, p1, q0, q1]]) addBox(b, a, c, T, T + .3, p, q, white); addQuad(b, [p0 + .3, T + .04, q1 - .3], [p1 - .3, T + .04, q1 - .3], [p1 - .3, T + .04, q0 + .3], [p0 + .3, T + .04, q0 + .3], green);
  const g = wallFrame('back', -q0, 0, 0); for (const u of [7, 11, 15]) { panel(b, g, u - 1.2, u + 1.2, RT + .7, RT + 2.1, .02, 0x59605f); for (let k = 1; k < 5; k++) panel(b, g, u - 1.2, u + 1.2, RT + .7 + k * .28 - .03, RT + .73 + k * .28, .03, pale()); }
}
function pale() { return 0xb0b3b0; }
// Cooling plant in a white frame; louvre slots at the right end.
for (const [x, z, w, d, h, c] of [[13.2, -3.6, .7, 1.1, 1.5, frame], [15.4, -2.6, 1.2, 1.4, 1.7, 0x5d7f72], [17.4, -4.6, 1, .8, 1.2, 0x6f8a80]]) { addBox(b, x - w, x + w, RT + .3, RT + .3 + h, z - d, z + d, c); addPolyFrustum(b, { cx: x, cz: z, y0: RT + .3 + h, y1: RT + .5 + h, r0: w * .7, r1: w * .7, sides: 10, hex: 0x474f50 }); }
for (const z of [-5.6, -.6]) addBox(b, 12, 19, RT + 1.1, RT + 1.25, z - .06, z + .06, white, 0, { bottom: true }); for (const x of [12, 19]) { addBox(b, x - .06, x + .06, RT + 1.1, RT + 1.25, -5.6, -.6, white, 0, { bottom: true }); for (const z of [-5.6, -.6]) addBox(b, x - .06, x + .06, RT + .3, RT + 1.1, z - .06, z + .06, white); }
for (const z of [-8.4, -2.6, 3.2, 6.6]) { addBox(b, 32.4, 38.2, RT + .3, RT + .62, z - .5, z + .5, white); addQuad(b, [32.6, RT + .64, z + .32], [38, RT + .64, z + .32], [38, RT + .64, z - .32], [32.6, RT + .64, z - .32], 0x2f3638); for (let k = 0; k < 6; k++) slab(33.2 + k * .85, 33.3 + k * .85, RT + .62, RT + .68, z - .32, z + .32, grey); }

// Back wall: stone foot, panel band, high windows, service doors.
panel(b, r, -XZ, -XA, 0, F + .1, .02, stone); skin(r, -XZ, -XA, F + 4.3, RT - .2, 5.4);
for (let i = 0; i < 13; i++) { const u = -XZ + 2.9 + i * 5.79; if (i % 4 === 1) { bar(b, r, u - 1.1, u + 1.1, F, F + 2.4, 0, .06, 0x66706f); bar(b, r, u - 1.3, u + 1.3, F + 2.6, F + 2.72, 0, 1, grey); slab(-u - 1.3, -u + 1.3, 1, F, ZB - 1.4, ZB, stone); } else curtainWall(b, r, u - 1.9, u + 1.9, F + 2.5, F + 4, { cols: 3, rows: 1, glass, frame, lit: .4, d: .03, bar: .06, depth: .1 }); }
for (const s of BOTH) { const z1 = s < 0 ? 16.4 : 17.6, g = wallFrame(s < 0 ? 'left' : 'right', s < 0 ? -XA : XZ, 0, (ZB + z1) / 2), h = (z1 - ZB) / 2, y = s < 0 ? FL : F; panel(b, g, -h, h, 0, y + .1, .03, stone); skin(g, -h, h, y + 3.9, RT - .2, 4.4); for (const u of [-9, -3, 3, 9]) curtainWall(b, g, u - 1.7, u + 1.7, y + 1, y + 3.3, { cols: 3, rows: 1, glass, frame, lit: .4, d: .03, bar: .06, depth: .1 }); }

// Hall front: continuous glass under a white band, trade signs above each shop.
const bays = 9, w = (XR - XL) / bays, trade = ['식당', '', '', '간식', '우동', '호두과자', '커피', '편의점', '약국'], tone = [0x7b4a38, 0, 0, 0x8a6a34, 0x3d5a66, 0x6b4f3a, 0x4a4640, 0x3e5c74, 0x3f6b4e];
panel(b, f, XL, XR, F, F + 4.4, -.02, grey);
for (const [a, c] of [[XL, -16.8], [-5.2, XR]]) skin(f, a, c, F + 4.4, RT - .2, 2.94);
for (let i = 0; i < bays; i++) {
  const a = XL + i * w, c = a + w, m = (a + c) / 2; if (i === 1 || i === 2) continue;
  bar(b, f, a - .16, a + .16, F, F + 4.4, -.02, .26, white);
  curtainWall(b, f, a + .2, c - .2, F + .04, F + 2.85, { cols: 4, rows: 1, glass, frame, lit: .65, d: .02, bar: .07, depth: .12 }); bar(b, f, a + .2, c - .2, F, F + .3, .02, .12, shade(tone[i], .7));
  bar(b, f, a + .2, c - .2, F + 3.35, F + 4.25, .02, .2, tone[i]); signText(b, f, trade[i], m, F + 3.52, .54, { d: .22, bucket: GLOW, gap: .4, hex: 0xefe6d0, w: .11 });
  if (i % 2) { bar(b, f, m - .95, m + .95, F, F + 2.45, .06, .18, frame); for (const s of BOTH) { panel(b, f, m + (s < 0 ? -.86 : .03), m + (s < 0 ? -.03 : .86), F + .06, F + 2.35, .19, 0x87999d, GLOW); bar(b, f, m + s * .14 - .02, m + s * .14 + .02, F + .9, F + 1.5, .19, .25, white); } }
}
// Slim canopy along the shops, on round posts.
for (const [a, c] of [[XL + .1, -16.9], [-5.1, XR - .1]]) { slab(a, c, F + 2.95, F + 3.2, ZF, ZF + 2.6, white); const n = Math.max(1, Math.round((c - a) / 5.9)); for (let i = 0; i <= n; i++) { const x = a + .4 + i * (c - a - .8) / n; addPolyFrustum(b, { cx: x, cz: ZF + 2.3, y0: F, y1: F + 2.95, r0: .1, r1: .1, sides: 8, hex: grey, capTop: false }); if (i < n) slab(x + 2, x + 3.2, F + 2.9, F + 2.95, ZF + 1.2, ZF + 1.4, 0xf0dcb4, GLOW); } }
// Main entrance below the round court: full height glass in a white frame, name on the frame.
{ const g = wallFrame('front', ZF + 1.3), a = -16.8, c = -5.2, m = (a + c) / 2;
  addBox(b, a, a + .7, F - 1, RT + 1.9, ZF - .3, ZF + 1.7, white); addBox(b, c - .7, c, F - 1, RT + 1.9, ZF - .3, ZF + 1.7, white); slab(a, c, F + 5.4, RT + 1.9, ZF - .3, ZF + 1.7, white);
  curtainWall(b, g, a + .7, c - .7, F + 3, F + 5.4, { cols: 7, rows: 1, glass, frame, lit: .4, bar: .07, depth: .12 }); curtainWall(b, g, a + .7, c - .7, F + .04, F + 3, { cols: 7, rows: 1, glass, frame, lit: .8, bar: .07, depth: .12 });
  for (const u of [m - 2.6, m + 2.6]) { bar(b, g, u - 1.6, u + 1.6, F + .02, F + 2.75, .1, .3, frame); for (const s of BOTH) { panel(b, g, u + (s < 0 ? -1.46 : .04), u + (s < 0 ? -.04 : 1.46), F + .08, F + 2.6, .32, 0x8fa2a4, GLOW); bar(b, g, u + s * .2 - .03, u + s * .2 + .03, F + .9, F + 1.6, .32, .4, white); } }
  signText(b, wallFrame('front', ZF + 1.7), '군산휴게소', m, F + 5.85, 1.6, { d: .06, bucket: GLOW, gap: .32, w: .13, hex: 0x35684a }); }

// Wings: toilets on the left with a white canopy and kiosks, travel shop on the right.
for (const [x0, x1, z1, y, name, hex] of [[XA, XL, 16.4, FL, '화장실', 0x3f5f78], [XR, XZ, 17.6, F, '여행 안내', 0x4d6b52]]) {
  const cx = (x0 + x1) / 2, h = (x1 - x0) / 2, g = wallFrame('front', z1, cx); panel(b, g, -h, h, 0, y + .1, .02, stone); skin(g, -h, h, y + 3.9, RT - .2, 2.7);
  for (const s of BOTH) { curtainWall(b, g, s < 0 ? -h + .4 : 1.6, s < 0 ? -1.6 : h - .4, y + .9, y + 2.8, { cols: h > 5 ? 4 : 2, rows: 1, glass, frame, lit: .5, d: .04, bar: .06, depth: .08 }); bar(b, g, s < 0 ? -h + .3 : 1.5, s < 0 ? -1.5 : h - .3, y + .1, y + .9, 0, .08, brick); }
  panel(b, g, -1.35, 1.35, y + .02, y + 2.75, .1, 0x33383a); panel(b, g, -1.15, 1.15, y + .05, y + 2.55, .12, 0x9aa8a4, GLOW); bar(b, g, -.03, .03, y, y + 2.6, .11, .17, frame); bar(b, g, -1.9, 1.9, y + 3, y + 3.75, .02, .2, hex); signText(b, g, name, 0, y + 3.13, .48, { d: .22, bucket: GLOW, gap: .35, hex: 0xefe6d0 });
  const q = wallFrame(x0 < 0 ? 'right' : 'left', x0 < 0 ? XL : -XR, 0, (ZF + z1) / 2), l = (z1 - ZF) / 2; skin(q, -l, l, F, RT - .2, 2.6);
}
slab(XA + 2.6, XL - .2, FL + 2.85, FL + 3, 16.4, 18.9, 0xd6d4cc); for (const x of [XA + 3, -28.2, XL - .6]) addPolyFrustum(b, { cx: x, cz: 18.6, y0: FL, y1: FL + 2.85, r0: .08, r1: .08, sides: 6, hex: grey, capTop: false });
// Dark green pergola on the terrace in front of the right end.
slab(25.6, 30.3, F + 2.7, F + 2.85, 14.6, 18.2, greenD); for (const x of [25.8, 30.1]) for (const z of [14.8, 18]) addBox(b, x - .07, x + .07, F, F + 2.7, z - .07, z + .07, frame); slab(26.2, 29.7, F + .42, F + .48, 15, 15.4, wood); for (const x of [26.6, 29.3]) addBox(b, x - .05, x + .05, F, F + .42, 15.05, 15.35, frame);

// Terrace, steps down to the right, retaining wall and planting to the left.
const Z1 = 18.6;
addBox(b, XL, XR, 0, F - .02, ZF - .2, Z1, stone); paving(b, XL + .05, XR, ZF, Z1 - .35, F, { size: 2.2, hex: 0x99948a, bed: false }); addBox(b, XL, XR, F - .2, F + .012, Z1 - .35, Z1 + .05, 0xaba69b);
addBox(b, XL + 6, XR, F, F + .015, Z1 - .95, Z1 - .65, 0x9a8040);
for (let k = 0; k < 8; k++) addBox(b, -16.8, 38.6, 0, F - (k + 1) * .16, Z1 + k * .34, Z1 + (k + 1) * .34 + .02, shade(0x98938a, k % 2 ? 1.05 : .95));
addBox(b, XR, 38.6, 0, F, 17.5, Z1 + .05, 0xaba69b);
addBox(b, XL + .1, -16.8, 0, F + .9, Z1, Z1 + .4, brick); addBox(b, XL + .1, -16.75, F + .9, F + 1.02, Z1 - .06, Z1 + .46, white);
addBox(b, -36.8, XL + .1, 0, FL, 16.3, Z1 + .4, stone); paving(b, -36.7, XL, 16.4, Z1 + .3, FL + .012, { size: 1.4, hex: 0x99948a, bed: false }); for (let k = 0; k < 8; k++) addBox(b, XL + k * .34, XL + (k + 1) * .34 + .02, F - .1, FL - (k + 1) * .19, 16.6, Z1, shade(0x98938a, k % 2 ? 1.05 : .95));
handrail(b, [[XL + .2, FL, 16.7], [XL + 2.8, F, 16.7]], { h: .95, rails: 2 });
for (const x of [-15, -4, 10, 24, 37]) handrail(b, [[x, F, Z1 - .1], [x, F - 1.28, Z1 + 2.7]], { h: .95, rails: 2, step: 1.6 });
let seed = 3; for (let i = 0; i < 3; i++) addBlob(b, { x: XL + 1 + i * 1.9, y: F + .35, z: Z1 - .85, rx: 1, ry: .7, rz: .55, midHex: i % 2 ? 0x46523a : 0x3c4833, jit: .3, sub: 0, seed: seed += 7 });
// Tables with fixed benches, vending machines, bins.
for (const x of [-2, 8, 14, 20]) { slab(x - .9, x + .9, F + .7, F + .76, 13.2, 14, wood); addBox(b, x - .1, x + .1, F, F + .7, 13.4, 13.8, frame); for (const s of BOTH) { slab(x - .9, x + .9, F + .42, F + .47, 13.6 + s * .75 - .15, 13.6 + s * .75 + .15, 0x7e5f43); addBox(b, x - .5, x + .5, F, F + .42, 13.6 + s * .75 - .04, 13.6 + s * .75 + .04, frame); } }
for (let i = 0; i < 3; i++) { const x = -21.9 + i * 1.05; addBox(b, x, x + .95, F, F + 1.85, ZF + .35, ZF + 1.1, [0x7d3b34, 0x3f5f78, 0x5c6266][i]); panel(b, f, x + .08, x + .87, F + .85, F + 1.7, 1.12, 0xb8c0ba, GLOW); for (let k = 1; k < 3; k++) panel(b, f, x + .08, x + .87, F + .85 + k * .28, F + .88 + k * .28, 1.13, frame); }
await finishModel(b, id, { fine: 1, quantum: .002 });
