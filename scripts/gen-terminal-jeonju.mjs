// Jeonju Express Bus Terminal, 70 Garinae-ro, rebuilt by its operator and
// opened in 2016. The front runs along the 77 by 27 m building mapped at
// 35.8345 N, 127.1293 E, whose tile also carries the terminal pharmacy. The
// opening report gives one basement and three floors, 7,233 m2: parking for 47
// cars, waiting hall, ticket office and restaurants at street level, a culture
// hall and shops above, a 1,210 m2 bookshop on top. Storey heights, facade
// materials, bay widths, canopy and the number of stands are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(2016, [.62, .52, .36]), id = 'terminal-jeonju';
const F = 5.6, U = 38.5, ZF = 13.5, ZB = -13.5, ZP = -18.4;   // hall floor; the pivot ground is y = 6
const L2 = F + 4.7, L3 = F + 8.9, RF = F + 13.1, TOP = F + 13.9;
const white = 0xc3c4bf, grey = 0x7d8386, dark = 0x3b4146, frame = 0x4e575c, glass = 0x4d6875, clay = 0x8d5a3f, stone = 0x8f8a80, blue = 0x2d5272;
const f = wallFrame('front', ZF), r = wallFrame('back', -ZB), N = 11, W = 2 * U / N;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd' };
function digits(g, text, u, y, s, d, hex, bucket = 0) {
  const w = s * .5, t = s * .15, adv = w + s * .2; let x = u - (text.length * adv - s * .2) / 2;
  for (const ch of text) {
    const q = { a: [0, s - t, w, s], g: [0, s / 2 - t / 2, w, s / 2 + t / 2], d: [0, 0, w, t], f: [0, s / 2, t, s], b: [w - t, s / 2, w, s], e: [0, 0, t, s / 2], c: [w - t, 0, w, s / 2] };
    for (const k of SEG[ch]) panel(b, g, x + q[k][0], x + q[k][2], y + q[k][1], y + q[k][3], d + (k > 'd' ? .004 : 0), hex, bucket);
    x += adv;
  }
}
// Metal cassette wall with open joints.
function cassette(g, u0, u1, y0, y1, d, hex, w = 1.75, h = 1.4) {
  const nx = Math.max(1, Math.round((u1 - u0) / w)), ny = Math.max(1, Math.round((y1 - y0) / h)), a = (u1 - u0) / nx, c = (y1 - y0) / ny;
  panel(b, g, u0, u1, y0, y1, d, shade(hex, .6));
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) panel(b, g, u0 + i * a + .015, u0 + (i + 1) * a - .015, y0 + j * c + .015, y0 + (j + 1) * c - .015, d + .012, jitter(b, hex, .035));
}

// Base down to the lowest ground at the east end, roof, parapet.
addBox(b, -U, U, 0, F, ZB, ZF, stone);
addQuad(b, [-U, RF, ZF], [U, RF, ZF], [U, RF, ZB], [-U, RF, ZB], 0x74766f);
for (const [side, dist, half] of [['front', ZF + .9, U + .3], ['back', -ZB, U], ['left', U + .3, 13.95], ['right', U + .3, 13.95]]) {
  const g = wallFrame(side, dist, 0, side === 'front' || side === 'back' ? 0 : .45);
  bar(b, g, -half, half, RF - .5, TOP, -.4, 0, white); bar(b, g, -half - .04, half + .04, TOP, TOP + .08, -.45, .05, grey);
  addQuad(b, g(half, RF, -.4), g(-half, RF, -.4), g(-half, TOP, -.4), g(half, TOP, -.4), shade(white, .75));
}

// Street level. West: the car park behind a stone wall with louvred openings.
for (let i = 0; i < 4; i++) {
  const u0 = -U + i * W, u1 = u0 + W;
  for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) panel(b, f, u0 + k * W / 4 + .012, u0 + (k + 1) * W / 4 - .012, F + j * .62 + .012, F + (j + 1) * .62 - .012, .06, jitter(b, stone, .1));
  panel(b, f, u0, u1, F, L2, .045, shade(stone, .55));
  panel(b, f, u0 + .5, u1 - .5, F + 2.6, L2 - .5, .05, dark);
  if (i % 2) panel(b, f, u0 + 2.4, u0 + 3.8, L2 - .72, L2 - .64, .052, 0xffe9c6, GLOW);
  for (let y = F + 2.7; y < L2 - .55; y += .2) { addQuad(b, f(u0 + .5, y, .22), f(u1 - .5, y, .22), f(u1 - .5, y + .13, .08), f(u0 + .5, y + .13, .08), 0x81888a); }
  bar(b, f, u0 - .25, u0 + .25, F, L2, .04, .3, white); bar(b, f, u0 + .4, u1 - .4, F + 2.48, F + 2.6, .04, .26, white);
}
// Middle: the hall front, two storeys of glass inside a deep white portal.
const M = 1.5 * W;
curtainWall(b, f, -M + .5, M - .5, F + 3.3, L3 - .2, { cols: 14, rows: 4, glass, frame, lit: .3, d: .1, bar: .07, depth: .16 });
curtainWall(b, f, -M + .5, M - .5, F + .04, F + 3.3, { cols: 14, rows: 1, glass, frame, lit: .8, d: .1, bar: .06, depth: .14 });
for (const s of BOTH) { bar(b, f, s * M - .55, s * M + .55, 0, L3 + .3, -.1, 2.3, white); for (let y = F + 1.2; y < L3; y += 1.2) panel(b, f, s * M - .55, s * M + .55, y, y + .02, 2.305, grey); }
bar(b, f, -M - .55, M + .55, L3 - .5, L3 + .3, -.1, 2.3, white);
for (const c of [-5.4, 0, 5.4]) { // draught lobbies with double leaves
  bar(b, f, c - 1.7, c + 1.7, F, F + 2.95, .25, 1.05, frame); bar(b, f, c - 1.75, c + 1.75, F + 2.95, F + 3.12, .2, 1.25, white);
  for (const s of BOTH) { panel(b, f, c + (s < 0 ? -1.55 : .05), c + (s < 0 ? -.05 : 1.55), F + .1, F + 2.7, 1.06, 0x8ca0a5, GLOW); bar(b, f, c + s * .2 - .025, c + s * .2 + .025, F + .85, F + 1.5, 1.06, 1.13, 0xb4b7b2); }
  panel(b, f, c - 1.55, c + 1.55, F + .95, F + 1.02, 1.068, 0x5f7f92);
}
// East: restaurants under a flat awning.
const eat = ['비빔밥', '콩나물국밥', '카페', '편의점'], tone = [0x6f4a35, 0x4e5f4c, 0x4a4f58, 0x3f5f78];
for (let i = 7; i < 11; i++) {
  const u0 = -U + i * W, u1 = u0 + W, d = i % 2 ? u0 + 1.5 : u1 - 1.5;
  panel(b, f, u0, u1, F, L2, .02, dark);
  curtainWall(b, f, u0 + .35, u1 - .35, F + .25, F + 2.9, { cols: 4, rows: 1, glass, frame, lit: .6, d: .05, bar: .06, depth: .1 });
  bar(b, f, d - .62, d + .62, F + .02, F + 2.5, .1, .2, frame); panel(b, f, d - .53, d + .53, F + .08, F + 2.4, .21, 0x87999d, GLOW); bar(b, f, d + .32, d + .36, F + .9, F + 1.4, .21, .27, 0xb4b7b2);
  bar(b, f, u0 + .3, u1 - .3, F + 3.25, F + 4.05, .04, .24, tone[i - 7]); signText(b, f, eat[i - 7], (u0 + u1) / 2, F + 3.42, .46, { d: .26, bucket: GLOW, gap: .26, hex: 0xefe6cf });
  bar(b, f, u0 + .1, u1 - .1, F + 2.95, F + 3.1, .04, 1.5, white);
  bar(b, f, u1 - .25, u1 + .25, F, L2, .02, .3, white);
}
// Second floor: ribbon glazing between metal panels.
for (const [a, c, n] of [[-U, -M - .55, 12], [M + .55, U, 12]]) {
  cassette(f, a, c, L2, L2 + 1, .1, white); cassette(f, a, c, L3 - .75, L3, .1, white);
  curtainWall(b, f, a + .3, c - .3, L2 + 1, L3 - .75, { cols: n, rows: 1, glass, frame, lit: .28, d: .06, bar: .07, depth: .16 });
  bar(b, f, a, c, L2 - .06, L2 + .06, .02, .34, grey);
  bar(b, f, a, a + .3, L2 + 1, L3 - .75, .02, .2, white); bar(b, f, c - .3, c, L2 + 1, L3 - .75, .02, .2, white);
}
// Third floor: the bookshop box steps forward, screened with clay fins.
const D3 = .9, X3 = 10.5;
slab(-U - .3, U + .3, L3 - .02, L3 + .28, ZF - .1, ZF + D3 + .02, white);
curtainWall(b, f, -U + .1, X3, L3 + .3, RF - .5, { cols: 28, rows: 2, glass, frame, lit: .33, d: D3 - .45, bar: .05, depth: .08 });
for (let i = 0; i <= 98; i++) { const u = -U + .15 + i * .5; if (u < X3 - .1) { const g = shade(clay, .85 + b.rng() * .3); bar(b, f, u, u + .11, L3 + .3, RF - .5, D3 - .22, D3, g); } }
for (const y of [L3 + .3, L3 + 1.9, RF - .62]) bar(b, f, -U + .1, X3, y, y + .09, D3 - .25, D3 + .02, frame);
cassette(f, X3, U + .3, L3 + .28, RF - .5, D3, dark, 2.4, 1.75);
for (const x of [-U - .3, U + .3]) { const g = wallFrame(x < 0 ? 'left' : 'right', U + .3, 0, ZF + D3 / 2); panel(b, g, -D3 / 2, D3 / 2, L3, RF, 0, x < 0 ? clay : dark); }
// Name along the dark panel and over the portal, hours board of the bookshop.
signText(b, f, '전주고속버스터미널', 24.5, L3 + 1.55, 1.75, { d: D3 + .05, bucket: GLOW, gap: .42, wide: .9, hex: 0xefeadb });
panel(b, f, 12.4, 36.6, L3 + 1.02, L3 + 1.09, D3 + .03, 0x9aa3a5);
bar(b, f, -5.2, 5.2, L3 - .42, L3 + .2, 2.3, 2.38, blue); signText(b, f, '고속버스터미널', 0, L3 - .32, .42, { d: 2.4, bucket: GLOW, gap: .5 });
bar(b, f, -31, -25, L2 + .14, L2 + .86, .1, .26, 0x4d5b46); signText(b, f, '서점', -28, L2 + .26, .5, { d: .28, bucket: GLOW, gap: .9 });

// Terrace on the falling side, granite wall, steps and planters.
const Z1 = ZF + 5, X0 = -M - .6;
addBox(b, X0, U, 0, F - .03, ZF, Z1, stone); paving(b, X0 + .05, U - .05, ZF + .05, Z1 - .4, F, { size: 1.55, hex: 0x949089, bed: false });
addBox(b, X0, U, F - .25, F + .012, Z1 - .4, Z1 + .05, 0xa9a59b); addBox(b, X0 + .3, 12, F, F + .016, Z1 - 1, Z1 - .7, 0xa08440);
{ const g = wallFrame('front', Z1), n = 17, a = 11.5, w = (U - a) / n; for (let i = 0; i < n; i++) for (let j = 0; j < 7; j++) panel(b, g, a + i * w + .012, a + (i + 1) * w - .012, .35 + j * .71, 1.03 + j * .71, .012, jitter(b, stone, .1)); }
for (let k = 0; k < 11; k++) addBox(b, X0, 11.3, 0, F - (k + 1) * .16, Z1 + k * .32, Z1 + (k + 1) * .32 + .02, shade(0x98938a, k % 2 ? 1.05 : .95));
for (const x of [X0 + .1, -3.6, 3.6, 11.2]) handrail(b, [[x, F, Z1], [x, F - 1.76, Z1 + 3.5]], { h: .9, rails: 2, step: 1.8 });
handrail(b, [[11.4, F, Z1 - .15], [U - .1, F, Z1 - .15], [U - .1, F, ZF + .2]], { h: 1.1, rails: 5, step: 2, r: .022 });
let seed = 9;
for (const x of [15.2, 22.4, 29.6]) { addBox(b, x - 1.8, x + 1.8, F, F + .5, Z1 - 1.75, Z1 - .7, 0x7a7670); for (let k = 0; k < 4; k++) addBlob(b, { x: x - 1.2 + k * .8, y: F + .72, z: Z1 - 1.22, rx: .55, ry: .36, rz: .42, midHex: k % 2 ? 0x3f4c35 : 0x4a573c, jit: .3, seed: seed += 7 });
  for (let k = 0; k < 3; k++) slab(x + 2.3, x + 4.2, F + .42, F + .46, Z1 - 1.6 + k * .18, Z1 - 1.46 + k * .18, 0x7e5f43); for (const s of BOTH) addBox(b, x + 3.25 + s * .75 - .04, x + 3.25 + s * .75 + .04, F, F + .42, Z1 - 1.58, Z1 - 1.1, frame); }
for (const x of [-7.5, 7.5, 20, 33]) { addPolyFrustum(b, { cx: x, cz: Z1 - .75, y0: F, y1: F + 4.2, r0: .08, r1: .05, sides: 8, hex: frame }); slab(x - .45, x + .45, F + 4.2, F + 4.3, Z1 - .9, Z1 - .6, frame); slab(x - .38, x + .38, F + 4.16, F + 4.2, Z1 - .85, Z1 - .65, 0xffe9c6, GLOW); }

// End walls. East shows the basement, with the mouth of the car ramp.
for (const side of ['left', 'right']) {
  const g = wallFrame(side, U), V = ZF, east = side === 'right';
  cassette(g, -V, V, L2, RF, 0, white, 2.25, 1.4); cassette(g, -V, V, F + .02, L2, 0, grey, 2.25, 1.56);
  for (const y of [L2 + 1.05, L3 + 1.1]) for (const u of [-7, 2.5]) curtainWall(b, g, u - 2.6, u + 2.6, y, y + 2, { cols: 5, rows: 1, glass, frame, lit: .3, d: .05, bar: .06, depth: .12 });
  bar(b, g, -V, V, F - .2, F + .1, 0, .12, grey);
  if (east) {
    for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) if (!(j > 0 && j < 5 && i > 6 && i < 10)) panel(b, g, -V + i * 2.25 + .012, -V + (i + 1) * 2.25 - .012, .2 + j * .73, .9 + j * .73, .012, jitter(b, stone, .1));
    panel(b, g, 2.3, 8.9, .8, 3.85, .02, 0x24282b); bar(b, g, 2, 9.2, 3.8, 4.35, 0, .5, white); signText(b, g, '주차장', 5.6, 3.88, .38, { d: .52, hex: 0x2d4258, gap: .5 });
    for (const u of [2.15, 9.05]) bar(b, g, u - .16, u + .16, 0, 3.8, 0, .5, 0xa08440); for (let k = 0; k < 9; k++) bar(b, g, 2.3, 8.9, 2.3 + k * .17, 2.42 + k * .17, .02, .07, 0x6d7578); panel(b, g, 4.4, 6.8, 2.12, 2.2, .03, 0xffe9c6, GLOW);
  }
}

// Bus side: waiting hall glazing with a gate door at every stand.
const S = 12, w = 2 * U / S, dest = ['서울', '서울', '성남', '인천', '대전', '대구', '부산', '울산', '광주', '고양', '수원', '안산'];
cassette(r, -U, U, L2 + 1, RF - .5, 0, white, 2.14, 1.55); panel(b, r, -U, U, F, L2 + 1, 0, grey);
for (let i = 0; i < S; i++) {
  const u0 = -U + i * w, u1 = u0 + w, c = (u0 + u1) / 2;
  curtainWall(b, r, u0 + .3, u1 - .3, F + .04, F + 2.9, { cols: 4, rows: 1, glass, frame, lit: .7, d: .04, bar: .06, depth: .1 });
  bar(b, r, c - .95, c + .95, F, F + 2.55, .06, .2, frame); for (const s of BOTH) panel(b, r, c + (s < 0 ? -.86 : .03), c + (s < 0 ? -.03 : .86), F + .06, F + 2.42, .21, 0x86989c, GLOW);
  bar(b, r, u0 + .3, u1 - .3, F + 2.95, F + 3.65, .02, .18, blue); panel(b, r, c - 2.1, c - 1.3, F + 3.02, F + 3.58, .19, 0xd8d2bd, GLOW); digits(r, String(i + 1), c - 1.7, F + 3.09, .42, .2, 0x27435c); signText(b, r, dest[i], c + .5, F + 3.08, .42, { d: .19, bucket: GLOW, gap: .3 });
  if (i % 2) curtainWall(b, r, u0 + .8, u1 - .8, L3 + 1, L3 + 2.8, { cols: 4, rows: 1, glass, frame, lit: .25, d: .04, bar: .06, depth: .1 });
  curtainWall(b, r, u0 + .8, u1 - .8, L2 + 1.5, L2 + 3.2, { cols: 4, rows: 1, glass, frame, lit: .25, d: .04, bar: .06, depth: .1 });
  // Bench backs to the glass between the doors.
  for (const s of BOTH) for (let k = 0; k < 3; k++) bar(b, r, c + s * 2.05 - .75, c + s * 2.05 + .75, F + .43, F + .47, .35 + k * .15, .48 + k * .15, 0x5b6b73);
  for (const s of BOTH) bar(b, r, c + s * 2.05 - .04, c + s * 2.05 + .04, F, F + .43, .4, .74, frame);
}
addBox(b, -U, U, 0, F - .02, ZP, ZB, 0x86847e); paving(b, -U + .02, U - .02, ZP + .4, ZB, F, { size: 2.2, hex: 0x92908a, bed: false });
addBox(b, -U, U, F - .22, F + .012, ZP, ZP + .3, 0xaaa79c); addBox(b, -U, U, F, F + .014, ZP + .5, ZP + .8, 0xa08440);
// Canopy: single row of forked columns, folded metal roof with a light strip.
const YC = F + 4.35;
for (let i = 0; i <= S; i++) {
  const x = -U + .25 + i * (2 * U - .5) / S, z = ZP + 1.5;
  addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: YC - 1, r0: .15, r1: .15, sides: 10, hex: white, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: F + .9, r0: .165, r1: .165, sides: 10, hex: 0x9b8040 });
  for (const e of [ZP - .3, ZB - .3]) addStrut(b, [x, YC - 1.05, z], [x, YC + .02, e], .07, white);
  addStrut(b, [x, YC + .06, ZP - .9], [x, YC + .06, ZB], .09, white);
  if (i < S) { const a = x, c = a + (2 * U - .5) / S; for (let k = 0; k < 8; k++) { const p = a + k * (c - a) / 8, q = p + (c - a) / 8, h0 = k % 2 ? .22 : .12, h1 = k % 2 ? .12 : .22; addQuad(b, [p, YC + h0, ZB], [q, YC + h1, ZB], [q, YC + h1, ZP - .95], [p, YC + h0, ZP - .95], 0x9ea29f); addQuad(b, [p, YC + h0 + .03, ZP - .95], [q, YC + h1 + .03, ZP - .95], [q, YC + h1 + .03, ZB], [p, YC + h0 + .03, ZB], 0x879297); }
    slab(a + 1, c - 1, YC + .03, YC + .1, ZP + 2.6, ZP + 2.78, 0xffe9c6, GLOW);
    if (i) addPolyFrustum(b, { cx: a, cz: ZP + .16, y0: F, y1: F + .8, r0: .08, r1: .07, sides: 8, hex: 0x9b8040 }); }
}
slab(-U - .1, U + .1, YC - .02, YC + .36, ZP - 1.05, ZP - .93, white); panel(b, wallFrame('back', -ZP + 1.05), -U, U, YC + .08, YC + .18, .008, blue);

// Roof plant behind louvred screens, skylights over the hall, lift head.
for (const [x0, x1] of [[-34, -22], [18, 32]]) { for (let y = .2; y < 1.7; y += .28) addBox(b, x0, x1, RF + y, RF + y + .17, -8, -7.92, 0x8a9092); for (let y = .2; y < 1.7; y += .28) addBox(b, x0, x1, RF + y, RF + y + .17, 1.92, 2, 0x8a9092);
  for (let x = x0; x <= x1 + .1; x += (x1 - x0) / 4) for (const z of [-7.96, 1.96]) addBox(b, x - .05, x + .05, RF, RF + 1.8, z - .06, z + .06, frame);
  for (const x of [x0 + 2.4, (x0 + x1) / 2, x1 - 2.4]) { addBox(b, x - 1.3, x + 1.3, RF + .2, RF + 1.4, -5.6, -.6, 0x969b99); for (const z of [-4.4, -1.8]) addPolyFrustum(b, { cx: x, cz: z, y0: RF + 1.4, y1: RF + 1.62, r0: .85, r1: .85, sides: 12, hex: 0x5d6567 }); } }
for (let k = 0; k < 4; k++) { const x = -8.4 + k * 4.4; addBox(b, x, x + 3.4, RF, RF + .4, 2, 8, white); addBox(b, x + .15, x + 3.25, RF + .4, RF + .44, 2.15, 7.85, 0x6c8893, k === 1 ? GLOW : 0); }
addBox(b, 6, 11, RF, F + 15, -10, -5, white); addBox(b, 5.85, 11.15, F + 15, F + 15.12, -10.15, -4.85, grey); panel(b, wallFrame('front', -5, 8.5), -.5, .5, RF + .05, RF + 1.7, .02, frame);
await finishModel(b, id, { fine: 1, quantum: .002 });
