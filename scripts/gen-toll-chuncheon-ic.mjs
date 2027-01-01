// Chuncheon toll plaza at the end of the Jungang Expressway: full-width canopy over the mapped carriageways and the plaza office.
// The frame is the one the game's own toll gate uses (public/traffic-ext/toll-plazas.js), whose two booths stay on their islands below.
// Canopy and office plans follow the mapped footprints. Section, storeys, lane signals and signs are estimated.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 556, emissive: [.8, .8, .74], rough: .55, metal: .1 });
const WHITE = '#dfe3e2', GREY = '#9aa3a6', STEEL = '#b6bdbf', NAVY = '#27557f', GREEN = '#2f7a56', CON = '#b0aca1', CON_D = '#88847b', FRAME = '#596469', PANEL = '#d3d2c9', TAN = '#a98f74';
const X0 = -15.6, X1 = 24.9, Z = 9.1, LOW = 5.95, TOP = 7.7, SPAN = 10;
// flat roof: pale panels between louvred edge strips, deep fascia
const rise = () => 0;
for (let i = 0; i < SPAN * 2; i++) {
  const a = lerp(X0, X1, i / (SPAN * 2)), e = lerp(X0, X1, (i + 1) / (SPAN * 2)), ya = TOP + rise(a), ye = TOP + rise(e);
  K.q([a, ya, Z], [e, ye, Z], [e, ye, -Z], [a, ya, -Z], WHITE, i % 2 ? .94 : 1.03); K.q([a, LOW, -Z], [e, LOW, -Z], [e, LOW, Z], [a, LOW, Z], '#aeb4b3', i % 2 ? .52 : .58);
  for (const s of [-1, 1]) {
    const f = (y0, y1a, y1e, z, hex, k = 1) => { const q = [[a, y0, s * z], [e, y0, s * z], [e, y1e, s * z], [a, y1a, s * z]]; K.q(...(s > 0 ? q : q.reverse()), hex, k); };
    f(LOW, ya, ye, Z, WHITE, .98); f(LOW - .12, LOW + .16, LOW + .16, Z + .12, NAVY); K.q([a, LOW + .16, s * Z], [e, LOW + .16, s * Z], [e, LOW + .16, s * (Z + .12)], [a, LOW + .16, s * (Z + .12)], NAVY);
    K.beam([a, ya + .06, s * (Z - .05)], [e, ye + .06, s * (Z - .05)], .3, .16, GREY); K.box(a - .025, a + .025, LOW + .16, ya, s > 0 ? Z : -Z - .05, s > 0 ? Z + .05 : -Z, GREY, 'nsew');
  }
  if (i % 2 === 0) K.box(a - .05, a + .05, Math.min(ya, ye), ya + .14, -Z, Z, GREY, 'ewt');
}
for (const [x, s] of [[X0, -1], [X1, 1]]) { const y = TOP + rise(x); K.box(Math.min(x, x + s * .14), Math.max(x, x + s * .14), LOW - .1, y + .1, -Z, Z, NAVY, 'nsewtb'); }
// ceiling lights
for (const x of [-9.6, -6.8, -4, 4, 7.1, 10, 16.4, 19.4, 22.4]) for (const z of [-7.4, 7.4]) K.glow([x - .7, LOW - .015, z - .18], [x + .7, LOW - .015, z - .18], [x + .7, LOW - .015, z + .18], [x - .7, LOW - .015, z + .18], '#fbf7e6');

// islands in the mapped gaps between carriageways: kerbs, columns, noses, cushions
const isl = [[-12.05, 1.15], [.2, 2.4], [13.25, 1.8], [25.2, 1.1]];
for (const [x, w] of isl) {
  K.box(x - w, x + w, -1.2, .34, -16, 16, CON, 'nsewt'); for (let i = 0; i < 16; i++) for (const s of [-1, 1]) K.box(x + s * w - .02, x + s * w + .02, .02, .345, -16 + i * 2, -15 + i * 2, i % 2 ? '#d7b23e' : '#33383a', s > 0 ? 'e' : 'w');
  for (const z of [-7.2, 7.2]) { K.cyl(x, z, .3, LOW + .1, .34, .34, 12, WHITE, { cap: false }); K.cyl(x, z, .3, 1.35, .42, .42, 12, NAVY); K.cyl(x, z, LOW - .5, LOW, .38, .62, 12, GREY, { cap: false }); }
  for (const s of [-1, 1]) { const z = s * 14.6; K.cyl(x, z, .3, 1.35, .62, .62, 10, '#d8b23a'); for (const y of [.55, .95]) K.cyl(x, z, y, y + .16, .64, .64, 10, '#2f3335', { cap: false }); K.box(x - .5, x + .5, 1.35, 2.2, z - .04, z + .04, '#d8b23a', 'nsewt'); K.beam([x - .3, 1.45, z + s * .05], [x, 2.05, z + s * .05], .02, .12, '#2f3335'); K.beam([x + .3, 1.45, z + s * .05], [x, 2.05, z + s * .05], .02, .12, '#2f3335'); }
  // antenna mast and card pillar
  K.box(x - .22, x + .22, .34, 1.5, 5.6, 6.1, '#c8ccca', 'nsewt'); K.glow([x - .15, 1.05, 6.11], [x + .15, 1.05, 6.11], [x + .15, 1.35, 6.11], [x - .15, 1.35, 6.11], '#9fc7d6'); K.box(x - .07, x + .07, .34, 5.4, -10.05, -9.9, STEEL, 'nsew'); K.box(x - .5, x + .5, 5.1, 5.5, -10.4, -9.95, WHITE, 'nsewtb');
}
// median booth, larger than the two the game places
for (const [x, z] of [[.2, 0]]) {
  K.box(x - 1.2, x + 1.2, .34, 1.35, z - 2.6, z + 2.6, WHITE, 'nsew'); K.box(x - 1.14, x + 1.14, 1.35, 2.5, z - 2.54, z + 2.54, '#3d5662', 'nsew'); K.box(x - 1.45, x + 1.45, 2.5, 2.8, z - 2.9, z + 2.9, NAVY, 'nsewtb'); for (const a of [-1.17, 1.17]) for (const b of [-2.56, -.9, .9, 2.56]) K.box(x + a - .06, x + a + .06, 1.35, 2.5, z + b - .06, z + b + .06, WHITE, 'nsew'); K.glow([x - .8, 2.48, z - 1.8], [x + .8, 2.48, z - 1.8], [x + .8, 2.48, z + 1.8], [x - .8, 2.48, z + 1.8], '#fff0cf');
}
// lane signals and name on both fascias
for (const s of [-1, 1]) K.in(0, 0, 0, s > 0 ? 0 : Math.PI, () => {
  const lanes = [-8.8, -4.9, 5, 9, 17.4, 21.4].map(x => x * s).sort((a, b) => a - b), z = Z + .13;
  lanes.forEach((x, i) => {
    const open = x * s * s > 0 ? x > 0 : false, hi = i % 2 === 0; K.box(x - .62, x + .62, LOW + .28, LOW + 1.5, Z, z + .12, '#23282b', 'nsewtb'); const c = LOW + .89, y = z + .13;
    if (open) { const G = '#7fe0a0'; K.glow([x - .1, c - .02, y], [x + .1, c - .02, y], [x + .1, c + .42, y], [x - .1, c + .42, y], G); K.glow([x - .4, c, y], [x, c - .42, y], [x + .001, c - .42, y], [x + .4, c, y], G); }
    else for (const d of [-1, 1]) K.glow([x - .4 * d - .07, c - .4, y], [x - .4 * d + .07, c - .4, y], [x + .4 * d + .07, c + .4, y], [x + .4 * d - .07, c + .4, y], '#ff7a62');
    if (hi) { K.box(x + .85, x + 3.1, LOW + .4, LOW + 1.35, Z, z + .04, NAVY, 'nsewtb'); K.sign('전용', x + 1.98, LOW + .57, .62, z + .06, '#f3f5f1', { glow: true, gap: .2 }); }
  });
  K.in(1.1 * s, 0, 0, 0, () => { K.box(-3.1, 3.1, LOW + .3, LOW + 2.75, Z, Z + .3, GREEN, 'nsewtb'); K.box(-3.2, 3.2, LOW + .2, LOW + .3, Z, Z + .34, WHITE, 'nsewb'); K.sign('춘천', 0, LOW + .72, 1.6, Z + .32, '#f7faf5', { glow: true, gap: .26 }); });
});
// roof top: louvred strips along both long edges and two gutters across the pale panels
for (const z of [-7.6, 7.6]) { K.box(X0 + .4, X1 - .4, TOP + .05, TOP + .5, z - 1.2, z + 1.2, '#9fabb6', 'nsewt'); for (let i = 0; i < 26; i++) { const x = lerp(X0 + .8, X1 - .8, i / 25); K.box(x - .12, x + .12, TOP + .5, TOP + .62, z - 1.2, z + 1.2, '#75818d', 'nsewt'); } }
for (const x of [-.9, 4.4]) K.box(x - .45, x + .45, TOP + .1, TOP + .18, -6.4, 6.4, '#7f8a90', 'nsewt');

// plaza office east of the lanes, on ground that falls away
K.in(51.5, -1, -20.5, 0, () => {
  const a = -11.5, e = 11.5, n = -16, s = 16, F = 3.8, H = 8.1;
  K.box(a - 6, e + 1.4, -8, 0, n - 1.4, s + 1.4, CON_D, 'nsew'); K.box(a - 6, e + 1.4, -.1, 0, n - 1.4, s + 1.4, CON, 't');
  const wall = (p, q, cols, o = {}) => K.face(p, q, 0, w => { K.windows(w, H - .3, { base: .3, cols, rows: 2, hex: PANEL, winW: .7, sill: .3, head: .22, depth: .22, lit: .35, frame: '#e4e7e5', trim: '#e6e5de', ...o }); K.box(0, w, 0, .3, -.1, .08, CON_D, 'st'); K.box(0, w, F + .15, F + .5, 0, .1, TAN, 'stb'); K.box(-.2, w + .2, H, H + 1, -.3, .18, TAN, 'nstew'); K.box(-.28, w + .28, H + 1, H + 1.12, -.38, .26, '#e6e5de', 'nstew'); });
  // two wings around a small south court
  const plan = [[a, 11], [-.5, 11], [-.5, -1.5], [3.5, -1.5], [3.5, s], [e, s], [e, -12.5], [-.5, -12.5], [-.5, n], [a, n]], bays = [3, 3, 1, 4, 2, 7, 3, 1, 3];
  bays.forEach((c, i) => wall(plan[i], plan[i + 1], c)); wall([a, n], [a, -4], 3); wall([a, 4], [a, 11], 2);
  K.face([a - .6, -4], [a - .6, 4], 0, w => { K.curtain(w, H + .4, { cols: 5, rows: 5, lit: .4, tint: '#d2d0bd', frame: STEEL }); K.box(2.6, 5.4, .02, 2.7, .1, .35, STEEL, 'sewt'); for (const x of [2.75, 4.05]) K.box(x, x + 1.2, .1, 2.55, .35, .38, '#2f454f', 's'); });
  K.box(a - .7, a, 0, H + 1.5, -4.2, -4, WHITE, 'nsewt'); K.box(a - .7, a, 0, H + 1.5, 4, 4.2, WHITE, 'nsewt'); K.box(a - .7, a + 3, H + .4, H + 1.5, -4.2, 4.2, WHITE, 'nsewt'); K.box(a - 3.6, a - .6, 3, 3.3, -3, 3, WHITE, 'nsewtb'); for (const z of [-2.6, 2.6]) K.cyl(a - 3.3, z, 0, 3, .11, .11, 8, STEEL, { cap: false });
  K.face([a - .7, -4], [a - .7, 4], H + .5, w => K.sign('춘천영업소', w / 2, .12, .78, .04, NAVY, { gap: .25 }));
  K.prism(plan, H + .15, H + .3, '#c9cdc9', { sides: false });
  K.box(-9.8, -4.6, H + .3, H + .75, -14, 9, '#7d93a8', 'nsewt'); for (let i = 1; i < 9; i++) K.box(-9.8, -4.6, H + .75, H + .8, -14 + i * 2.55, -13.9 + i * 2.55, '#5f7388', 'nst');
  for (const [x, z] of [[2.5, -8], [8, -6], [7.5, 6]]) { K.box(x - 1.2, x + 1.2, H + .2, H + 1.4, z - .9, z + .9, '#a8aeac', 'nsewt'); K.cyl(x, z, H + 1.4, H + 1.55, .6, .6, 10, '#535b5e'); }
  K.cyl(-2.5, 9, H, H + 7, .16, .07, 8, STEEL); for (let i = 0; i < 3; i++) K.box(-3, -2, H + 3 + i * 1.3, H + 3.1 + i * 1.3, 8.9, 9.1, STEEL, 'nsewtb'); K.cyl(-1.9, 9, H + 4.4, H + 5.4, .35, .35, 8, WHITE);
  for (const z of [-12, -8.4, 8.6, 12.2]) { K.box(a - 5.4, a - 2.2, 0, .3, z - 1.4, z + 1.4, '#b8b2a6', 'nsew'); K.box(a - 5.3, a - 2.3, .2, .32, z - 1.3, z + 1.3, '#5d7a47', 't'); K.cyl(a - 3.8, z, .3, 1.2, .8, .6, 7, '#557340'); }
  for (let i = 0; i < 3; i++) K.cyl(a - 5, -2.4 + i * 2.4, 0, 8, .06, .035, 7, STEEL);
});
await K.save('toll-chuncheon-ic');
