// Seomjingang service area on the Namhae Expressway, Busan bound side. The
// model stands on the 80.5 by 18.5 m building mapped at 34.98460 N,
// 127.77049 E, beside the map point of the filling station; the river lies
// behind it. An aerial picture (looked at for proportions only) shows a row of
// stepped blocks under green waterproof roofs: two tall ones on either side of
// a recessed middle with a white stair tower, two lower flanks, a white rimmed
// low wing at the right end and a brown decked low wing at the left end. A
// newspaper names a restaurant on the second floor, a rooftop lookout to the
// river and an outside lift with open machinery up from the first floor. Storey
// heights, facades, the place of the lift, shops and signs are estimates. The
// pivot ground is y = 1.5.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(10, [.62, .54, .4]), id = 'rest-seomjingang';
const F = 2.4, ZF = 9.2, ZB = -9.3, F2 = F + 4.2;
const white = 0xc9cac4, shell = 0xbdbcb2, frame = 0x4a555b, glass = 0x486775, timber = 0x86684b, grey = 0x868b8b, stone = 0x96928a, green = 0x66876a, greenD = 0x34694f, river = 0x3f6f7c, rust = 0x7a5146;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
const front = z => (u, y, d = 0) => [u, y, z + d], rear = z => (u, y, d = 0) => [-u, y, z - d];

// One block: walls, roof deck, parapet.
function block(x0, x1, z0, z1, T, deck, { rim = .55, hex = shell } = {}) {
  addBox(b, x0, x1, 0, T, z0, z1, hex); addQuad(b, [x0, T + .02, z1], [x1, T + .02, z1], [x1, T + .02, z0], [x0, T + .02, z0], deck);
  for (const [a, c, p, q] of [[x0, x1, z0, z0 + .25], [x0, x1, z1 - .25, z1], [x0, x0 + .25, z0 + .25, z1 - .25], [x1 - .25, x1, z0 + .25, z1 - .25]]) addBox(b, a, c, T, T + rim, p, q, white);
  for (const [f, a, c] of [[front(z1), x0, x1], [rear(z0), -x1, -x0]]) bar(b, f, a - .06, c + .06, T - .25, T + rim, 0, .1, white);
}
const A = { x0: -40.2, x1: -22, T: F + 4.3 }, B = { x0: -22, x1: -14.6, T: F + 6.9 }, C = { x0: -14.6, x1: -4.4, T: F + 8.7 }, D = { x0: 4, x1: 15.4, T: F + 8.7 }, E = { x0: 15.4, x1: 21.8, T: F + 6.9 }, H = { x0: 21.8, x1: 40.3, T: F + 4.3 };
const RZ = 3.4;                                    // front of the recessed middle
block(A.x0, A.x1, ZB, ZF, A.T, rust, { hex: 0xa9a291 }); block(B.x0, B.x1, ZB, ZF - .7, B.T, green); block(C.x0, C.x1, ZB, ZF, C.T, green); block(D.x0, D.x1, ZB, ZF, D.T, green); block(E.x0, E.x1, ZB, ZF - .7, E.T, green); block(H.x0, H.x1, ZB, ZF, H.T, greenD, { rim: .75, hex: white });
block(C.x1, D.x0, -7.2, RZ, F + 7.6, 0x71877a);
for (let x = A.x0 + 1.5; x < A.x1 - .5; x += 1.5) addBox(b, x - .06, x + .06, A.T, A.T + .1, ZB + .3, ZF - .3, shade(rust, .75), 0, {});
// White stair tower in the middle of the river side, one flight above the roofs.
{ const x0 = -2.2, x1 = 4, z0 = -9.3, z1 = -4.6, T = F + 11.2; addBox(b, x0, x1, 0, T, z0, z1, white); slab(x0 - .25, x1 + .25, T, T + .25, z0 - .25, z1 + .25, white); const r = rear(z0), f = front(z1);
  for (let k = 0; k < 3; k++) curtainWall(b, r, -3.4, -.4, F + 1.4 + k * 3.4, F + 3.4 + k * 3.4, { cols: 2, rows: 1, glass, frame, lit: .4, d: .03, bar: .07, depth: .1 }); bar(b, f, .2, 1.4, F + 8.75, F + 10.9, 0, .06, 0x66706f); panel(b, f, 2, 3.4, F + 9.4, F + 10.6, .02, glass, GLOW); }
// Low wing at the right: raised light strip and a blue skylight on the dark green deck.
slab(27.6, 32.6, H.T, H.T + .8, -3.2, ZF - .3, 0x6f9c68); slab(23.6, 38.4, H.T, H.T + .7, -8, -4.6, 0x5a7f95); for (let x = 25.4; x < 38; x += 1.86) slab(x - .04, x + .04, H.T + .7, H.T + .75, -8, -4.6, white);
slab(-13.4, -8, C.T, C.T + 1.5, -6.6, -2.2, 0x6b8ba0); slab(-20.6, -17.4, B.T, B.T + 1.2, -7.6, -5, grey);
for (const [x, z, y] of [[-28, -5, A.T], [-33, -5, A.T], [18.6, -5, E.T]]) { addBox(b, x - 1, x + 1, y, y + 1.3, z - .8, z + .8, 0x8d9290); addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.3, y1: y + 1.45, r0: .6, r1: .6, sides: 10, hex: 0x4d5557 }); }
// Rooftop lookout on the right tall block: rail, timber deck, sunshade, tables.
{ const T = D.T; addBox(b, 4.6, 14.8, T, T + .14, -8.7, -.5, timber); handrail(b, [[4.3, T + .5, -.4], [4.3, T + .5, -9.1], [15.1, T + .5, -9.1], [15.1, T + .5, -.4]], { h: .8, rails: 2, step: 2.4, r: .03 });
  slab(5.4, 12.6, T + 2.75, T + 2.9, -7.8, -3.4, white); for (const x of [5.7, 12.3]) for (const z of [-7.5, -3.7]) addBox(b, x - .07, x + .07, T, T + 2.75, z - .07, z + .07, frame);
  for (const x of [6.8, 9, 11.2]) { addPolyFrustum(b, { cx: x, cz: -7, y0: T + .14, y1: T + .8, r0: .05, r1: .05, sides: 6, hex: frame }); addPolyFrustum(b, { cx: x, cz: -7, y0: T + .8, y1: T + .86, r0: .4, r1: .4, sides: 10, hex: timber, capBot: true }); addBox(b, x - .45, x + .45, T + .14, T + .58, -5.7, -4.9, 0x5d6b6f); addBox(b, x - .45, x + .45, T + .58, T + 1.15, -4.98, -4.86, 0x5d6b6f); } }

// Fronts. Ground floor shops, upper floor glass in white frames.
const skin = (f, a, c, y0, y1, w = 2.4) => { const n = Math.max(1, Math.round((c - a) / w)), e = (c - a) / n; panel(b, f, a, c, y0, y1, .01, shade(shell, .7)); for (let i = 0; i < n; i++) panel(b, f, a + i * e + .02, a + (i + 1) * e - .02, y0 + .02, y1 - .02, .02, jitter(b, white, .03)); };
function shop(f, a, c, name, hex, door) { const m = (a + c) / 2;
  curtainWall(b, f, a + .2, c - .2, F + .04, F + 2.75, { cols: 4, rows: 1, glass, frame, lit: .65, d: .02, bar: .07, depth: .12 }); bar(b, f, a + .2, c - .2, F, F + .3, .02, .13, shade(hex, .7)); for (const u of [a, c]) bar(b, f, u - .16, u + .16, F, F + 3.9, 0, .2, white);
  bar(b, f, a + .2, c - .2, F + 2.88, F + 3.75, .02, .2, hex); signText(b, f, name, m, F + 3.06, .5, { d: .22, bucket: GLOW, gap: .35, hex: 0xefe6d0, w: .11 });
  if (door) { bar(b, f, m - .95, m + .95, F, F + 2.45, .06, .18, frame); for (const s of BOTH) { panel(b, f, m + (s < 0 ? -.86 : .03), m + (s < 0 ? -.03 : .86), F + .06, F + 2.35, .19, 0x87999d, GLOW); bar(b, f, m + s * .14 - .02, m + s * .14 + .02, F + .9, F + 1.5, .19, .25, white); } } }
const row = (o, z, list) => { const w = (o.x1 - o.x0) / list.length; list.forEach(([t, h], i) => shop(front(z), o.x0 + i * w + .1, o.x0 + (i + 1) * w - .1, t, h, i % 2 === 0)); };
row(A, ZF, [['커피', 0x4a4640], ['편의점', 0x3e5c74], ['간식', 0x8a6a34], ['호두과자', 0x6b4f3a]]);
row(B, ZF - .7, [['우동', 0x3d5a66], ['약국', 0x3f6b4e]]); row(C, ZF, [['재첩국', 0x36606b], ['식당', 0x7b4a38]]); row(D, ZF, [['식당', 0x7b4a38], ['특산품', 0x4d6b52]]);
skin(front(ZF - .7), B.x0, B.x1, F + 4, B.T - .25); skin(front(ZF - .7), E.x0, E.x1, F + 4, E.T - .25);
{ const f = front(ZF - .7); for (const o of [B, E]) curtainWall(b, f, o.x0 + .9, o.x1 - .9, F2 + .7, F2 + 2, { cols: 4, rows: 1, glass, frame, lit: .4, d: .04, bar: .06, depth: .1 }); shop(f, E.x0 + .1, E.x1 - .1, '여행 안내', 0x4d6b52, true); }
for (const o of [C, D]) { const f = front(ZF); skin(f, o.x0, o.x1, F + 3.95, F2 + .5); skin(f, o.x0, o.x1, F2 + 3.4, o.T - .25); curtainWall(b, f, o.x0 + .3, o.x1 - .3, F2 + .5, F2 + 3.4, { cols: 7, rows: 2, glass, frame, lit: .45, d: .03, bar: .07, depth: .16 }); for (const u of [o.x0 + .15, o.x1 - .15]) bar(b, f, u - .2, u + .2, F + 3.95, o.T - .2, .02, .3, white); }
// Low right wing: toilets behind timber fins.
{ const f = front(ZF), w = (H.x1 - H.x0) / 2; skin(f, H.x0, H.x1, F + 3.75, H.T - .2); panel(b, f, H.x0, H.x1, F, F + 3.75, .01, 0xa39e90);
  [['남자 화장실', 0x3f5f78], ['여자 화장실', 0x80514a]].forEach(([t, h], i) => { const m = H.x0 + (i + .5) * w; panel(b, f, m - 1.5, m + 1.5, F + .02, F + 2.7, .05, 0x2f3638); panel(b, f, m - 1.25, m + 1.25, F + .05, F + 2.55, .07, 0x93a3a0, GLOW); bar(b, f, m - 2.4, m + 2.4, F + 2.85, F + 3.65, .02, .2, h); signText(b, f, t, m, F + 3.02, .46, { d: .22, bucket: GLOW, gap: .2, hex: 0xefe6d0 }); for (const s of BOTH) for (let k = 0; k < 7; k++) bar(b, f, m + s * (1.9 + k * .37) - .06, m + s * (1.9 + k * .37) + .06, F + .1, F + 2.75, .03, .16, timber); }); }
// Recessed entrance with glass, canopy and the open lift tower.
{ const f = front(RZ), a = C.x1, c = D.x0; curtainWall(b, f, a + .1, c - .1, F + .04, F + 3, { cols: 6, rows: 1, glass, frame, lit: .8, d: .02, bar: .07, depth: .1 }); curtainWall(b, f, a + .1, c - .1, F + 3.5, F + 7.2, { cols: 6, rows: 2, glass, frame, lit: .45, d: .02, bar: .07, depth: .1 }); bar(b, f, a, c, F + 3, F + 3.5, 0, .2, white);
  bar(b, f, -3.6, -.6, F + .02, F + 2.7, .05, .3, frame); for (const s of BOTH) panel(b, f, -2.1 + (s < 0 ? -1.36 : .04), -2.1 + (s < 0 ? -.04 : 1.36), F + .08, F + 2.55, .32, 0x90a3a5, GLOW);
  slab(a, c, F + 3.3, F + 3.65, ZF - 1.4, ZF + 1.6, river); slab(a, .4, F + 3.35, F + 3.6, RZ, ZF - 1.4, white); signText(b, front(ZF + 1.6), '섬진강', -.2, F + 3.33, .3, { d: .03, bucket: GLOW, gap: .5 });
  const x0 = 1, x1 = 3.4, z0 = RZ + .2, z1 = RZ + 2.6, T = D.T + 3; for (const x of [x0, x1]) for (const z of [z0, z1]) addBox(b, x - .11, x + .11, 0, T, z - .11, z + .11, white); for (let y = F + 2.9; y < T; y += 2.9) { for (const z of [z0, z1]) addBox(b, x0, x1, y - .08, y + .08, z - .07, z + .07, white, 0, { bottom: true }); for (const x of [x0, x1]) addBox(b, x - .07, x + .07, y - .08, y + .08, z0, z1, white, 0, { bottom: true }); }
  slab(x0 - .3, x1 + .3, T, T + .25, z0 - .3, z1 + .3, river); addBox(b, x0 + .3, x1 - .3, F + 4.4, F + 6.8, z0 + .3, z1 - .3, 0x8fa8ae, GLOW, { bottom: true }); for (const x of [x0 + .3, x1 - .3]) addBox(b, x - .05, x + .05, F + 4.3, F + 6.9, z1 - .34, z1 - .26, frame); for (const x of [1.8, 2.6]) addBox(b, x - .03, x + .03, F + 6.8, T, 4.7, 4.8, frame); slab(x1, D.x0 + .3, D.T + .3, D.T + .5, z0, z1, grey); }
// Name of the place on the roof edge of the right tall block.
{ const g = front(ZF - .5), y = D.T + .75; signText(b, g, '섬진강휴게소', 9.7, y, 1.45, { d: .1, bucket: GLOW, gap: .3, w: .13, hex: 0xeae5d6 }); panel(b, g, 4.2, 15.2, D.T + .5, y + 1.75, .03, 0x2f5560); panel(b, (u, yy, d = 0) => g(19.4 - u, yy, -d), 4.2, 15.2, D.T + .5, y + 1.75, 0, 0x5b686b); bar(b, g, 4.15, 15.25, y + 1.72, y + 1.82, 0, .09, white); for (let u = 5; u < 15; u += 3.1) addStrut(b, g(u, D.T, -1.6), g(u, y + 1.4, 0), .05, frame); }

// River side: white walls with window rows, service doors, blue lean-to.
for (const [o, rows] of [[A, 1], [B, 2], [C, 2], [D, 2], [E, 2], [H, 1]]) { const f = rear(ZB), n = Math.round((o.x1 - o.x0) / 3.6), w = (o.x1 - o.x0) / n; skin(f, -o.x1, -o.x0, F + .6, o.T - .25, w); panel(b, f, -o.x1, -o.x0, 0, F + .6, .03, stone);
  for (let i = 0; i < n; i++) for (let k = 0; k < rows; k++) { const u = -o.x1 + (i + .5) * w; if (!k && i % 3 === 1) { bar(b, f, u - 1, u + 1, F, F + 2.4, .02, .1, 0x66706f); bar(b, f, u - 1.2, u + 1.2, F + 2.55, F + 2.67, 0, .9, grey); continue; } curtainWall(b, f, u - 1.4, u + 1.4, F + (k ? 5.2 : 1.7), F + (k ? 7 : 3.2) - (o.T < F + 7 && k ? .5 : 0), { cols: 3, rows: 1, glass, frame, lit: .4, d: .04, bar: .06, depth: .1 }); } }
addQuad(b, [-42.5, F + 2.5, -17.2], [-42.5, F + 3.3, ZB - .1], [-25.6, F + 3.3, ZB - .1], [-25.6, F + 2.5, -17.2], 0x3b5587); addBox(b, -42, -26, 0, F + 2.3, -16.8, -9.9, 0x9a988f); for (let x = -40; x < -26; x += 2.4) addStrut(b, [x, F + 2.53, -17.2], [x, F + 3.33, ZB - .1], .04, 0x2f4672);
{ const g = wallFrame('right', H.x1, 0, 0); panel(b, g, -9.2, 9.3, 0, F + .5, .02, stone); for (const u of [-5.6, 0, 5.6]) curtainWall(b, g, u - 1.7, u + 1.7, F + 1.2, F + 3, { cols: 3, rows: 1, glass, frame, lit: .4, d: .03, bar: .06, depth: .1 }); const l = wallFrame('left', -A.x0, 0, 0); panel(b, l, -9.3, 9.2, 0, F + .5, .02, stone); curtainWall(b, l, -1, 7.6, F + .6, F + 3.2, { cols: 6, rows: 1, glass, frame, lit: .5, d: .03, bar: .06, depth: .1 }); }

// Forecourt, steps, seats, planting, vending machines.
const Z1 = 13.4, X0 = -40.2, X1 = 40.2; addBox(b, X0, X1, 0, F - .02, ZF - 1, Z1, stone); addBox(b, C.x1, D.x0, 0, F - .02, RZ, ZF, stone); paving(b, X0, X1 - .02, ZF, Z1 - .35, F, { size: 2.4, hex: 0x9b968c, bed: false }); paving(b, C.x1, D.x0, RZ, ZF, F, { size: 2.4, hex: 0x9b968c, bed: false }); addBox(b, X0, X1, F - .18, F + .012, Z1 - .35, Z1 + .04, 0xadaa9f); addBox(b, X0, X1, F, F + .015, Z1 - .95, Z1 - .65, 0x93793c);
for (let k = 0; k < 6; k++) addBox(b, X0, X1, 0, F - (k + 1) * .16, Z1 + k * .34, Z1 + (k + 1) * .34 + .02, shade(stone, k % 2 ? 1.08 : .98));
for (const x of [-31, -14, 4.8, 22, 39.6]) handrail(b, [[x, F, Z1 - .1], [x, F - .96, Z1 + 2]], { h: .95, rails: 2, step: 1.7 });
for (const x of [-26, -10, 9.6]) { slab(x - .9, x + .9, F + .7, F + .76, 10.9, 11.7, timber); addBox(b, x - .1, x + .1, F, F + .7, 11.1, 11.5, frame); for (const s of BOTH) { slab(x - .9, x + .9, F + .42, F + .47, 11.3 + s * .75 - .15, 11.3 + s * .75 + .15, timber); addBox(b, x - .5, x + .5, F, F + .42, 11.3 + s * .75 - .04, 11.3 + s * .75 + .04, frame); } }
let seed = 4; for (const x of [-37, 18, 30]) { addBox(b, x - .9, x + 2.6, F, F + .45, 11.4, 12.4, 0x7c7973); for (let k = 0; k < 3; k++) addBlob(b, { x: x - .1 + k, y: F + .65, z: 11.9, rx: .65, ry: .42, rz: .5, midHex: k % 2 ? 0x46523a : 0x3c4833, jit: .3, sub: 0, seed: seed += 7 }); }
for (let i = 0; i < 3; i++) { const x = -21.8 + i * 1.05, z = ZF - .3; addBox(b, x, x + .95, F, F + 1.85, z, z + .75, [0x3f5f78, 0x7d3b34, 0x5c6266][i]); const f = front(z + .76); panel(b, f, x + .08, x + .87, F + .85, F + 1.7, 0, 0xb8c0ba, GLOW); for (let k = 1; k < 3; k++) panel(b, f, x + .08, x + .87, F + .85 + k * .28, F + .88 + k * .28, .01, frame); }
await finishModel(b, id, { fine: 1, quantum: .002 });
