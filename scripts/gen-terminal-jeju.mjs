// Jeju Bus Terminal, 174 Seogwang-ro. The 63 by 25.4 m outline and the 7.5 m
// body height are the mapped building at 33.4997 N, 126.5149 E. Namuwiki gives
// two storeys (a wedding hall and a photo studio were once upstairs), a sign
// that lost its one syllable, a kitchen and a shop in the hall, and 14 numbered
// stands. Bay widths, wall finishes, canopy section and colours are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(174, [.62, .5, .33]), id = 'terminal-jeju';
const G = 3, F = G + .6;                       // ground at the pivot, hall floor
const U = 31.4, ZF = 12.7, ZW = -4.6, ZB = -12.7;   // front wall, rear wall, platform edge
const wall = 0xbdb7a8, wallD = 0xa29b8b, white = 0xc6c6bf, frame = 0x59636a, glass = 0x4f6872, basalt = 0x55565a, blue = 0x2f5576, dark = 0x343b40;
const R2 = F + 7.1, TOP = F + 7.7;             // roof slab, parapet
const f = wallFrame('front', ZF), r = wallFrame('back', -ZW), N = 12, W = 2 * U / N;

// Digits as flat strokes for the stand numbers.
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd' };
function digits(g, text, u, y, s, d, hex, bucket = 0) {
  const w = s * .5, t = s * .15, adv = w + s * .2; let x = u - (text.length * adv - s * .2) / 2;
  for (const ch of text) {
    const q = { a: [0, s - t, w, s], g: [0, s / 2 - t / 2, w, s / 2 + t / 2], d: [0, 0, w, t], f: [0, s / 2, t, s], b: [w - t, s / 2, w, s], e: [0, 0, t, s / 2], c: [w - t, 0, w, s / 2] };
    for (const k of SEG[ch]) panel(b, g, x + q[k][0], x + q[k][2], y + q[k][1], y + q[k][3], d + (k > 'd' ? .004 : 0), hex, bucket);
    x += adv;
  }
}
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });

// Body: plinth in basalt, two storeys, roof with parapet and lapped coping.
addBox(b, -U, U, 0, F, ZW, ZF, basalt);
addQuad(b, [-U, R2, ZF], [U, R2, ZF], [U, R2, ZW], [-U, R2, ZW], 0x7c7d78);
for (const [side, dist, half, cz] of [['front', ZF, U, 0], ['back', -ZW, U, 0], ['left', U, (ZF - ZW) / 2, (ZF + ZW) / 2], ['right', U, (ZF - ZW) / 2, (ZF + ZW) / 2]]) {
  const g = wallFrame(side, dist, 0, cz);
  bar(b, g, -half - .12, half + .12, R2 - .35, TOP, -.25, .12, white);
  bar(b, g, -half - .2, half + .2, TOP, TOP + .1, -.32, .2, 0x8a8c88);
  panel(b, g, -half, half, R2 - .62, R2 - .52, .125, blue);
  addQuad(b, g(half, R2, -.25), g(-half, R2, -.25), g(-half, TOP, -.25), g(half, TOP, -.25), shade(white, .8));
}
// One upper storey bay: ribbon window with sill, brick spandrel and rain marks.
function upper(g, u0, u1, { lit = .3, cols = 4, ac = false } = {}) {
  panel(b, g, u0, u1, F + 3.7, R2 - .35, 0, jitter(b, wall, .03));
  for (const y of [F + 4.05, F + 6.45]) panel(b, g, u0, u1, y, y + .025, .006, wallD);
  panel(b, g, u0 + .42, u1 - .42, F + 4.5, F + 6.2, .01, dark);
  const w = (u1 - u0 - .94) / cols;
  for (let i = 0; i < cols; i++) {
    const a = u0 + .47 + i * w, on = b.rng() < lit;
    panel(b, g, a + .03, a + w - .03, F + 4.55, F + 5.6, .02, jitter(b, on ? 0x8b9b9c : glass, .16), on ? GLOW : 0);
    panel(b, g, a + .03, a + w - .03, F + 5.66, F + 6.15, .02, jitter(b, glass, .2));
    if (i % 2) panel(b, g, a + w * .1, a + w * .9, F + 4.55, F + 5.6 - b.rng() * .5, .017, 0xb0aa9a);
  }
  bar(b, g, u0 + .34, u1 - .34, F + 4.38, F + 4.5, 0, .16, white);
  bar(b, g, u0 + .34, u1 - .34, F + 6.2, F + 6.3, 0, .2, white);
  for (const u of [u0 + .7, u1 - .8]) panel(b, g, u, u + .05, F + 3.85, F + 4.38, .008, shade(wall, .82));
  if (ac) { const u = u0 + 1.2; bar(b, g, u, u + .85, F + 3.78, F + 4.35, .02, .4, 0xaeb1ac); panel(b, g, u + .1, u + .55, F + 3.85, F + 4.28, .41, 0x5d6464); }
}
const shops = { 0: '약국', 1: '김밥', 2: '식당', 3: '매점', 8: '특산물', 9: '카페', 10: '분식', 11: '짐보관' };
const tone = [0x4f6b5c, 0x7d4a3c, 0x46617a, 0x8a7443];
for (let i = 0; i < N; i++) {
  const u0 = -U + i * W, u1 = u0 + W, mid = i > 3 && i < 8;
  if (!mid) upper(f, u0, u1); 
  // Ground floor: shop windows set between piers, doors in the middle bays.
  panel(b, f, u0, u1, F, F + 3.7, 0, wall);
  curtainWall(b, f, u0 + .4, u1 - .4, F + (mid ? .05 : .45), F + 2.6, { cols: mid ? 4 : 3, rows: 1, glass, frame, lit: mid ? .9 : .55, d: .04, bar: .06, depth: .08 });
  if (mid) {
    bar(b, f, u0 + .4, u1 - .4, F + 2.6, F + 3.25, .02, .1, 0x6b757a);
    for (const s of BOTH) bar(b, f, (u0 + u1) / 2 + s * .12 - .03, (u0 + u1) / 2 + s * .12 + .03, F + .9, F + 1.4, .12, .2, 0xb5b8b4);
  } else {
    const d = i % 2 ? u0 + 1.2 : u1 - 1.2;
    panel(b, f, d - .5, d + .5, F + .03, F + 2.25, .13, 0x7d9298, GLOW); for (const s of BOTH) bar(b, f, d + s * .52 - .04, d + s * .52 + .04, F, F + 2.3, .04, .17, frame);
    bar(b, f, d + .3, d + .34, F + .95, F + 1.35, .13, .19, 0xb5b8b4);
    bar(b, f, u0 + .3, u1 - .3, F + 2.65, F + 3.35, .02, .2, tone[i % 4]);
    signText(b, f, shops[i], (u0 + u1) / 2, F + 2.78, .44, { d: .215, hex: 0xe9e2cf, bucket: GLOW, gap: .28 });
    // A stand of goods or notices under each window.
    if (i % 2) for (let k = 0; k < 3; k++) { const x = u0 + 2.4 + k * .72; addBox(b, x - .3, x + .3, F, F + .5 + k * .1, ZF + .25, ZF + .7, [0x8a6f4a, 0x6b6f55, 0x85583f][k]); addBox(b, x - .26, x + .26, F + .5 + k * .1, F + .62 + k * .1, ZF + .28, ZF + .67, [0xb8742f, 0x95672e, 0xa79a5b][k]); }
  }
}
for (let i = 0; i <= N; i++) { const u = -U + i * W; bar(b, f, u - .24, u + .24, F, R2 - .35, 0, .26, white); }

// Middle block over the hall doors: taller face, tall glazing and the name.
const M = 2 * W, H = F + 9.1;
for (const s of BOTH) bar(b, f, s * (M - .35) - .35, s * (M - .35) + .35, F + 3.7, H, -3.2, .75, white);
panel(b, f, -M, M, F + 3.7, H - .3, .3, wallD);
bar(b, f, -M - .1, M + .1, H - .25, H, -3.3, .9, white);
addQuad(b, f(M, R2, -3.2), f(-M, R2, -3.2), f(-M, H, -3.2), f(M, H, -3.2), shade(white, .82));
curtainWall(b, f, -M + .8, M - .8, F + 3.95, F + 6.5, { cols: 14, rows: 2, glass, frame, lit: .3, d: .32, bar: .06, depth: .14 });
bar(b, f, -M + .7, M - .7, F + 6.75, H - .32, .3, .5, blue);
for (const s of BOTH) panel(b, f, s < 0 ? -M + .8 : -M + .8, M - .8, s < 0 ? F + 6.83 : H - .44, s < 0 ? F + 6.88 : H - .39, .505, 0xb9bcb4);
// The syllable taken off the sign has left its gap between the two words.
signText(b, f, '제주시', -5.05, F + 7.13, 1.18, { d: .54, hex: 0xefe9d8, bucket: GLOW, gap: .22 });
signText(b, f, '버스터미널', 3.2, F + 7.13, 1.18, { d: .54, hex: 0xefe9d8, bucket: GLOW, gap: .22 });

// Front walk: basalt slabs at floor level, steps down to the road, flat canopy.
const ZT = ZF + 2.4;
addBox(b, -U, U, 0, F - .04, ZF, ZT, basalt);
paving(b, -U + .05, U - .05, ZF + .05, ZT - .35, F, { size: 1.4, hex: 0x77777a, bed: false });
addBox(b, -U, U, F - .2, F + .01, ZT - .36, ZT + .03, 0x8c8a84);
addBox(b, -U + .3, U - .3, F, F + .02, ZT - .95, ZT - .65, 0xa08440);
const S0 = -10.4, S1 = 12.4;
for (let k = 0; k < 12; k++) addBox(b, S0, S1, 0, F - (k + 1) * .16, ZT + k * .28, ZT + (k + 1) * .28 + .02, shade(0x7f7e7a, k % 2 ? 1.05 : .95));
for (const x of [S0 + .1, (S0 + S1) / 2 - 6, (S0 + S1) / 2 + 6, S1 - .1]) handrail(b, [[x, F, ZT], [x, F - 1.92, ZT + 3.36]], { h: .9, rails: 2, step: 1.9 });
// Ramp beside the front walk, from the west corner down to the steps.
addBox(b, U - 1.6, U, 0, F, ZT, ZT + 1.6, 0x8a8882);
for (let k = 0; k < 9; k++) { const p = U - 1.6 - k * 1.93, q = p - 1.93, y = F - k * .2;
  addQuad(b, [q, y - .2, ZT + 1.6], [p, y, ZT + 1.6], [p, y, ZT], [q, y - .2, ZT], jitter(b, 0x8a8882, .04));
  addQuad(b, [q, 0, ZT + 1.6], [p, 0, ZT + 1.6], [p, y, ZT + 1.6], [q, y - .2, ZT + 1.6], jitter(b, 0x6a6966, .05)); }
handrail(b, [[U - .08, F, ZT], [U - .08, F, ZT + 1.52], [U - 1.6, F, ZT + 1.52], [12.6, F - 1.8, ZT + 1.52]], { h: .95, rails: 2, step: 2.2 });
handrail(b, [[U - 1.6, F, ZT - .1], [12.6, F, ZT - .1]], { h: .95, rails: 2, step: 2.4 });
slab(-U, U, F + 3.42, F + 3.72, ZF + .1, ZT + .35, white);
panel(b, wallFrame('front', ZT + .35), -U, U, F + 3.5, F + 3.6, .008, blue);
for (let i = 0; i < N; i++) { const x = -U + (i + .5) * W; slab(x - .7, x + .7, F + 3.36, F + 3.425, ZF + 1.6, ZF + 1.85, 0xffe9c6, GLOW); }
for (let i = 0; i <= N; i++) { const x = -U + .3 + i * (2 * U - .6) / N; addPolyFrustum(b, { cx: x, cz: ZT - .5, y0: F, y1: F + 3.42, r0: .17, r1: .17, sides: 10, hex: 0xaeb0aa, capTop: false }); addPolyFrustum(b, { cx: x, cz: ZT - .5, y0: F, y1: F + .3, r0: .25, r1: .22, sides: 10, hex: basalt }); }

// Rear wall: hall windows and doors to the stands, upper ribbon with units.
for (let i = 0; i < 14; i++) {
  const w = 2 * U / 14, u0 = -U + i * w, u1 = u0 + w, door = i % 3 === 1;
  upper(r, u0, u1, { cols: 3, lit: .2, ac: i % 4 === 2 });
  panel(b, r, u0, u1, F, F + 3.7, 0, wall);
  curtainWall(b, r, u0 + .35, u1 - .35, F + (door ? .04 : .85), F + 2.7, { cols: door ? 4 : 3, rows: 1, glass, frame, lit: .65, d: .03, bar: .06, depth: .08 });
  if (!door) { bar(b, r, u0 + .3, u1 - .3, F + .75, F + .86, .02, .14, white); // bench under the window
    for (let k = 0; k < 3; k++) bar(b, r, u0 + .6, u1 - .6, F + .42, F + .46, .42 + k * .16, .55 + k * .16, 0x4d6a80);
    for (const u of [u0 + .9, u1 - .95]) bar(b, r, u, u + .06, F, F + .42, .45, .86, dark); }
  else { bar(b, r, u0 + .35, u1 - .35, F + 2.72, F + 3.2, .02, .14, blue); signText(b, r, '승차장', (u0 + u1) / 2, F + 2.8, .32, { d: .15, bucket: GLOW, gap: .3 }); }
  bar(b, r, u0 - .2, u0 + .2, F, R2 - .35, 0, .22, white);
}
bar(b, r, U - .2, U + .02, F, R2 - .35, 0, .22, white);

// Stands: raised platform, steel canopy, number plates for 14 stands.
const YC = F + 3.75, dest = ['서귀포', '성산', '표선', '함덕', '한림', '대정', '애월', '남원', '김녕', '세화', '중문', '모슬포', '조천', '공항'];
addBox(b, -U, U, 0, F - .02, ZB, ZW, 0x84827c);
paving(b, -U + .02, U - .02, ZB + .45, ZW, F, { size: 2.1, hex: 0x918f88, bed: false });
addBox(b, -U, U, F - .2, F + .012, ZB, ZB + .3, 0xaaa79c); addBox(b, -U, U, F, F + .014, ZB + .5, ZB + .8, 0xa08440);
for (let i = 0; i < 14; i++) {
  const w = 2 * U / 14, x = U - (i + .5) * w, e = x - w / 2;
  { const z0 = ZB - .5, z1 = ZW + .02, y0 = YC + .14, y1 = YC + .7, hex = i % 2 ? 0x7f8d92 : 0x889599;
    addQuad(b, [e, y0, z0], [e + w, y0, z0], [e + w, y1, z1], [e, y1, z1], 0x9fa39f);
    addQuad(b, [e, y1 + .08, z1], [e + w, y1 + .08, z1], [e + w, y0 + .08, z0], [e, y0 + .08, z0], hex);
    for (let k = 1; k < 5; k++) addStrut(b, [e + k * w / 5, y0 + .1, z0], [e + k * w / 5, y1 + .1, z1], .035, 0x6d7a7f);
  }
  addStrut(b, [e + w / 2, YC + .05, ZB - .4], [e + w / 2, YC + .56, ZW], .09, white);
  addPolyFrustum(b, { cx: x, cz: ZB + 1.35, y0: F, y1: YC + .1, r0: .11, r1: .11, sides: 8, hex: white, capTop: false });
  addPolyFrustum(b, { cx: x, cz: ZB + 1.35, y0: F, y1: F + 1, r0: .125, r1: .125, sides: 8, hex: i % 2 ? 0xa08440 : 0x9b8040 });
  for (const s of BOTH) addStrut(b, [x, YC - .7, ZB + 1.35], [x + s * 1.2, YC + .06, ZB + 1.35], .045, white);
  slab(x - .6, x + .6, YC - .02, YC + .05, ZW - 3.2, ZW - 3, 0xffe9c6, GLOW);
  // Number plate hung from the edge beam, with the place served.
  const g = wallFrame('back', -ZB + .42), u = -x;
  addBox(b, x - 1.25, x + 1.25, YC - .78, YC - .12, ZB - .42, ZB - .3, blue, 0, { bottom: true });
  panel(b, g, u - 1.18, u - .52, YC - .72, YC - .18, .008, 0xd9d3bd, GLOW); digits(g, String(i + 1), u - .85, YC - .65, .4, .016, 0x27435c);
  signText(b, g, dest[i], u + .4, YC - .62, .34, { d: .012, bucket: GLOW, gap: .16 });
  if (i) { addPolyFrustum(b, { cx: e + w, cz: ZB + .16, y0: F, y1: F + .75, r0: .08, r1: .07, sides: 8, hex: 0x9b8040 }); }
  if (i % 3 === 0) { addBox(b, x + 1.3, x + 1.38, F + .5, F + 2.1, ZB + 2.4, ZB + 3.3, 0x5d686d); for (const s of BOTH) { panel(b, wallFrame(s > 0 ? 'right' : 'left', Math.abs(s * (x + 1.34) + .05), 0, ZB + 2.85), -.38, .38, F + .7, F + 2, 0, 0xc9c5b6);
    const k = wallFrame(s > 0 ? 'right' : 'left', Math.abs(s * (x + 1.34) + .05), 0, ZB + 2.85); panel(b, k, -.38, .38, F + 1.84, F + 2, .006, blue); for (let m = 0; m < 8; m++) panel(b, k, -.32, .32 - (m % 3) * .08, F + .8 + m * .12, F + .84 + m * .12, .006, 0x6c716f); } }
}
addBox(b, -U, U, YC + .02, YC + .3, ZB - .56, ZB - .44, white, 0, { bottom: true });
addStrut(b, [-U, YC + .08, ZB + 1.35], [U, YC + .08, ZB + 1.35], .08, white);
// Apron in the yard: concrete with the painted stand lines.
addBox(b, -U, U, 0, F - .15, ZB - 6.5, ZB, 0x716f6a);
for (let i = 0; i <= 14; i++) { const x = -U + i * 2 * U / 14; addBox(b, x - .07, x + .07, F - .17, F - .142, ZB - 6.4, ZB - .3, 0xb9b6a8); if (i < 14) addBox(b, x + .9, x + 2 * U / 14 - .9, F - .17, F - .03, ZB - .75, ZB - .55, 0x8f7a3f); }

// Ends of the building: windows, stair door, meter boxes, downpipes.
for (const side of ['left', 'right']) {
  const g = wallFrame(side, U, 0, (ZF + ZW) / 2), V = (ZF - ZW) / 2;
  panel(b, g, -V, V, F, F + 3.7, 0, wall); bar(b, g, -V, V, 0, F + .35, 0, .06, basalt);
  for (let i = 0; i < 4; i++) { const w = 2 * V / 4, u = -V + i * w; upper(g, u, u + w, { cols: 3, ac: i === 1 }); if (i !== 2) curtainWall(b, g, u + .7, u + w - .7, F + 1, F + 2.6, { cols: 3, rows: 1, glass, frame, lit: .3, d: .02, bar: .05, depth: .08 }); bar(b, g, u - .15, u + .15, F, R2 - .35, 0, .18, white); }
  bar(b, g, .6, 1.8, F, F + 2.25, .02, .08, 0x67737a); bar(b, g, .3, 2.1, F + 2.45, F + 2.55, 0, .9, white);
  const sx = side === 'left' ? -1 : 1, z = (ZF + ZW) / 2 - sx * 1.2;
  addBox(b, sx * U, sx * (U + 1.35), 0, F, z - 1, z + 1, 0x8a8882); for (let k = 0; k < 9; k++) addBox(b, sx * U, sx * (U + 1.35), 0, F - (k + 1) * .17, z + 1 + k * .28, z + 1.28 + k * .28, shade(0x86847e, k % 2 ? 1.05 : .95));
  handrail(b, [[sx * (U + 1.3), F, z - .95], [sx * (U + 1.3), F, z + 1], [sx * (U + 1.3), F - 1.53, z + 3.5]], { h: .95, rails: 2, step: 1.5 });
  for (const u of [-V + .5, V - .5]) bar(b, g, u, u + .1, F + .2, R2, .02, .12, 0x9a9b95);
}
// Roof: stair head, water tank, vents and ducts, seen from towers around.
addBox(b, 14, 19.5, R2, F + 9.6, 0, 4.5, wall); addBox(b, 13.8, 19.7, F + 9.6, F + 9.75, -.2, 4.7, 0x8a8c88); panel(b, wallFrame('left', -14, 0, 2.2), -.5, .5, R2 + .1, R2 + 2, .02, 0x616c72);
addPolyFrustum(b, { cx: -16, cz: 1, y0: R2 + .35, y1: R2 + 2.1, r0: 1.25, r1: 1.2, sides: 14, hex: 0x7d8f96 }); addBox(b, -17.4, -14.6, R2, R2 + .35, -.4, 2.4, 0x85857f);
for (const x of [-26, -22, -9, -6, 6, 9, 24, 27]) { addBox(b, x - .8, x + .8, R2, R2 + 1, 5.2, 6.4, 0x9a9d99); for (let y = .2; y < .9; y += .17) addBox(b, x - .82, x + .82, R2 + y, R2 + y + .06, 5.17, 6.43, 0x6f7675); }
for (const x of [-28, -12, 3, 22]) addPolyFrustum(b, { cx: x, cz: -1.5, y0: R2, y1: R2 + .8, r0: .22, r1: .3, sides: 8, hex: 0x8e918d });
for (let i = 1; i < 8; i++) addBox(b, -U + i * 7.85 - .03, -U + i * 7.85 + .03, R2, R2 + .02, ZW + .3, ZF - 3.3, 0x676863);
// Basalt planters with low evergreen shrubs, benches, bins, ticket posts.
let seed = 5;
for (const x of [-27, -20.5, -14.2]) {
  addBox(b, x - 2.1, x + 2.1, 0, F + .42, ZT + .03, ZT + 1.35, 0x4d4e51); addBox(b, x - 1.95, x + 1.95, F + .42, F + .46, ZT + .18, ZT + 1.2, 0x463c2f);
  for (let k = 0; k < 5; k++) addBlob(b, { x: x - 1.5 + k * .75, y: F + .66, z: ZT + .7 + (k % 2 ? .1 : -.1), rx: .5, ry: .36, rz: .45, midHex: k % 2 ? 0x3a4a32 : 0x445436, jit: .3, seed: seed += 7 });
}
for (const x of [-27, -14, 14, 27]) { for (let k = 0; k < 3; k++) slab(x - .9, x + .9, F + .42, F + .46, ZF + 1 + k * .16, ZF + 1.13 + k * .16, 0x7e5f43); for (const s of BOTH) addBox(b, x + s * .7 - .04, x + s * .7 + .04, F, F + .42, ZF + 1.02, ZF + 1.44, dark); addBox(b, x + 1.3, x + 1.7, F, F + .85, ZF + 1, ZF + 1.4, 0x5c6a62); }
await finishModel(b, id, { fine: 1, quantum: .002 });
