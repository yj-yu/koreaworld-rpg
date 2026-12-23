// Gangwon provincial office, Chuncheon: the 1957 main building, its rear wings, the east annex and the forecourt.
// +Z faces the forecourt. Lengths follow the mapped footprint, the elevation is estimated.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 1957, emissive: [.76, .66, .46] });
const STONE = '#c3bcae', PALE = '#d4cec1', BASE = '#908a80', DARK = '#4b4f50', PAVE = '#a7a197';
const W = 41.5, F = .9, FH = 3.9, H = FH * 3, ZF = 7.2, ZB = -8;
const wall = (a, c, o) => K.face(a, c, 0, w => {
  K.masonry(w, F + 4.5, { base: -4.5, course: .9, len: 2.4, hex: BASE, relief: .06 });
  K.windows(w, H, { base: F, rows: 3, hex: STONE, winW: .56, sill: .27, head: .16, depth: .34, frame: '#dfe0db', trim: PALE, lit: .26, ...o });
  for (let r = 1; r < 3; r++) K.box(0, w, F + r * FH - .1, F + r * FH + .1, 0, .1, PALE, 'stb');
  K.box(-.35, w + .35, F + H, F + H + .32, -.1, .55, PALE, 'stbew'); K.box(-.2, w + .2, F + H + .32, F + H + 1.15, -.3, .2, STONE, 'nstew');
});
// main bar, two halves either side of the raised entrance block
const C = 8.6;
wall([-W, ZF], [-C, ZF], { cols: 10 }); wall([C, ZF], [W, ZF], { cols: 10 });
wall([-W, ZB], [-W, ZF], { cols: 4 }); wall([W, ZF], [W, ZB], { cols: 4 });
wall([-20.7, ZB], [-33.7, ZB], { cols: 1, skip: () => true }); wall([28, ZB], [-20.7, ZB], { cols: 14, mull: 1, bar: false }); wall([-33.7, ZB], [-W, ZB], { cols: 2 });
K.box(-W, W, F + H + .2, F + H + .36, ZB, ZF, '#8a8c88', 't');
for (const [x0, x1, z0] of [[-33.7, -20.7, -29], [28, W, -26]]) {
  wall([x0, z0], [x0, ZB], { cols: 5, bar: false }); wall([x1, ZB], [x1, z0], { cols: 5, bar: false }); wall([x1, z0], [x0, z0], { cols: 4, bar: false });
  K.box(x0, x1, F + H + .2, F + H + .36, z0, ZB, '#85888a', 't');
}
// entrance block with full-height piers
const ZC = ZF + 1.5, TOP = F + H + 2.6;
for (const s of [-1, 1]) { K.box(s > 0 ? C - .01 : -C, s > 0 ? C : -C + .01, -3, TOP, ZF - 3, ZC, STONE, 'ew'); K.box(s * (C - .9) - .9, s * (C - .9) + .9, -2, TOP, ZC - .3, ZC + .02, STONE, 's'); }
K.face([-C + 1.8, ZC], [C - 1.8, ZC], 0, w => {
  const n = 5, cw = w / n;
  for (let i = 0; i < n; i++) {
    const a = i * cw + .5, c = (i + 1) * cw - .5;
    K.q([a, F, -.7], [c, F, -.7], [c, F + H + .3, -.7], [a, F + H + .3, -.7], DARK, .8);
    K.q([a, F + H + .3, 0], [c, F + H + .3, 0], [c, F + H + .3, -.7], [a, F + H + .3, -.7], STONE, .5);
    for (let r = 0; r < 3; r++) { const y0 = F + r * FH + (r ? 1.02 : .1), y1 = F + (r + 1) * FH - .35, m = (a + c) / 2; const g = [[a + .05, y0, -.64], [c - .05, y0, -.64], [c - .05, y1, -.64], [a + .05, y1, -.64]]; r === 0 || K.rng() < .5 ? K.glow(...g, '#c4a878', .6) : K.q(...g, '#33434d'); for (const x of [m, a + .05, c - .05]) K.box(x - .04, x + .04, y0, y1, -.64, -.55, '#dfe0db', 'sew'); K.box(a, c, y0 + (y1 - y0) * .66, y0 + (y1 - y0) * .66 + .07, -.64, -.56, '#dfe0db', 'stb'); if (r) K.box(a, c, y0 - 1, y0 - .02, -.66, -.42, PALE, 'st'); }
  }
  for (let i = 0; i <= n; i++) { const x = i * cw; K.box(x - .5, x + .5, F, F + H + .3, -.7, .12, PALE, 'sew'); K.box(x - .62, x + .62, F, F + .55, -.7, .22, BASE, 'sewt'); K.box(x - .62, x + .62, F + H - .1, F + H + .3, -.7, .22, PALE, 'sewb'); }
  K.box(-1.8, w + 1.8, -2, F, -.7, .3, BASE, 'st');
  K.box(-1.8, w + 1.8, F + H + .3, TOP, -.7, .05, STONE, 's'); K.box(-2.1, w + 2.1, TOP, TOP + .4, -.8, .6, PALE, 'nsewtb'); K.box(-2, w + 2, F + H + .3, F + H + .6, 0, .35, PALE, 'stbew');
  K.sign('강원특별자치도청', w / 2, F + H + .92, 1.25, .1, '#2c3f55', { gap: .28 });
});
K.box(-C, C, TOP - .4, TOP - .3, ZF - 4.5, ZC, '#8a8c88', 't'); K.box(-C, C, F + H, TOP, ZF - 4.6, ZF - 4.5, STONE, 'n');
// porch on square piers with a drive-under slab
for (const x of [-6.2, -2.1, 2.1, 6.2]) { K.box(x - .42, x + .42, -2, 3.95, ZC + 4.4, ZC + 5.25, PALE, 'nsew'); K.box(x - .56, x + .56, -2, .75, ZC + 4.26, ZC + 5.4, BASE, 'nsewt'); K.box(x - .54, x + .54, 3.6, 3.95, ZC + 4.28, ZC + 5.38, PALE, 'nsewb'); }
K.box(-7.4, 7.4, 3.95, 4.75, ZC + .1, ZC + 5.9, PALE, 'nsewtb'); K.box(-7.6, 7.6, 4.75, 4.95, ZC + .1, ZC + 6.1, '#dbd6ca', 'nsewtb');
for (let i = 0; i < 4; i++) K.glow([-5.2 + i * 2.9, 3.93, ZC + 2.4], [-3.6 + i * 2.9, 3.93, ZC + 2.4], [-3.6 + i * 2.9, 3.93, ZC + 2.8], [-5.2 + i * 2.9, 3.93, ZC + 2.8], '#fff0cf');
K.box(-7.4, 7.4, -3, F - .02, ZC, ZC + 2.3, PAVE, 'sewt'); K.steps(-6.9, 6.9, .05, F - .02, ZC + 2.3, ZC + 4.3, '#b4aea3', { n: 6, cheek: .5, skirt: 2 });
// set-back rooftop storey and plant
K.face([-19, 2.6], [19, 2.6], F + H, w => { K.windows(w, 3.3, { cols: 15, rows: 1, hex: '#b9b9b2', winW: .7, sill: .3, depth: .2, lit: .25 }); });
for (const [a, c, n] of [[[19, 2.6], [19, -5], 3], [[19, -5], [-19, -5], 13], [[-19, -5], [-19, 2.6], 3]]) K.face(a, c, F + H, w => K.windows(w, 3.3, { cols: n, rows: 1, hex: '#b9b9b2', winW: .6, bar: false, depth: .2 }));
K.box(-19.6, 19.6, F + H + 3.3, F + H + 3.65, -5.6, 3.2, '#a3a6a4', 'nsewtb');
for (const [x, z, s] of [[-30, -2, 1.5], [-26, -1, 1.1], [27, -2, 1.6], [33, -15, 1.4], [-27, -18, 1.5]]) { K.box(x - s, x + s, F + H + .3, F + H + 1.7, z - 1, z + 1, '#9ba0a0', 'nsewt'); for (let i = 0; i < 4; i++) K.box(x - s + .1, x + s - .1, F + H + .5 + i * .28, F + H + .6 + i * .28, z + 1, z + 1.06, '#6d7374', 'st'); }
K.cyl(-22, -3, F + H + .3, F + H + 9.2, .14, .05, 8, '#b6b9b8'); for (let i = 0; i < 4; i++) K.beam([-22.9, F + H + 5 + i, -3], [-21.1, F + H + 5 + i, -3], .05, .05, '#b6b9b8');
// east annex, four storeys, joined by a glazed link
{
  const A = 45.5, B = 83, z0 = -9, z1 = 4, h = 15.2, y = -.9, o = { rows: 4, base: y, hex: '#bcb8ae', trim: '#cfcbc0', winW: .8, sill: .34, head: .1, depth: .24, lit: .28, bar: false, frame: '#c9ccca' };
  for (const [a, c, n] of [[[A, z1], [B, z1], 11], [[B, z1], [B, z0], 3], [[B, z0], [A, z0], 11], [[A, z0], [A, z1], 3]]) K.face(a, c, 0, w => { K.windows(w, h, { ...o, cols: n, mull: 2 }); K.masonry(w, 4.4, { base: y - 4.4, course: .9, len: 2.6, hex: BASE }); K.box(-.2, w + .2, y + h, y + h + .9, -.3, .22, '#c9c5ba', 'nstbew'); });
  K.box(A, B, y + h, y + h + .2, z0, z1, '#85888a', 't'); K.box(A + 14, A + 20, y + h, y + h + 2.8, z0 + 2, z0 + 8, '#b0ada5', 'nsewt');
  K.face([W, 1.5], [A, 1.5], 0, w => K.curtain(w, 11, { base: 0, cols: 3, rows: 6 })); K.face([A, -5], [W, -5], 0, w => K.curtain(w, 11, { base: 0, cols: 3, rows: 6 })); K.box(W, A, 11, 11.3, -5.2, 1.7, PALE, 'nstb'); K.box(W, A, -4, 0, -5, 1.5, BASE, 'ns');
  K.box(A + 16, A + 22, 2.1, 2.4, z1, z1 + 2.6, PALE, 'nsewtb'); for (const x of [A + 16.3, A + 21.7]) K.cyl(x, z1 + 2.3, -5, 2.1, .13, .13, 8, '#9a9d9c', { cap: false }); K.box(A + 15.6, A + 22.4, -5.4, -.95, z1, z1 + 3, PAVE, 'sewt');
}
// forecourt: paved drive, round lawn, flag masts, hedges and a retained front edge with wide steps
const G = .02, X0 = -36, X1 = 31, Z1 = 31;
K.box(X0, X1, G - .3, G, ZF - .2, Z1, PAVE, 't');
for (const [a, c] of [[[X0, Z1], [-6, Z1]], [[6, Z1], [X1, Z1]], [[X0, ZF], [X0, Z1]], [[X1, Z1], [X1, ZF]]]) K.face(a, c, G, w => { K.masonry(w, 4.6, { base: -4.6, course: .65, len: 1.7, hex: '#99938a' }); K.box(0, w, 0, .5, -.32, .1, '#b3ada2', 'nstew'); });
K.steps(-6, 6, -3.4, G, Z1, Z1 + 6, '#b1ab9f', { n: 18, cheek: .5, skirt: 2.5 });
for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) K.box(-5.9 + i * .99, -4.97 + i * .99, G, G + .02, 26.6 + j * 1.08, 27.6 + j * 1.08, '#b7b1a5', 't', .9 + K.rng() * .2);
K.cyl(0, 21, G - .1, G + .32, 4.9, 4.9, 32, '#b3ada2', { cap: false }); K.cyl(0, 21, G + .1, G + .34, 4.65, 4.55, 32, '#5f7a42'); K.cyl(0, 21, G + .3, G + 1.1, 1.7, 1.4, 12, '#4c6a3a'); K.tree(0, G + .3, 21, 5.6, 1.7, { pine: true, hex: '#3f5f3b' });
for (const s of [-1, 1]) {
  const a = s > 0 ? 11 : -33, c = s > 0 ? 28.5 : -11;
  K.box(a, c, G, G + .22, 14.5, 28.5, '#b3ada2', 'nsew'); K.box(a + .2, c - .2, G, G + .24, 14.7, 28.3, '#64804a', 't');
  for (let x = a + 1; x < c - 1; x += 1.9) K.cyl(x, 27.4, G, G + 1.05, .85, .6, 7, K.rng() < .5 ? '#4f6d3b' : '#5a7943', { off: x });
  for (const [f, z, h] of [[.18, 20, 7], [.52, 17.6, 6], [.84, 21, 7.6]]) K.tree(lerp(a, c, f), G, z, h, h * .27, { pine: h > 6.5, hex: h > 6.5 ? '#42613c' : '#587640' });
  for (let i = 0; i < 3; i++) { const x = s * (13 + i * 1.7); K.cyl(x, 13, G, G + 9.2, .075, .04, 8, '#d3d6d6'); K.cyl(x, 13, G, G + .4, .3, .26, 8, PAVE); }
  for (const z of [12.6, 25]) { K.cyl(s * 8.4, z, G, G + 4, .09, .06, 8, DARK, { cap: false }); K.box(s * 8.4 - .22, s * 8.4 + .22, G + 4.4, G + 4.5, z - .22, z + .22, DARK, 'nsewtb'); for (const [p, q] of [[[-.17, .17], [.17, .17]], [[.17, .17], [.17, -.17]], [[.17, -.17], [-.17, -.17]], [[-.17, -.17], [-.17, .17]]]) K.glow([s * 8.4 + p[0], G + 4, z + p[1]], [s * 8.4 + q[0], G + 4, z + q[1]], [s * 8.4 + q[0], G + 4.4, z + q[1]], [s * 8.4 + p[0], G + 4.4, z + p[1]], '#ffe9bf'); }
}
await K.save('civic-gangwon-office');
