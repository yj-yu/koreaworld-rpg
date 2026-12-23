// Cheongpyeongsa Hoejeonmun: three-bay gable gate with corridors, on stone terraces with central stairs,
// with the storeyed pavilion and the main hall court behind it on the same axis.
// +Z faces the approach. Bays, roof and corridors follow the published description, sizes are estimated.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 1557, emissive: [.8, .58, .3] });
const RED = '#8a3a2b', GREEN = '#3f6f5c', WHITEWASH = '#d8d0bf', STONE = '#a39c8f', TILE = '#4d5257', FLOOR = 1.05;
const X = [-5.1, -1.95, 1.95, 5.1], Z = [-1.75, 1.75], WX = [5.1, 7.95, 10.8, 13.65], WF = .55;

// terraces: gate court, middle step and approach walk
K.box(-17, 17, -.5, 0, -7, 4.6, '#988b75', 't');
K.face([-17, 4.6], [17, 4.6], 0, w => K.masonry(w, 4.4, { base: -4.4, course: .75, len: 1.9, hex: STONE }));
for (const s of [-1, 1]) K.face(s > 0 ? [17, 4.6] : [-17, -7], s > 0 ? [17, -7] : [-17, 4.6], 0, w => K.masonry(w, 4.4, { base: -4.4, course: 1.1, len: 3, hex: STONE }));
for (let i = 0; i < 18; i++) K.box(-17 + i * 34 / 18 + .02, -17 + (i + 1) * 34 / 18 - .02, -.02, .13, 4.05, 4.72, '#b2aa9c', 'nsewt', .92 + K.rng() * .16);
K.box(-17, 17, -3, -1.75, 4.6, 12.2, '#8f8a68', 't');
K.face([-17, 12.2], [17, 12.2], 0, w => K.masonry(w, 3.6, { base: -5.35, course: .9, len: 2.2, hex: '#99917f' }));
for (const s of [-1, 1]) K.face(s > 0 ? [17, 12.2] : [-17, 4.6], s > 0 ? [17, 4.6] : [-17, 12.2], 0, w => K.masonry(w, 3.6, { base: -5.35, course: 1.2, len: 3.2, hex: '#99917f' }));
for (let i = 0; i < 24; i++) if (Math.abs(i - 11.5) > 2) K.box(-17 + i * 34 / 24 + .03, -17 + (i + 1) * 34 / 24 - .03, -1.78, -1.6, 11.6, 12.32, '#aaa294', 'nsewt', .9 + K.rng() * .18);
K.steps(-1.9, 1.9, -1.75, .08, 4.6, 7.9, '#b0a899', { n: 10, cheek: .42, skirt: .5 });
K.steps(-1.9, 1.9, -3.9, -1.72, 12.2, 16.2, '#b0a899', { n: 12, cheek: .42, skirt: 1.2 });
K.box(-1.7, 1.7, -2, -1.68, 7.9, 12.2, '#aea697', 'ewt');
for (let i = 0; i < 6; i++) K.box(-1.55, 1.55, -1.7, -1.62, 8 + i * .7, 8.6 + i * .7, '#bdb5a6', 'nsewt', .9 + K.rng() * .2);

// dressed stone bases
const podium = (x0, x1, z0, z1, top) => {
  K.box(x0, x1, 0, top, z0, z1, '#a79f91', 't');
  for (const [a, c] of [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]]) K.face(a, c, 0, w => { K.masonry(w, top - .16, { course: .4, len: 1.7, hex: '#aaa294' }); K.box(-.06, w + .06, top - .16, top + .02, -.3, .1, '#b9b1a2', 'stb'); });
};
podium(-6.1, 6.1, -2.75, 2.75, FLOOR);
for (const s of [-1, 1]) podium(s > 0 ? 6.1 : -14.5, s > 0 ? 14.5 : -6.1, -2.3, 2.3, WF);
for (const s of [-1, 1]) K.in(0, 0, s * 2.75, s > 0 ? 0 : Math.PI, () => K.steps(-1.6, 1.6, 0, FLOOR, .08, 1.5, '#b5ad9f', { n: 5, cheek: .32 }));

const column = (x, z, y, top, r) => { K.cyl(x, z, y - .02, y + .2, r + .2, r + .13, 8, '#a29a8c'); K.cyl(x, z, y + .18, lerp(y, top, .4), r, r * 1.04, 9, RED, { cap: false }); K.cyl(x, z, lerp(y, top, .4), top, r * 1.04, r * .88, 9, RED, { cap: false, k: .96 }); };
const beamPainted = (a, c, y, h, w = .2) => { K.beam([a[0], y, a[1]], [c[0], y, c[1]], w, h, GREEN); const L = Math.hypot(c[0] - a[0], c[1] - a[1]), u = [(c[0] - a[0]) / L, (c[1] - a[1]) / L]; for (const e of [[a, 1], [c, -1]]) for (const [d, col] of [[.32, '#b2502f'], [.5, '#c9a04c'], [.68, '#30577e']]) { const p = t => [e[0][0] + u[0] * t * e[1], y, e[0][1] + u[1] * t * e[1]]; K.beam(p(d), p(d + .1), w + .02, h + .02, col); } };
const TOP = FLOOR + 3.3;
for (const x of X) for (const z of Z) column(x, z, FLOOR, TOP, .23);
for (const x of X.slice(1, 3)) column(x, 0, FLOOR, TOP + .5, .19);
for (const z of Z) for (let i = 0; i < 3; i++) { beamPainted([X[i], z], [X[i + 1], z], TOP - .22, .34); K.beam([X[i], TOP + .06, z], [X[i + 1], TOP + .06, z], .34, .13, '#a2442f'); K.beam([X[i], TOP + .62, z], [X[i + 1], TOP + .62, z], .16, .3, GREEN); K.q([X[i], TOP + .12, z], [X[i + 1], TOP + .12, z], [X[i + 1], TOP + .5, z], [X[i], TOP + .5, z], '#c8bfa9', .8); }
for (const z of Z) K.beam([-6.35, TOP + .88, z], [6.35, TOP + .88, z], .24, .24, '#4c7d68');
K.beam([-6.35, TOP + 2.02, 0], [6.35, TOP + 2.02, 0], .26, .26, '#4c7d68');
for (const x of X) { // brackets on the columns only, cross beam and king post
  for (const z of Z) { const s = Math.sign(z); K.box(x - .27, x + .27, TOP + .12, TOP + .3, z - .27, z + .27, '#b9562f', 'nsewb'); for (const [y, l] of [[.36, .62], [.56, .86]]) { K.beam([x - l / 1.4, TOP + y, z], [x + l / 1.4, TOP + y, z], .15, .17, '#4b8570', 1, true); K.beam([x, TOP + y, z], [x, TOP + y + .05, z + s * l], .15, .18, '#4b8570', 1, true); K.beam([x, TOP + y + .05, z + s * l], [x, TOP + y + .18, z + s * (l + .22)], .1, .12, '#c0a35b', 1, true); } }
  K.beam([x, TOP + .78, -2.1], [x, TOP + .78, 2.1], .28, .36, '#39654f'); K.box(x - .16, x + .16, TOP + .95, TOP + 1.9, -.22, .22, '#a2442f', 'nsew');
}
// guardian bays: walled on three sides, open to the passage
for (const s of [-1, 1]) {
  const a = s * 1.95, c = s * 5.1, x0 = Math.min(a, c), x1 = Math.max(a, c);
  for (const z of Z) { K.box(x0 + .2, x1 - .2, FLOOR, FLOOR + .75, z - .09, z + .09, '#a89f90', 'nst'); K.box(x0 + .2, x1 - .2, FLOOR + .75, TOP - .4, z - .07, z + .07, WHITEWASH, 'ns'); for (const y of [.8, 1.9]) K.box(x0 + .2, x1 - .2, FLOOR + y - .08, FLOOR + y + .08, z - .11, z + .11, RED, 'nstb'); K.box((a + c) / 2 - .07, (a + c) / 2 + .07, FLOOR + .8, TOP - .4, z - .1, z + .1, RED, 'nsew'); }
  K.box(c - .07, c + .07, FLOOR, TOP - .3, -1.55, 1.55, WHITEWASH, 'ew'); K.box(c - .1, c + .1, TOP - .3, TOP + .7, -1.6, 1.6, WHITEWASH, 'ew', .9);
  for (let i = 0; i < 5; i++) K.beam([a, FLOOR + .16 + i * .17, -1.6], [a, FLOOR + .16 + i * .17, 1.6], .05, .05, '#a34632');
  K.beam([a, FLOOR + 1.02, -1.6], [a, FLOOR + 1.02, 1.6], .12, .12, RED);
}
// red spear slats over the passage
K.beam([-1.95, TOP - .62, 0], [1.95, TOP - .62, 0], .14, .14, RED); K.beam([-1.95, TOP + .3, 0], [1.95, TOP + .3, 0], .14, .14, RED);
for (let i = 0; i < 13; i++) { const x = -1.7 + i * 3.4 / 12; K.beam([x, TOP - .85, 0], [x, TOP + .62, 0], .055, .055, '#a34632'); }
K.box(-1.7, 1.7, FLOOR, FLOOR + .03, -2.4, 2.4, '#8f7a5c', 't');
K.gable({ hx: 6.75, hz: 3.35, eave: TOP + .62, ridge: TOP + 2.75, upEnd: .3, sag: .2, pitch: .4, segs: 3, hex: TILE, rafters: .55, wall: '#c8bfa9', wallX: 5.12, plate: TOP + .7 });
// name board
K.in(0, TOP + .33, 1.98, 0, () => { K.box(-1.05, 1.05, -.36, .36, -.05, .06, '#7a3626', 'nsewtb'); K.q([-.93, -.27, .07], [.93, -.27, .07], [.93, .27, .07], [-.93, .27, .07], '#1c2226'); K.jitter = 0;
  const bars = { a: [[0, 0, 1, 0], [0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1], [.3, .32, .7, .32], [.3, .32, .3, .7], [.7, .32, .7, .7], [.3, .7, .7, .7]], b: [[.05, .1, .45, .1], [.25, 0, .25, 1], [.05, .3, .45, .3], [.05, .55, .45, .55], [0, .78, .5, .78], [.05, .3, .05, .55], [.45, .3, .45, .55], [.6, .15, 1, .15], [.8, 0, .8, .5], [.6, .4, 1, .4], [.55, .65, 1, .65], [.88, .55, .88, 1]], c: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0, .38, 0], [.62, 0, 1, 0], [0, .2, .38, .2], [.62, .2, 1, .2], [0, .4, .38, .4], [.62, .4, 1, .4], [.38, 0, .38, .4], [.62, 0, .62, .4]] };
  [bars.c, bars.b, bars.a].forEach((l, i) => l.forEach(([x0, y0, x1, y1]) => { const f = (x, y) => [-.56 + i * .56 - .19 + x * .38, .19 - y * .38], p = f(x0, y0), q = f(x1, y1), o = .017; K.q([Math.min(p[0], q[0]) - o, Math.min(p[1], q[1]) - o, .08], [Math.max(p[0], q[0]) + o, Math.min(p[1], q[1]) - o, .08], [Math.max(p[0], q[0]) + o, Math.max(p[1], q[1]) + o, .08], [Math.min(p[0], q[0]) - o, Math.max(p[1], q[1]) + o, .08], '#e6e0cd'); })); K.jitter = .07; });

// corridors on both sides
const WT = WF + 2.5;
for (const s of [-1, 1]) {
  for (const x of WX.slice(1)) for (const z of [-1.5, 1.5]) column(s * x, z, WF, WT, .17);
  for (let i = 0; i < 3; i++) {
    const x0 = Math.min(s * WX[i], s * WX[i + 1]), x1 = Math.max(s * WX[i], s * WX[i + 1]);
    for (const z of [-1.5, 1.5]) {
      beamPainted([x0, z], [x1, z], WT - .14, .26, .16); K.beam([x0, WT + .16, z], [x1, WT + .16, z], .2, .2, '#4c7d68');
      if (z > 0) { K.box(x0 + .1, x1 - .1, WF, WF + .8, z - .1, z + .1, '#a0978a', 'nst'); for (let r = 0; r < 2; r++) for (let j = 0; j < 6; j += 1 + (r + j) % 2) K.q([x0 + .14 + j * .43, WF + .05 + r * .37, z + .13], [x0 + .5 + j * .43, WF + .05 + r * .37, z + .13], [x0 + .5 + j * .43, WF + .37 + r * .37, z + .13], [x0 + .14 + j * .43, WF + .37 + r * .37, z + .13], '#b0a797'); K.box(x0 + .1, x1 - .1, WF + .8, WT - .27, z - .06, z + .06, WHITEWASH, 'ns'); K.box(x0 + .1, x1 - .1, WF + .78, WF + .94, z - .1, z + .1, RED, 'nstb');
        const c = (x0 + x1) / 2; K.box(c - .5, c + .5, WF + 1.2, WF + 1.95, z + .04, z + .12, '#6f3527', 'sewtb'); for (let j = 0; j < 5; j++) K.box(c - .42 + j * .2, c - .39 + j * .2, WF + 1.27, WF + 1.88, z + .12, z + .15, '#4b8570', 'sew'); }
      else { const c = (x0 + x1) / 2; K.box(x0 + .1, x1 - .1, WF, WF + .25, z - .09, z + .09, RED, 'nst'); for (const d of [-1, 1]) { K.box(c + d * .62 - .6, c + d * .62 + .6, WF + .25, WT - .27, z - .05, z + .05, '#7c3a2b', 'ns'); for (let j = 0; j < 4; j++) K.box(c + d * .62 - .5 + j * .32, c + d * .62 - .47 + j * .32, WF + .9, WT - .4, z - .1, z - .05, '#c7b793', 'new'); } for (const e of [x0 + .32, x1 - .32]) K.box(e - .24, e + .24, WF + .25, WT - .27, z - .05, z + .05, WHITEWASH, 'ns'); }
    }
  }
  const e = s * WX[3]; K.box(e - .07, e + .07, WF, WT + .2, -1.4, 1.4, WHITEWASH, 'ew'); K.box(e - .1, e + .1, WF, WF + .8, -1.4, 1.4, '#a0978a', 'ewt');
  K.in(s * 10.15, 0, 0, 0, () => K.gable({ hx: 4.5, hz: 2.55, eave: WT + .06, ridge: WT + 1.55, upEnd: .14, sag: .12, pitch: .5, segs: 2, hex: TILE, rafters: .75, wall: WHITEWASH, wallX: 3.52, plate: WT + .1, ridgeH: .26 }));
}
// eave lanterns, the only light at night, and the two old conifers beside the steps
for (const x of [-1.95, 1.95]) { K.beam([x * .86, TOP - .35, 2.2], [x * .86, TOP - .7, 2.2], .02, .02, '#333333'); K.box(x * .86 - .15, x * .86 + .15, TOP - .72, TOP - .68, 2.05, 2.35, '#5a3426', 'nsewtb'); for (const [a, c] of [[[-.13, .13], [.13, .13]], [[.13, .13], [.13, -.13]], [[.13, -.13], [-.13, -.13]], [[-.13, -.13], [-.13, .13]]]) K.glow([x * .86 + a[0], TOP - 1.12, 2.2 + a[1]], [x * .86 + c[0], TOP - 1.12, 2.2 + c[1]], [x * .86 + c[0], TOP - .72, 2.2 + c[1]], [x * .86 + a[0], TOP - .72, 2.2 + a[1]], '#f3cf8c'); }
for (const s of [-1, 1]) K.tree(s * 9.2, -1.75, 9.2, 8.5, 1.9, { pine: true, hex: '#3d5a3a' });
// halls uphill: storeyed pavilion over the central stair, then the main hall between two smaller ones
const GOLD = '#d8b277';
const ground = (x0, x1, z0, z1, y0, y1) => { K.box(x0, x1, y1 - .4, y1, z0, z1, '#988b75', 't'); for (const [a, c] of [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x0, z0], [x0, z1]]]) K.face(a, c, 0, w => { K.masonry(w, y1 - y0 - .16, { base: y0, course: .95, len: 2.8, hex: STONE }); K.box(-.05, w + .05, y1 - .16, y1 + .02, -.35, .1, '#b2aa9c', 'stb'); }); };
const bays = (hw, z, y, h, kinds, flip) => K.in(0, 0, 0, flip ? Math.PI : 0, () => { const n = kinds.length, cw = hw * 2 / n; for (let i = 0; i < n; i++) {
  const x0 = -hw + i * cw, x1 = x0 + cw, d = kinds[i]; K.q([x0, y, z], [x1, y, z], [x1, y + h, z], [x0, y + h, z], WHITEWASH, .95);
  if (d === 'd') { const g = [[x0 + .3, y + .55, z + .05], [x1 - .3, y + .55, z + .05], [x1 - .3, y + h - .55, z + .05], [x0 + .3, y + h - .55, z + .05]]; K.box(x0 + .24, x1 - .24, y, y + .55, z, z + .06, '#7c3a2b', 'st'); K.glow(...g, GOLD, .5); for (let j = 0; j <= 3; j++) { const x = lerp(x0 + .3, x1 - .3, j / 3); K.box(x - .04, x + .04, y + .55, y + h - .55, z + .05, z + .1, '#4b7a62', 's'); } for (const t of [.35, .7]) K.box(x0 + .3, x1 - .3, y + h * t, y + h * t + .05, z + .05, z + .11, '#4b7a62', 'st'); }
  if (d === 'p') { const m = 2; for (let j = 0; j < m; j++) { const a = lerp(x0 + .15, x1 - .15, j / m), c = lerp(x0 + .15, x1 - .15, (j + 1) / m); K.box(a + .03, c - .03, y + .35, y + h - .4, z, z + .07, '#7c3a2b', 'sew', .85 + K.rng() * .3); } }
  for (const t of [.02, h - .45]) K.box(x0, x1, y + t, y + t + .13, z, z + .09, RED, 'stb'); } });
const ends = (hw, hz, y, h) => { for (const s of [-1, 1]) { K.box(s * hw - .06, s * hw + .06, y, y + h, -hz, hz, WHITEWASH, 'ew'); for (const t of [.05, h * .5]) K.box(s * hw - .1, s * hw + .1, y + t, y + t + .14, -hz, hz, RED, 'ewtb'); } };
const heads = (xs, hz, y) => { for (const z of [-hz, hz]) { for (let i = 1; i < xs.length; i++) K.beam([xs[i - 1], y - .2, z], [xs[i], y - .2, z], .24, .34, GREEN); K.beam([xs[0] - .5, y + .1, z], [xs.at(-1) + .5, y + .1, z], .34, .14, '#a2442f'); K.beam([xs[0] - .6, y + .62, z], [xs.at(-1) + .6, y + .62, z], .26, .28, '#4c7d68'); K.box(xs[0], xs.at(-1), y + .16, y + .5, z - .06, z + .06, '#c8bfa9', 'ns', .8); for (const x of xs) { const s = Math.sign(z); K.beam([x, y + .3, z], [x, y + .4, z + s * .75], .16, .3, '#4b8570'); if (z > 0) K.beam([x - .55, y + .3, z + s * .08], [x + .55, y + .3, z + s * .08], .14, .18, '#4b8570'); } } };
K.in(3.4, 0, -27.6, 0, () => {
  ground(-15, 15, -4.6, 2.4, 1.5, 5.6); const X7 = [-13.2, -9.4, -5.6, -1.9, 1.9, 5.6, 9.4, 13.2], y = 5.95, h = 2.55, top = y + h;
  for (const x of X7) { K.cyl(x, 3.6, 1, 2.9, .34, .28, 6, '#a29a8c'); K.cyl(x, 3.6, 2.9, top, .21, .19, 8, RED, { cap: false }); K.cyl(x, -3.4, 5.6, top, .21, .19, 5, RED, { cap: false }); }
  K.box(-15, 15, -.5, 2.55, 2.4, 4.6, '#8f8a68', 't'); K.steps(-1.5, 1.5, 2.55, 5.6, 2.45, 6.2, '#b0a899', { n: 8, cheek: .3, skirt: 1.6 });
  K.box(-13.4, 13.4, y - .3, y, -3.6, 4.1, '#7b5a40', 'nsewtb'); bays(13.2, 3.6, y, h, 'pppdppp', false); bays(13.2, 3.4, y, h, 'mdmpmdm', true); ends(13.2, 3.4, y, h);
  heads(X7, 3.5, top); K.gable({ hx: 14.6, hz: 5.1, eave: top + .55, ridge: top + 3.2, upEnd: .3, sag: .2, pitch: .82, segs: 2, lo: true, hex: TILE, rafters: 1.25, wall: '#c8bfa9', wallX: 13.2, plate: top + .6 });
});
ground(-16, 26, -52.5, -39.4, 5.2, 11.2);
K.steps(2.9, 6.7, 7.2, 11.2, -39.4, -34.8, '#b0a899', { n: 10, cheek: .4, skirt: 1.6 });
const shrine = (x, hw, hz, h, n, big) => K.in(x, 11.2, -46.4, 0, () => {
  const y = big ? 1 : .55, xs = Array.from({ length: n + 1 }, (_, i) => -hw + i * 2 * hw / n), top = y + h; K.box(-hw - 1.2, hw + 1.2, -.2, y, -hz - 1.1, hz + 1.2, '#aaa294', 'nsewt'); K.box(-hw - 1.3, hw + 1.3, y - .17, y + .01, -hz - 1.2, hz + 1.3, '#b9b1a2', 'nsewtb'); K.steps(-1.2, 1.2, 0, y, hz + 1.25, hz + 1.3 + y * 1.4, '#b5ad9f', { cheek: .25 });
  for (const cx of xs) for (const z of [-hz, hz]) { K.cyl(cx, z, y, y + .18, .36, .29, 6, '#a29a8c', { cap: false }); K.cyl(cx, z, y + .17, top, .22, .19, z > 0 ? 8 : 5, RED, { cap: false }); }
  bays(hw, hz, y, h, 'd'.repeat(n), false); bays(hw, hz, y, h, 'm'.repeat(n), true); ends(hw, hz, y, h); heads(xs, hz, top);
  const o = { hx: hw + 1.7, hz: hz + 1.7, eave: top + .55, sag: .2, pitch: .78, segs: 2, lo: true, hex: TILE, rafters: 1.5 };
  if (big) { K.paljak({ ...o, ridge: top + 3.7, corner: .6 }); K.in(0, top + .32, hz + .5, 0, () => { K.box(-1, 1, -.36, .36, -.05, .06, '#7a3626', 'nsewtb'); K.box(-.88, .88, -.27, .27, .06, .08, '#1c2226', 's'); }); } else K.gable({ ...o, ridge: top + 2.5, upEnd: .25, wall: '#c8bfa9', wallX: hw, plate: top + .6 });
});
shrine(4.8, 6.6, 4, 3.5, 3, true); shrine(-9.3, 3.7, 2.6, 2.8, 3, false); shrine(19.2, 3.7, 2.6, 2.8, 3, false);
K.tree(-14, 5.2, -36, 7.5, 2, { hex: '#54713f' });
await K.save('chuncheon-cheongpyeongsa-hoejeonmun');
