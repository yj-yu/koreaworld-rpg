// Yeosu Intercity and Express Bus Terminal, 268 Jwasuyeong-ro, opened in 1982.
// The aerial picture shows the lot with some twenty parked coaches and, along
// the main road, a long green-roofed building in three parts: a low west end, a
// taller middle block (mapped, 45 by 18 m) with a stair house, and a lower
// boarding hall with a pale roof edge and a blue canopy on the yard side.
// Heights come from shadow lengths; the facade itself is estimated.
import { BOTH, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, handrail, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1982), id = 'terminal-yeosu';
const G = 1, F = G + 1.95, L = -45.5, A = -32.5, B = 12.5, C = 40.5, R = 46, Z = 9;   // pivot ground, floor; west end, middle block, hall, east end
const pale = 0xc2bfb4, white = 0xcfccc2, grey = 0x858a8b, dark = 0x3c4347, glass = 0x47616c, green = 0x2f6d48, blue = 0x2f5f86, stone = 0x8d877c, conc = 0x9b978d;
const box = (x0, x1, y0, y1, z0, z1, hex) => addBox(b, x0, x1, y0, y1, z0, z1, hex, 0, { bottom: true });
const front = wallFrame('front', Z), back = wallFrame('back', Z);
const pane = (f, u0, u1, y0, y1, d = -.12) => panel(b, f, u0, u1, y0, y1, d, jitter(b, glass, .2));

// Raised floor on the falling site, with walks in front and behind.
box(L, R, 0, F, -Z, Z, stone);
box(-24, R - 1, 0, F - .02, Z, 12.4, conc); box(-31, C, 0, F - .02, -12.8, -Z, conc);
for (const [x0, x1, z] of [[-24, R - 1, 12.4], [-31, C, -12.8]]) addBox(b, x0, x1, F - .16, F + .01, z - .14, z + .14, 0xaca79b);

// Green waterproofed roof inside a parapet.
function top(x0, x1, y, h, hex, rim, z = Z) {
  addQuad(b, [x0, y, z], [x1, y, z], [x1, y, -z], [x0, y, -z], hex);
  for (const [a, c, p, q] of [[x0, x1, z - .3, z + .12], [x0, x1, -z - .12, -z + .3], [x0 - .06, x0 + .3, -z, z], [x1 - .3, x1 + .06, -z, z]]) addBox(b, a, c, y - .5, y + h, p, q, rim, 0, { bottom: true });
}
// A storey of windows: piers, sill band, sashes with a transom.
function storey(f, u0, u1, y0, y1, n, { sill = .95, head = .45, wall = pale } = {}) {
  const w = (u1 - u0) / n;
  panel(b, f, u0, u1, y0, y0 + sill, 0, wall); panel(b, f, u0, u1, y1 - head, y1, 0, wall);
  bar(b, f, u0, u1, y0 + sill - .1, y0 + sill, -.12, .07, white);
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w + .22, c = a + w - .44, m = (a + c) / 2;
    pane(f, a, m, y0 + sill, y1 - head); pane(f, m, c, y0 + sill, y1 - head);
    bar(b, f, m - .035, m + .035, y0 + sill, y1 - head, -.12, -.03, 0xaab0b0); bar(b, f, a, c, y1 - head - .62, y1 - head - .56, -.12, -.04, 0xaab0b0);
    bar(b, f, u0 + i * w - .22, u0 + i * w + .22, y0 + sill, y1 - head, -.13, .1, wall);
  }
  bar(b, f, u1 - .22, u1 + .0, y0 + sill, y1 - head, -.13, .1, wall);
}
// Street level: glass doors and shop fronts between tiled piers.
function shops(f, u0, u1, n, names = [], y1 = F + 3.1) {
  const w = (u1 - u0) / n;
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w, c = a + w;
    pane(f, a + .25, c - .25, F + .35, y1 - .75); panel(b, f, a + .25, c - .25, F, F + .35, -.1, dark);
    for (let k = 1; k < 4; k++) bar(b, f, a + .25 + (w - .5) * k / 4 - .035, a + .25 + (w - .5) * k / 4 + .035, F, y1 - .75, -.12, -.02, 0xa3a9a9);
    const t = names[i];
    if (t) { bar(b, f, a + .1, c - .1, y1 - .75, y1 + .02, -.1, .14, [0x6b4634, 0x47614f, 0x5a4a66, 0x7a5a30][i % 4]); signText(b, f, t, (a + c) / 2, y1 - .6, .46, { d: .16, hex: 0xe9e2d0 }); }
    else { panel(b, f, a, c, y1 - .75, y1, 0, white); panel(b, f, a + w * .3, c - w * .3, F + .95, F + 1.02, -.09, 0xaab0b0); }
    bar(b, f, a - .25, a + .25, F, y1, -.13, .12, jitter(b, 0xa89f90, .05));
  }
  bar(b, f, u1 - .25, u1, F, y1, -.13, .12, 0xa89f90);
}

// Middle block, three storeys.
const H1 = F + 4.1, H2 = H1 + 3.25, H3 = H2 + 3.25;
shops(front, A, B, 9, ['김밥', '분식', '', '', '', '편의점', '매점', '특산품', '커피']);
storey(front, A, B, H1, H2, 12); storey(front, A, B, H2, H3, 12);
shops(back, -B, -A, 9, ['', '', '', '', '', '', '화물', '분실물', '']);
storey(back, -B, -A, H1, H2, 9); storey(back, -B, -A, H2, H3, 9);
// Blue band over the street with the name, thin canopy below it.
bar(b, front, A, B, F + 3.1, H1 + .1, 0, .3, blue); bar(b, front, A, B, H1 + .1, H1 + .2, 0, .36, white);
signText(b, front, '여수종합버스터미널', -10, F + 3.25, .78, { d: .33, hex: 0xe9e6dc, gap: .2, w: .13 });
bar(b, back, -B, -A, F + 3.1, H1 + .05, 0, .2, blue); signText(b, back, '여수', 6, F + 3.25, .7, { d: .23, hex: 0xe9e6dc });
box(-24, B, F + 2.98, F + 3.12, Z, Z + 2.9, 0x9fb0b8); for (let i = 0; i < 7; i++) { const x = -23.4 + i * 5.9; addPolyFrustum(b, { cx: x, cz: Z + 2.7, y0: F - .3, y1: F + 3, r0: .09, r1: .09, sides: 6, hex: grey, capTop: false }); }
for (const [x, s] of [[A, 'left'], [B, 'right']]) { // end walls above the lower parts, a stair window each
  const f = wallFrame(s, Math.abs(x)), y0 = s === 'left' ? F + 7 : F + 4.6; panel(b, f, -Z, Z, y0, H3, 0, shade(pale, .97));
  for (const y of [H2]) bar(b, f, -Z, Z, y - .06, y + .06, 0, .05, white); for (const u of [-5, 0, 5]) { pane(f, u - .8, u + .8, H2 + 1, H2 + 2.5, .02); bar(b, f, u - .9, u + .9, H2 + .9, H2 + 1, 0, .1, white); }
}
top(A, B, H3, .75, green, white);
// Stair house, water tank, vents and the name in frame letters on the roof.
box(-11.5, -5, H3, H3 + 3, -1.5, 5.5, 0xb0ada3); box(-11.8, -4.7, H3 + 3, H3 + 3.2, -1.8, 5.8, 0x7c8583); panel(b, wallFrame('front', 5.5), -9.4, -8.4, H3 + .1, H3 + 2.1, .02, 0x5a6a70); pane(wallFrame('front', 5.5), -7.6, -6.2, H3 + 1, H3 + 2, .02);
addPolyFrustum(b, { cx: -1.5, cz: -4, y0: H3 + .5, y1: H3 + 2.5, r0: 1.15, r1: 1.15, sides: 12, hex: 0x9fa9a8 }); for (const s of BOTH) addBox(b, -2.6, -.4, H3, H3 + .5, -4 + s * .7 - .1, -4 + s * .7 + .1, grey);
for (let i = 0; i < 4; i++) box(-27 + i * 3.4, -25.2 + i * 3.4, H3 + .1, H3 + 1.35, -6.5, -5.5, 0xa5a9a5);
{ const f = wallFrame('front', 8.4), y = H3 + 1.1; for (const v of [y - .12, y + 1.75]) box(-30, -13.4, v, v + .09, 8.2, 8.3, grey); for (let i = 0; i < 8; i++) { const x = -29.8 + i * 2.32; addStrut(b, [x, H3, 8.2], [x, y + 1.8, 8.2], .045, grey); addStrut(b, [x, H3 + .1, 6.4], [x, y + 1.4, 8.2], .035, grey); }
  signText(b, f, '여수버스터미널', -21.7, y + .08, 1.55, { d: 0, hex: 0x2c5b84, gap: .3, w: .15 }); }

// Low west end, two storeys.
const W2 = F + 6.7; shops(front, L, A, 3, ['식당', '약국', '']); panel(b, front, L, A, F + 3.1, F + 3.45, 0, white); storey(front, L, A, F + 3.45, W2, 4);
{ const f = wallFrame('left', -L); storey(f, -Z, Z, F + 3.45, W2, 5); panel(b, f, -Z, Z, 0, F + 3.45, 0, shade(pale, .92)); storey(back, -A, -L, F + 3.45, W2, 4); panel(b, back, -A, -L, 0, F + 3.45, 0, shade(pale, .92)); bar(b, back, -A + 5, -A + 6.2, F - .1, F + 2.2, 0, .06, 0x5a6a70); }
top(L, A, W2, .6, green, white); for (const x of [-42, -38.6]) box(x, x + 1.8, W2 + .1, W2 + 1.2, -3, -2, 0xa5a9a5);

// Boarding hall: one tall storey, glass on both long sides, broad pale roof edge.
const E = F + 4.7;
shops(front, B, C, 6, ['', '', '', '매표소', '', ''], F + 3.5); panel(b, front, B, C, F + 3.5, E, 0, pale); bar(b, front, B, C, E - .75, E + .05, 0, .22, blue); signText(b, front, '타는 곳', 26.5, E - .62, .5, { d: .25, hex: 0xe9e6dc });
shops(back, -C, -B, 7, [], F + 3.5); panel(b, back, -C, -B, F + 3.5, E, 0, pale);
top(B, C, E, .55, 0x4b7659, 0xd0cdc3); for (let i = 1; i < 6; i++) addBox(b, B + i * 4.67 - .05, B + i * 4.67 + .05, E, E + .05, -8.6, 8.6, 0x5f8a6c);
for (const x of [18, 27, 35]) { addPolyFrustum(b, { cx: x, cz: -3, y0: E, y1: E + .8, r0: .45, r1: .45, sides: 8, hex: grey }); }
// Stair and toilet block at the east end with an open light well.
panel(b, wallFrame('right', R), -Z, Z, 0, F + 3.9, 0, white); panel(b, front, C, R, 0, F + 3.9, 0, white); panel(b, back, -R, -C, 0, F + 3.9, 0, white); top(C, R, F + 3.5, .4, 0x6e7a80, 0xd0cdc3);
bar(b, front, C + 1.6, C + 3.9, F - .02, F + 2.4, 0, .08, 0x55666d); signText(b, front, '화장실', C + 2.75, F + 2.65, .42, { d: .02, hex: 0x3c5a70 }); for (const z of [-5, 0, 5]) pane(wallFrame('right', R), -z - .9, -z + .9, F + 1.9, F + 2.9, .02); box(C + 1, C + 4.4, F + 3.5, F + 4.4, -5, -1, 0x8f9a9c);

// Blue canopy and bay numbers over the coach stands.
box(B - 14, C, F + 3.45, F + 3.6, -13.2, -Z, 0x41708f); for (let i = 0; i <= 14; i++) addBox(b, B - 14 + i * 3, B - 13.92 + i * 3, F + 3.6, F + 3.66, -13.2, -Z, 0x30566f);
bar(b, wallFrame('back', 13.2), -C, 14 - B, F + 3.2, F + 3.75, -.04, .08, blue);
['광주', '순천', '서울', '부산', '목포', '진주', '남해'].forEach((t, i) => signText(b, wallFrame('back', 13.2), t, -(4 + i * 5.2), F + 3.28, .36, { d: .1, hex: 0xe9e6dc }));
for (let i = 0; i < 9; i++) { const x = B - 13.7 + i * 5.2; if (x < C) addPolyFrustum(b, { cx: x, cz: -12.6, y0: F - .3, y1: F + 3.45, r0: .1, r1: .1, sides: 6, hex: white, capTop: false }); }
for (let i = 0; i < 8; i++) { const x = 1 + i * 4.8; addBox(b, x, x + 1.9, F + .38, F + .46, -10.4, -9.95, 0x5b7488); for (const k of [.2, 1.6]) addBox(b, x + k, x + k + .1, F, F + .38, -10.35, -10, grey); }

// Coaches: five nosed in at the stands, four parked in the yard.
function coach(x, z, y, dir, body, stripe) {
  const w = 1.25, l = 5.6, f = [wallFrame('right', w, x, z), wallFrame('left', w, x, z)], nose = wallFrame(dir > 0 ? 'front' : 'back', l, x, z), tail = wallFrame(dir > 0 ? 'back' : 'front', l, x, z);
  addBox(b, x - w, x + w, y + .42, y + 3.35, z - l, z + l, body, 0, { bottom: true }); addBox(b, x - .8, x + .8, y + 3.35, y + 3.55, z - 2, z + 1.4, shade(body, .9));
  for (const g of f) { panel(b, g, -l + .1, l - .15, y + 1.75, y + 2.9, .012, 0x2e3a41); panel(b, g, -l, l, y + .95, y + 1.35, .012, stripe); for (let k = -4; k < 5; k++) panel(b, g, k * 1.12 - .03, k * 1.12 + .03, y + 1.75, y + 2.9, .02, body); }
  panel(b, nose, -1.12, 1.12, y + 1.35, y + 3, .012, 0x2e3a41); panel(b, nose, -w, w, y + .85, y + 1.15, .012, stripe); panel(b, tail, -1, 1, y + 2, y + 2.9, .012, 0x2e3a41); panel(b, tail, -w, w, y + .95, y + 1.35, .012, stripe);
  for (const s of BOTH) { panel(b, nose, s * .95 - .2, s * .95 + .2, y + .6, y + .82, .015, 0xd9d6c8); panel(b, tail, s * 1 - .12, s * 1 + .12, y + 1.45, y + 1.9, .015, 0x8f2f28); for (const k of [-3.4, 3.5]) { const X = x + s * (w - .1), n = 8, p = (i, e) => [X + s * e, y + .5 + Math.sin(i / n * 2 * Math.PI) * .5, z + k + Math.cos(i / n * 2 * Math.PI) * .5]; for (let i = 0; i < n; i++) b.pushTri(0, [X + s * .12, y + .5, z + k], p(s > 0 ? i + 1 : i, .12), p(s > 0 ? i : i + 1, .12), 0x26282a); } }
}
const y0 = G - 32.25;   // sea level in the model
[[14.6, 33.55, 0xcdcac0, 0xa84a3a], [18.8, 33.8, 0xc7a24a, 0x6d5a34], [23, 34.0, 0xc7a24a, 0x6d5a34], [27.4, 34.3, 0xcdcac0, 0x3d6a8c], [31.8, 34.7, 0x35507a, 0xb9bfc4]].forEach(([x, y, c, s]) => coach(x, -19.4, y0 + y, 1, c, s));
[[-11.6, 34.75], [-8, 34.6], [-4.4, 34.45], [-.8, 34.45]].forEach(([x, y], i) => coach(x, -41, y0 + y, -1, 0xcfccc3, i % 3 ? 0xa84a3a : 0xb06a35));

// Steps from the pavement, rails and planters on the street side.
for (let i = 0; i < 11; i++) addBox(b, 5, 11, 0, F - (i + 1) * .165, 12.4 + i * .31, 12.71 + i * .31, shade(conc, i % 2 ? 1.05 : .96));
for (let i = 0; i < 2; i++) addBox(b, -20, -12, 0, F - (i + 1) * .16, 12.4 + i * .35, 12.75 + i * .35, shade(conc, i % 2 ? 1.05 : .96));
handrail(b, [[-11.6, F, 12.25], [4.8, F, 12.25]], { h: 1.05, step: 2.6, hex: grey, r: .03, rails: 2 }); handrail(b, [[11.2, F, 12.25], [R - 1.2, F, 12.25]], { h: 1.05, step: 2.6, hex: grey, r: .03, rails: 2 });
for (const x of [17, 26, 35]) { box(x, x + 4, F, F + .55, 11.1, 11.9, 0x8a8377); addBox(b, x + .1, x + 3.9, F + .55, F + .95, 11.2, 11.8, 0x4c5f3c); }
await finishModel(b, id, { quantum: .002, fine: .6 });
