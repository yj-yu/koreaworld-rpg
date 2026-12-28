// Yeosu Intercity and Express Bus Terminal, 268 Jwasuyeong-ro, opened in 1982.
// The aerial picture shows the lot with some twenty parked coaches and, along
// the main road, a long green-roofed building in three parts: a low west end, a
// taller middle block (mapped, 45 by 18 m) with a stair house, and a lower
// boarding hall with a pale roof edge and a blue canopy on the yard side.
// Preserve the original mapped wings, yard, colours and roof equipment.
// Blender supplies the street face and both physical approaches. See
// scripts/blender/gen_hero_terminal_yeosu.py for references and estimates.
import { BOTH, addBox, addPolyFrustum, addQuad, bar, jitter, panel, shade, wallFrame } from './lib/honam-kit.mjs';
import { createLeveled } from './lib/leveled-kit.mjs';
import { writeYeosu } from './lib/yeosu-terminal.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const id = 'terminal-yeosu', model = createLeveled({seed:1982, flat:'all'});
model.everyDevice = true;
const {b,d} = model;
const G = 1, F = G + 1.95, L = -45.5, A = -32.5, B = 12.5, C = 40.5, R = 46, Z = 9;   // pivot ground, floor; west end, middle block, hall, east end
const pale = 0xc2bfb4, white = 0xcfccc2, grey = 0x858a8b, dark = 0x3c4347, glass = 0x47616c, green = 0x2f6d48, blue = 0x2f5f86, stone = 0x8d877c;
const box = (x0, x1, y0, y1, z0, z1, hex) => addBox(b, x0, x1, y0, y1, z0, z1, hex, 0, { bottom: true });
const front = wallFrame('front', Z), back = wallFrame('back', Z);
const pane = (f, u0, u1, y0, y1, d = -.12) => panel(b, f, u0, u1, y0, y1, d, jitter(b, glass, .2));

// Raised floor on the falling site, with walks in front and behind.
box(L, R, 0, F, -Z, Z, stone);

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
    bar(d, f, m - .035, m + .035, y0 + sill, y1 - head, -.12, -.03, 0xaab0b0); bar(d, f, a, c, y1 - head - .62, y1 - head - .56, -.12, -.04, 0xaab0b0);
    bar(b, f, u0 + i * w - .22, u0 + i * w + .22, y0 + sill, y1 - head, -.13, .1, wall);
  }
  bar(b, f, u1 - .22, u1 + .0, y0 + sill, y1 - head, -.13, .1, wall);
}
// Street level: rear glazing between tiled piers.
function shops(f, u0, u1, n, y1 = F + 3.1) {
  const w = (u1 - u0) / n;
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w, c = a + w;
    pane(f, a + .25, c - .25, F + .35, y1 - .75); panel(b, f, a + .25, c - .25, F, F + .35, -.1, dark);
    for (let k = 1; k < 4; k++) bar(d, f, a + .25 + (w - .5) * k / 4 - .035, a + .25 + (w - .5) * k / 4 + .035, F, y1 - .75, -.12, -.02, 0xa3a9a9);
    panel(b, f, a, c, y1 - .75, y1, 0, white); panel(b, f, a + w * .3, c - w * .3, F + .95, F + 1.02, -.09, 0xaab0b0);
    bar(b, f, a - .25, a + .25, F, y1, -.13, .12, jitter(b, 0xa89f90, .05));
  }
  bar(b, f, u1 - .25, u1, F, y1, -.13, .12, 0xa89f90);
}

// Middle block, three storeys.
const H1 = F + 4.1, H2 = H1 + 3.25, H3 = H2 + 3.25;
shops(back, -B, -A, 9);
storey(back, -B, -A, H1, H2, 9); storey(back, -B, -A, H2, H3, 9);
bar(b, back, -B, -A, F + 3.1, H1 + .05, 0, .2, blue);
// The photographed letters sit on the uppermost blue fascia.
signText(b, front, '여수종합버스터미널', 4.3, H3 - .48, 1.04,
  { d: .82, hex: 0x233642, gap: .31, w: .13 });
for (const [x, s] of [[A, 'left'], [B, 'right']]) { // end walls above the lower parts, a stair window each
  const f = wallFrame(s, Math.abs(x)), y0 = s === 'left' ? F + 7 : F + 4.6; panel(b, f, -Z, Z, y0, H3, 0, shade(pale, .97));
  for (const y of [H2]) bar(b, f, -Z, Z, y - .06, y + .06, 0, .05, white); for (const u of [-5, 0, 5]) { pane(f, u - .8, u + .8, H2 + 1, H2 + 2.5, .02); bar(b, f, u - .9, u + .9, H2 + .9, H2 + 1, 0, .1, white); }
}
top(A, B, H3, .75, green, white);
// Stair house, water tank, vents behind the upper fascia.
box(-11.5, -5, H3, H3 + 3, -1.5, 5.5, 0xe5e0c9); box(-11.8, -4.7, H3 + 3, H3 + 3.2, -1.8, 5.8, 0x82c7df); panel(b, wallFrame('front', 5.5), -9.4, -8.4, H3 + .1, H3 + 2.1, .02, 0x5a6a70); pane(wallFrame('front', 5.5), -7.6, -6.2, H3 + 1, H3 + 2, .02);
addPolyFrustum(b, { cx: -1.5, cz: -4, y0: H3 + .5, y1: H3 + 2.5, r0: 1.15, r1: 1.15, sides: 12, hex: 0x9fa9a8 }); for (const s of BOTH) addBox(b, -2.6, -.4, H3, H3 + .5, -4 + s * .7 - .1, -4 + s * .7 + .1, grey);
for (let i = 0; i < 4; i++) box(-27 + i * 3.4, -25.2 + i * 3.4, H3 + .1, H3 + 1.35, -6.5, -5.5, 0xa5a9a5);

// Low west end, two storeys.
const W2 = F + 6.7;
{ const f = wallFrame('left', -L); storey(f, -Z, Z, F + 3.45, W2, 5); panel(b, f, -Z, Z, F, F + 3.45, 0, shade(pale, .92)); storey(back, -A, -L, F + 3.45, W2, 4); panel(b, back, -A, -L, F, F + 3.45, 0, shade(pale, .92)); bar(b, back, -A + 5, -A + 6.2, F - .1, F + 2.2, 0, .06, 0x5a6a70); }
top(L, A, W2, .6, green, white); for (const x of [-42, -38.6]) box(x, x + 1.8, W2 + .1, W2 + 1.2, -3, -2, 0xa5a9a5);

// Boarding hall: one tall storey, glass on both long sides, broad pale roof edge.
const E = F + 4.7;
shops(back, -C, -B, 7, F + 3.5); panel(b, back, -C, -B, F + 3.5, E, 0, pale);
top(B, C, E, .55, 0x4b7659, 0xd0cdc3); for (let i = 1; i < 6; i++) addBox(b, B + i * 4.67 - .05, B + i * 4.67 + .05, E, E + .05, -8.6, 8.6, 0x5f8a6c);
for (const x of [18, 27, 35]) { addPolyFrustum(b, { cx: x, cz: -3, y0: E, y1: E + .8, r0: .45, r1: .45, sides: 8, hex: grey }); }
// Stair and toilet block at the east end with an open light well.
panel(b, wallFrame('right', R), -Z, Z, F, F + 3.9, 0, white); panel(b, front, C, R, F, F + 3.9, 0, white); panel(b, back, -R, -C, F, F + 3.9, 0, white); top(C, R, F + 3.5, .4, 0x6e7a80, 0xd0cdc3);
for (const z of [-5, 0, 5]) pane(wallFrame('right', R), -z - .9, -z + .9, F + 1.9, F + 2.9, .02); box(C + 1, C + 4.4, F + 3.5, F + 4.4, -5, -1, 0x8f9a9c);

// Blue canopy over the coach stands.
box(B - 14, C, F + 3.45, F + 3.6, -13.2, -Z, 0x41708f); for (let i = 0; i <= 14; i++) addBox(d, B - 14 + i * 3, B - 13.92 + i * 3, F + 3.6, F + 3.66, -13.2, -Z, 0x30566f);
bar(b, wallFrame('back', 13.2), -C, 14 - B, F + 3.2, F + 3.75, -.04, .08, blue);
for (let i = 0; i < 9; i++) { const x = B - 13.7 + i * 5.2; if (x < C) addPolyFrustum(b, { cx: x, cz: -12.6, y0: F - .3, y1: F + 3.45, r0: .1, r1: .1, sides: 6, hex: white, capTop: false }); }
for (let i = 0; i < 8; i++) { const x = 1 + i * 4.8; addBox(b, x, x + 1.9, F + .38, F + .46, -10.4, -9.95, 0x5b7488); for (const k of [.2, 1.6]) addBox(b, x + k, x + k + .1, F, F + .38, -10.35, -10, grey); }

// Coaches: five nosed in at the stands, four parked in the yard.
function coach(x, z, y, dir, body, stripe) {
  const w = 1.25, l = 5.6, f = [wallFrame('right', w, x, z), wallFrame('left', w, x, z)], nose = wallFrame(dir > 0 ? 'front' : 'back', l, x, z), tail = wallFrame(dir > 0 ? 'back' : 'front', l, x, z);
  addBox(b, x - w, x + w, y + .42, y + 3.35, z - l, z + l, body, 0, { bottom: true }); addBox(b, x - .8, x + .8, y + 3.35, y + 3.55, z - 2, z + 1.4, shade(body, .9));
  for (const g of f) { panel(b, g, -l + .1, l - .15, y + 1.75, y + 2.9, .012, 0x2e3a41); panel(b, g, -l, l, y + .95, y + 1.35, .012, stripe); for (let k = -4; k < 5; k++) panel(d, g, k * 1.12 - .03, k * 1.12 + .03, y + 1.75, y + 2.9, .02, body); }
  panel(b, nose, -1.12, 1.12, y + 1.35, y + 3, .012, 0x2e3a41); panel(b, nose, -w, w, y + .85, y + 1.15, .012, stripe); panel(b, tail, -1, 1, y + 2, y + 2.9, .012, 0x2e3a41); panel(b, tail, -w, w, y + .95, y + 1.35, .012, stripe);
  for (const s of BOTH) { panel(b, nose, s * .95 - .2, s * .95 + .2, y + .6, y + .82, .015, 0xd9d6c8); panel(b, tail, s * 1 - .12, s * 1 + .12, y + 1.45, y + 1.9, .015, 0x8f2f28); for (const k of [-3.4, 3.5]) { const X = x + s * (w - .1), n = 8, p = (i, e) => [X + s * e, y + .5 + Math.sin(i / n * 2 * Math.PI) * .5, z + k + Math.cos(i / n * 2 * Math.PI) * .5]; for (let i = 0; i < n; i++) b.pushTri(0, [X + s * .12, y + .5, z + k], p(s > 0 ? i + 1 : i, .12), p(s > 0 ? i : i + 1, .12), 0x26282a); } }
}
// Keep the nine existing positions. All tyres sit on the same local apron,
// including when the game swaps between the online and offline tiles.
const apron = 1.8;
const coaches = [[14.6, 0xcdcac0, 0xa84a3a], [18.8, 0xc7a24a, 0x6d5a34],
  [23, 0xc7a24a, 0x6d5a34], [27.4, 0xcdcac0, 0x3d6a8c], [31.8, 0x35507a, 0xb9bfc4]]
  .map(([x,body,stripe])=>[x,-19.4,1,body,stripe]);
for (const [i,x] of [-11.6,-8,-4.4,-.8].entries()) coaches.push([x,-41,-1,0xcfccc3,i%3?0xa84a3a:0xb06a35]);
for (const [x,z,dir,body,stripe] of coaches) coach(x,z,G+apron,dir,body,stripe);

await writeYeosu(model,id,{ground:G, floor:F-G, levels:[H3-G,W2-G,E-G],
  bounds:[L,A,B,C,R,Z], apron, coaches:coaches.map(([x,z])=>[x,z])});
