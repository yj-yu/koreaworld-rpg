// Lake cable car, lower station on the Uiam lakeshore. The bent plan follows the map footprint, the lake front a photo.
// +Z faces the lake and the line: open boarding hall on a brick ground floor, terrace wing left, open frame wing right.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 361, emissive: [.74, .68, .54], rough: .48, metal: .12 });
const WHITE = '#e4e5e1', METAL = '#7e827c', DGREY = '#50555a', STEEL = '#b0b7ba', DARK = '#33393d', BRICK = '#92705f', WOOD = '#8a6350', GLASS = '#33424a';
const F = .4, B0 = 5.6, DECK = 7.3, W0 = 12.4, W1 = 13.9, HT = 18.2, X0 = -8, X1 = 12, ZE = 20.6;
// vertical ribbed metal cladding on a wall
const ribs = (a, c, y0, y1, hex = METAL, n = 1.1) => K.face(a, c, y0, w => { const m = Math.max(2, Math.round(w / n)); for (let i = 0; i < m; i++) K.q([w * i / m, 0, 0], [w * (i + 1) / m, 0, 0], [w * (i + 1) / m, y1 - y0, 0], [w * i / m, y1 - y0, 0], hex, i % 2 ? .93 : 1.05); });

// boarding hall: brick ground floor with narrow windows and thin wooden louvres, white band, open mouth under a flat roof
K.box(X0, X1, -4.5, F, 2, ZE, '#8a8378', 'sew');
K.face([X0, ZE], [X1, ZE], F, w => {
  K.windows(w, B0 - F, { cols: 9, rows: 1, hex: BRICK, winW: .42, sill: .2, head: .3, depth: .2, glass: GLASS, frame: DARK, lit: .35, mull: 0, bar: false, skip: (r, i) => i % 5 === 3 || i === 4 });
  for (let i = 0; i < 9; i++) K.q([0, .35 + i * .56, .07], [w, .35 + i * .56, .07], [w, .45 + i * .56, .07], [0, .45 + i * .56, .07], '#6d463b');
});
for (const [a, c] of [[[X0, 6], [X0, ZE]], [[X1, ZE], [X1, 2]]]) K.face(a, c, F, w => { K.q([0, 0, 0], [w, 0, 0], [w, B0 - F, 0], [0, B0 - F, 0], BRICK); for (let i = 0; i < 9; i++) K.q([0, .35 + i * .56, .05], [w, .35 + i * .56, .05], [w, .45 + i * .56, .05], [0, .45 + i * .56, .05], '#6d463b'); });
K.box(X0 - .2, X1 + .2, B0, DECK, -9, ZE + .3, WHITE, 'nsewb'); K.box(X0, X1, DECK - .02, DECK, -9, ZE, '#8f9291', 't');
for (const x of [X0 + .1, X1 - .9]) { K.box(x, x + .8, DECK, HT, ZE - .8, ZE, WHITE); K.box(x + .15, x + .65, DECK, HT, 12, 12.6, WHITE, 'nsew'); K.box(x + .15, x + .65, DECK, HT, 5, 5.6, WHITE, 'nsew'); }
for (const [a, c] of [[[X0, -8], [X0, 12]], [[X1, 12], [X1, -8]]]) { ribs(a, c, DECK, HT, DGREY, 1.6); ribs([c[0] - Math.sign(c[0]) * .1, c[1]], [a[0] - Math.sign(a[0]) * .1, a[1]], DECK, HT, '#3d4246', 3); }
ribs([X1, -8], [X0, -8], F, HT, METAL, 1.3); K.face([X0, -7.6], [X1, -7.6], DECK, w => K.q([0, 0, 0], [w, 0, 0], [w, HT - DECK, 0], [0, HT - DECK, 0], '#2c3134'));
{ // roof slab: deep grey fascia with a low fold in the middle, sheltering the mouth
  const e = 1.7, zf = ZE + 3, r = '#8b8d86', y = HT, L = X0 - e, R = X1 + e, C = (L + R) / 2;
  K.box(L, R, y, y + .3, -9, zf - .8, '#4a4e50', 'nsewb');
  for (const [a, c] of [[L, C], [C, R]]) { const ya = a === C ? y + 1.65 : y + 1.35, yc = c === C ? y + 1.65 : y + 1.35; K.q([a, y + .3, zf], [c, y + .3, zf], [c, yc, zf], [a, ya, zf], r, 1.1); K.q([c, y + .3, -9], [a, y + .3, -9], [a, ya, -9], [c, yc, -9], r); K.q([a, ya, zf], [c, yc, zf], [c, yc, -9], [a, ya, -9], '#a3a6a2'); K.q([a, y + .3, -9], [c, y + .3, -9], [c, y + .3, zf], [a, y + .3, zf], '#6b6e6b', .7); }
  K.q([R, y + .3, zf], [R, y + .3, -9], [R, y + 1.35, -9], [R, y + 1.35, zf], r); K.q([L, y + .3, -9], [L, y + .3, zf], [L, y + 1.35, zf], [L, y + 1.35, -9], r);
  for (let i = 0; i < 5; i++) K.glow([-5 + i * 3.4, y - .03, 13], [-3.4 + i * 3.4, y - .03, 13], [-3.4 + i * 3.4, y - .03, 13.35], [-5 + i * 3.4, y - .03, 13.35], '#fff1d0');
}
// drive gear, guide rails and platform rails inside the mouth
for (const x of [-1.1, 5.1]) { K.box(x - .3, x + .3, DECK + 5.2, DECK + 5.8, 2, ZE + 8, '#c9ced0', 'nsewtb'); for (const z of [6, 13]) K.box(x - .12, x + .12, DECK + 5.8, HT, z - .12, z + .12, STEEL, 'nsew'); }
K.cyl(2, 2.5, DECK + 4.9, DECK + 5.3, 3.1, 3.1, 14, '#59656b', { under: true });
K.rail([[X0 + 1, DECK, ZE - .2], [-3, DECK, ZE - .2]], 1.2, STEEL, { bars: 3, r: .03 }); K.rail([[7, DECK, ZE - .2], [X1 - 1, DECK, ZE - .2]], 1.2, STEEL, { bars: 3, r: .03 });

// right wing: white frame standing before a ribbed metal box, with the stair, the escalator and a slatted wooden screen
{
  const a = X1, c = 32, z0 = -11, z1 = 7.6, zb = 1.5;
  K.box(a, c + 3.4, -4, .1, z0, z1, '#8f8c84', 'nsewt'); ribs([a, zb], [c, zb], .1, W1 - .3); ribs([c + 3.4, z0], [a, z0], .1, W1 - .3, METAL, 1.6); ribs([c, z1 - 2.5], [c + 3.4, z1 - 2.5], .1, W1 - .3, DGREY); ribs([c + 3.4, z1 - 2.5], [c + 3.4, z0], .1, W1 - .3, DGREY, 1.6); K.face([c, zb], [c, z1 - 2.5], .1, w => K.q([0, 0, 0], [w, 0, 0], [w, W1 - .4, 0], [0, W1 - .4, 0], DGREY));
  K.box(a, c + 3.5, W1 - .3, W1, z0 - .1, zb + .6, '#a3a6a2', 'nsewt'); K.box(a, c, W0 - .1, W1 - .05, z1 - .5, z1, WHITE, 'nsewtb'); K.box(a, c, B0 + .4, DECK, zb, z1, WHITE, 'sewtb');
  for (const x of [21.4, c - .6]) K.box(x, x + .6, .1, W0, z1 - .6, z1, WHITE, 'nsew'); K.box(c - .6, c, W0 - .1, W1 - .05, zb, z1, WHITE, 'ewtb');
  K.rail([[a, DECK, z1 - .15], [c, DECK, z1 - .15]], 1.1, STEEL, { step: 2, bars: 3, r: .025 });
  for (const [y0, y1, zc, x0, x1] of [[.1, B0 + .5, 5.2, 26, 13.5], [DECK, W0 - .4, 3.6, 21, 12.6]]) { K.beam([x0, y0 + .2, zc], [x1, y1 + .1, zc], 1.5, .4, '#5c4a42', 1, true); for (const d of [-.72, .72]) { K.beam([x0, y0 + 1.15, zc + d], [x1, y1 + 1.05, zc + d], .06, .1, '#b34a3a'); K.beam([x0, y0 + .7, zc + d], [x1, y1 + .6, zc + d], .04, .5, '#3a4044'); } }
  for (let i = 0; i < 9; i++) K.box(22.2, c - .6, .35 + i * .42, .57 + i * .42, z1 - .42, z1 - .34, WOOD, 'ns', i % 2 ? .9 : 1.08); for (const x of [24.6, 28]) K.box(x - .06, x + .06, .1, 4.1, z1 - .5, z1 - .42, '#4b362c', 'nsew');
}
// left wing, turned to follow the shore road: glazed ground floor in the shade, white terrace band, cafe terrace, grey fascia
K.in(-18, 0, -5.5, .505, () => {
  const a = -13.5, c = 11.5, z0 = -12, z1 = 11, zt = 4.8;
  K.box(a, c, -4, F, z0, z1 + .4, '#8a8378', 'nsewt');
  K.face([a, zt + 1.4], [c, zt + 1.4], F, w => K.curtain(w, B0 - F, { cols: 13, rows: 2, glass: GLASS, frame: DARK, lit: .3 })); K.box(a, a + 8, F, B0, zt + 1.6, z1 - .4, '#a09a90', 'nsewt');
  ribs([a, z0], [a, zt + 1.4], F, W1 - .4); ribs([c, zt + 1.4], [c, z0], F, W1 - .4);
  K.face([c, z0], [a, z0], F, w => { K.curtain(w, 4.6, { cols: 13, rows: 1, glass: GLASS, frame: STEEL, lit: .35 }); }); ribs([c, z0], [a, z0], F + 4.6, W1 - .4, METAL, 1.4);
  for (const x of [-9, -3.5, 2, 7.5]) K.box(x - .25, x + .25, F, B0, z1 - 1.2, z1 - .7, WHITE, 'nsew');
  K.box(a - .3, c + .6, B0 + .3, DECK, z0 + 16, z1 + .5, WHITE, 'nsewb'); K.box(a - .3, c + .6, DECK - .02, DECK, zt, z1 + .5, '#a69a8a', 't');
  K.face([a, zt], [c, zt], DECK, w => K.curtain(w, W0 - DECK - .3, { cols: 13, rows: 1, glass: GLASS, frame: DARK, lit: .4 }));
  K.box(a - .3, c + .3, W0 - .3, W1 - .2, z0 - .2, zt + 3, METAL, 'nsewb', .95); K.box(a - .3, c + .3, W1 - .22, W1 - .2, z0 - .2, zt + 3, '#a3a6a2', 't');
  K.box(-8, 5, W1 - .2, W1 + 1.1, -9, -2, DGREY, 'nsewt'); for (let i = 0; i < 12; i++) K.q([a + .3 + i * 2.05, W0 - .25, zt + 3.02], [a + .36 + i * 2.05, W0 - .25, zt + 3.02], [a + .36 + i * 2.05, W1 - .25, zt + 3.02], [a + .3 + i * 2.05, W1 - .25, zt + 3.02], DGREY);
  K.rail([[a, DECK, z1 + .3], [c, DECK, z1 + .3]], 1.15, STEEL, { step: 2, bars: 3, r: .025 });
  for (let i = 0; i < 5; i++) { const x = -10.4 + i * 4, z = 9.3; K.cyl(x, z, DECK, DECK + 2.3, .04, .04, 4, STEEL, { cap: false }); K.cyl(x, z, DECK + 2.1, DECK + 2.65, 1.45, .05, 6, '#dfc77e', { cap: false, under: true }); K.box(x - .5, x + .5, DECK + .7, DECK + .76, z - .5, z + .5, WOOD); }
  // road side: entrance canopy, and the free-standing name on a low dark plinth
  K.box(-8, 6, 4.1, 4.45, z0 - 4, z0, WHITE, 'nsewtb'); for (const x of [-7.4, 5.4]) K.cyl(x, z0 - 3.5, -3, 4.1, .16, .16, 8, STEEL, { cap: false }); K.box(-8.4, 6.4, -4, F, z0 - 4.4, z0, '#a49d92', 'newt');
  K.in(-1, 0, z0 - 4.6, Math.PI, () => { K.box(-7, 7, -.9, .75, 0, .5, '#43484b', 'nsewt'); K.box(-7.2, 7.2, -.9, 3.2, -.12, 0, '#553f36', 'nsewt'); K.sign('춘천 삼악산 호수케이블카', 0, .8, 1.02, .28, '#f4f5f2', { glow: true, gap: .06 }); });
});
// first pylon on the bank: leaning tube with two struts and the white sheave head, then the line over the lake
{
  const T = 31, top = DECK + 5.9, xl = [-1.1, 5.1];
  K.box(.2, 3.8, -5, .5, T - 1.8, T + 1.8, '#a19b90', 'nsewt'); K.cyl(2, T, .4, top, .85, .62, 12, '#aab0b1'); for (const d of [-1, 1]) K.beam([2 + d * .3, 6.4, T - .3], [2 + d * 1.7, .3, T - 2.6], .5, .5, '#aab0b1');
  K.beam([-2.2, top - .2, T], [6.2, top - .2, T], .9, .8, WHITE, 1, true);
  for (const x of xl) { const s = Math.sign(x - 2); K.prism([[x - .5, T - 4.6], [x + .5, T - 4.6], [x + .5, T + 4.2], [x - .5, T + 4.2]], top + .1, top + .8, WHITE); K.q([x + s * .52, top - 1.5, T - 2], [x + s * .52, top - 1.5, T + 2], [x + s * .52, top + .1, T + 4], [x + s * .52, top + .1, T - 4], '#d9dcda'); for (let i = 0; i < 6; i++) K.box(x - .3, x + .3, top - .5, top - .05, T - 3.2 + i * 1.15, T - 2.5 + i * 1.15, '#2f363b', 'nsewb'); K.rail([[x, top + .8, T - 4.4], [x, top + .8, T + 4]], 1, WHITE, { bars: 2, step: 2.2, r: .04 }); }
  for (let i = 0; i < 9; i++) K.box(2.8, 3.1, 1 + i * 1.35, 1.06 + i * 1.35, T - .22, T + .22, DARK, 'nstb');
  // slatted safety screens either side of the pylon foot
  for (const x of [-2.4, 6.4]) for (let i = 0; i < 7; i++) K.box(x - .04, x + .04, -.6 + i * .42, -.35 + i * .42, T - 3, T + 3, '#6b4a3a', 'ew');
  const Y = z => z < T ? top - .6 : top - .6 + (z - T) * .075 - .00016 * (z - T) * (224 - z + T);
  for (const x of xl) { const zs = [ZE - 2, T, 50, 75, 105, 140, 175, 215, 255]; for (let i = 1; i < zs.length; i++) K.beam([x, Y(zs[i - 1]), zs[i - 1]], [x, Y(zs[i]), zs[i]], .07, .07, '#3a4146'); }
  const cabin = (x, y, z, hex) => K.in(x, y, z, 0, () => {
    K.beam([0, 0, 0], [0, -1.6, 0], .1, .14, STEEL); K.box(-.18, .18, -.12, .1, -.5, .5, DARK, 'nsewtb'); K.box(-.95, .95, -1.75, -1.6, -1.05, 1.05, hex, 'nsewt'); for (const z of [-.98, .98]) for (const x of [-.86, .86]) K.beam([x * .9, -3.95, z * .9], [x, -1.75, z], .16, .1, hex);
    const ring = (y, s) => [[-.8 * s, .95 * s], [.8 * s, .95 * s], [.98 * s, .7 * s], [.98 * s, -.7 * s], [.8 * s, -.95 * s], [-.8 * s, -.95 * s], [-.98 * s, -.7 * s], [-.98 * s, .7 * s]].map(p => [p[0], y, p[1]]);
    const L = [ring(-3.95, .86), ring(-3.05, 1), ring(-1.75, .96)]; for (let k = 0; k < 2; k++) for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, q = [L[k][i], L[k][j], L[k + 1][j], L[k + 1][i]]; if (!k) K.q(...q, '#23282b'); else K.q(...q, i % 4 === 1 ? '#3c464c' : '#272d31'); if (k) K.beam(L[1][i], L[2][i], .06, .06, hex); }
    K.q(L[0][0], L[0][1], L[0][4], L[0][5], '#5a6266', .7); K.q(L[0][1], L[0][2], L[0][3], L[0][4], '#5a6266', .7); K.q(L[0][5], L[0][6], L[0][7], L[0][0], '#5a6266', .7);
  });
  const C = [WHITE, WHITE, WHITE, '#b8442f']; let n = 0;
  for (const [x, zs] of [[xl[0], [14, 48, 92, 140, 190, 238]], [xl[1], [17, 70, 116, 166, 214]]]) for (const z of zs) cabin(x, z < T ? DECK + 4.75 : Y(z), z, C[n++ % 4]);
}
for (const [x, z, h] of [[-33, 14, 6.5], [-27, 18, 5.4], [17, 13, 4.2]]) K.tree(x, x > 0 ? 0 : -.9, z, h, h * .3, { hex: '#6d7a3c' });
await K.save('cablecar-chuncheon-samaksan');
