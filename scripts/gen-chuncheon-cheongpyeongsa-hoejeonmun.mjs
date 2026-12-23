// Cheongpyeongsa Hoejeonmun: three-bay gable gate with corridors, on stone terraces with central stairs,
// with the pavilion, the corridor court and the main hall behind it on the same axis.
// +Z faces the approach. Bays, roof and corridors follow the published description, sizes are estimated.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';
import { Kit, C, stairs } from './regional-landmarks/gangwon/wonju-hanok.mjs';
import { lite } from './regional-landmarks/gangwon/hall-fronts.mjs';

const K = createKit({ seed: 1557, emissive: [.8, .58, .3] });
const RED = '#8a3a2b', GREEN = '#3f6f5c', WHITEWASH = '#d8d0bf', STONE = '#a39c8f', TILE = '#4d5257', FLOOR = 1.05;
const X = [-5.1, -1.95, 1.95, 5.1], Z = [-1.75, 1.75], WX = [5.1, 7.95, 10.8, 13.65], WF = .55;

// terraces: gate court, middle step and approach walk
K.box(-17, 17, -.5, 0, -7, 4.6, '#988b75', 't');
K.face([-17, 4.6], [17, 4.6], 0, w => K.masonry(w, 4.4, { base: -4.4, course: 1, len: 2.6, hex: STONE }));
for (const s of [-1, 1]) K.face(s > 0 ? [17, 4.6] : [-17, -7], s > 0 ? [17, -7] : [-17, 4.6], 0, w => K.masonry(w, 4.4, { base: -4.4, course: 1.4, len: 4, hex: STONE }));
for (let i = 0; i < 18; i++) K.box(-17 + i * 34 / 18 + .02, -17 + (i + 1) * 34 / 18 - .02, -.02, .13, 4.05, 4.72, '#b2aa9c', 'nsewt', .92 + K.rng() * .16);
K.box(-17, 17, -3, -1.75, 4.6, 12.2, '#8f8a68', 't');
K.face([-17, 12.2], [17, 12.2], 0, w => K.masonry(w, 3.6, { base: -5.35, course: 1.1, len: 2.8, hex: '#99917f' }));
for (const s of [-1, 1]) K.face(s > 0 ? [17, 12.2] : [-17, 4.6], s > 0 ? [17, 4.6] : [-17, 12.2], 0, w => K.masonry(w, 3.6, { base: -5.35, course: 1.5, len: 4, hex: '#99917f' }));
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
  for (const z of Z) { K.box(x0 + .2, x1 - .2, FLOOR + .1, TOP - .4, z - .07, z + .07, '#dcb95e', 'ns'); for (const y of [.12, 2.82]) K.box(x0 + .2, x1 - .2, FLOOR + y - .1, FLOOR + y + .1, z - .11, z + .11, RED, 'nstb'); }
  K.box(c - .07, c + .07, FLOOR, TOP - .3, -1.55, 1.55, '#dcb95e', 'ew'); K.box(c - .1, c + .1, TOP - .3, TOP + .7, -1.6, 1.6, WHITEWASH, 'ew', .9);
  for (let i = 0; i < 5; i++) K.beam([a, FLOOR + .16 + i * .17, -1.6], [a, FLOOR + .16 + i * .17, 1.6], .05, .05, '#a34632');
  K.beam([a, FLOOR + 1.02, -1.6], [a, FLOOR + 1.02, 1.6], .12, .12, RED);
}
// red spear slats over the passage
K.beam([-1.95, TOP - .62, 0], [1.95, TOP - .62, 0], .14, .14, RED); K.beam([-1.95, TOP + .3, 0], [1.95, TOP + .3, 0], .14, .14, RED);
for (let i = 0; i < 13; i++) { const x = -1.7 + i * 3.4 / 12; K.beam([x, TOP - .85, 0], [x, TOP + .62, 0], .055, .055, '#a34632'); }
K.box(-1.7, 1.7, FLOOR, FLOOR + .03, -2.4, 2.4, '#8f7a5c', 't');
K.gable({ hx: 6.75, hz: 3.35, eave: TOP + .62, ridge: TOP + 2.75, upEnd: .3, sag: .2, pitch: .6, segs: 2, hex: TILE, rafters: 1.1, wall: '#c8bfa9', wallX: 5.12, plate: TOP + .7 });
// name board
K.in(0, TOP + .33, 1.98, 0, () => { K.box(-1.05, 1.05, -.36, .36, -.05, .06, '#7a3626', 'nsewtb'); K.q([-.93, -.27, .07], [.93, -.27, .07], [.93, .27, .07], [-.93, .27, .07], '#1c2226'); K.jitter = 0;
  const bars = { a: [[0, 0, 1, 0], [0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1], [.3, .32, .7, .32], [.3, .32, .3, .7], [.7, .32, .7, .7], [.3, .7, .7, .7]], b: [[.05, .1, .45, .1], [.25, 0, .25, 1], [.05, .3, .45, .3], [.05, .55, .45, .55], [0, .78, .5, .78], [.05, .3, .05, .55], [.45, .3, .45, .55], [.6, .15, 1, .15], [.8, 0, .8, .5], [.6, .4, 1, .4], [.55, .65, 1, .65], [.88, .55, .88, 1]], c: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0, .38, 0], [.62, 0, 1, 0], [0, .2, .38, .2], [.62, .2, 1, .2], [0, .4, .38, .4], [.62, .4, 1, .4], [.38, 0, .38, .4], [.62, 0, .62, .4]] };
  [bars.c, bars.b, bars.a].forEach((l, i) => l.forEach(([x0, y0, x1, y1]) => { const f = (x, y) => [-.56 + i * .56 - .19 + x * .38, .19 - y * .38], p = f(x0, y0), q = f(x1, y1), o = .017; K.q([Math.min(p[0], q[0]) - o, Math.min(p[1], q[1]) - o, .08], [Math.max(p[0], q[0]) + o, Math.min(p[1], q[1]) - o, .08], [Math.max(p[0], q[0]) + o, Math.max(p[1], q[1]) + o, .08], [Math.min(p[0], q[0]) - o, Math.max(p[1], q[1]) + o, .08], '#e6e0cd'); })); K.jitter = .07; });

// eave lanterns, the only light at night, and the old tree beside the steps
for (const x of [-1.95, 1.95]) { K.beam([x * .86, TOP - .35, 2.2], [x * .86, TOP - .7, 2.2], .02, .02, '#333333'); K.box(x * .86 - .15, x * .86 + .15, TOP - .72, TOP - .68, 2.05, 2.35, '#5a3426', 'nsewtb'); for (const [a, c] of [[[-.13, .13], [.13, .13]], [[.13, .13], [.13, -.13]], [[.13, -.13], [-.13, -.13]], [[-.13, -.13], [-.13, .13]]]) K.glow([x * .86 + a[0], TOP - 1.12, 2.2 + a[1]], [x * .86 + c[0], TOP - 1.12, 2.2 + c[1]], [x * .86 + c[0], TOP - .72, 2.2 + c[1]], [x * .86 + a[0], TOP - .72, 2.2 + a[1]], '#f3cf8c'); }
K.tree(-11, -1.75, 9.2, 7.5, 2.6, { hex: '#54713f' });
// Halls uphill, laid out on the roof plan: a pavilion with a covered walk behind it, the open corridor of the court,
// a hall on either side of the court and the broad main hall at its head.
const k = new Kit({ seed: 973 }); k.b = K.b;
const O = { lod: 2, post: '#8f3a28', beam: '#2c6a5c', rafterCol: C.red, tip: C.greenHi, gable: '#d3c9b4', kind: 'matbae', stones: 2.6, lift: 0.3 }, WD = { wood: '#2f5f4e', panel: '#b98a4a', leaf: '#6a4a3c' };
for (const s of [1, -1]) lite(k.at(s * 10.3, 0, 0, 0), { ...O, stones: 0, bx: [2.9, 2.9, 2.9], bz: [3], base: 0.55, colH: 2.4, podiumOut: 0.7, over: 1.05, overEnd: 0.5, rise: 1.6, pitch: 1, rafters: 1.4 }, { s: 'w', n: 'd', e: '-', w: '-' }, { ...WD, panel: '#d9b45c' });
lite(k.at(0, -13, 0, 0.2), { ...O, bx: [4.1, 4.1, 4.2, 4.2, 4.2, 4.1, 4.1].map(v => v * 0.98), bz: [2.6, 2.6], base: 2, colH: 2.8, podiumOut: 0.6, over: 1.3, overEnd: 1.1, rise: 2.6, pitch: 1.2, rafters: 2.2, steps: [{ side: 's', w: 3 }] }, { s: 'wwwowww', n: 'dddoddd', e: '-', w: '-' }, WD);
lite(k.at(0.2, -19.6, Math.PI / 2, 1.9), { ...O, stones: 0, bx: [3.2, 3.2], bz: [4], base: 0.9, colH: 2.7, podiumOut: 0.4, over: 1.2, overEnd: 0.4, rise: 1.9, pitch: 1.2, buried: true, deep: 3 }, { s: 'o', n: 'o', e: 'o', w: 'o' });
lite(k.at(2, -26.7, 0, 3.4), { ...O, bx: Array(9).fill(3.65), bz: [4.9], base: 1.5, colH: 2.8, podiumOut: 0.7, over: 1.3, overEnd: 1.1, rise: 2.5, pitch: 1.5, rafters: 2.4 }, { s: 'o', n: 'o', e: 'o', w: 'o' });
stairs(k.at(0.2, -23.3), 3, 4.9, { y0: 2.8, rise: 0.26, cheek: false });
for (const i of [0, 1, 2, 3, 5, 6, 7, 8]) k.box(2 - 16.4 + i * 3.65 + 0.2, 2 - 16.4 + (i + 1) * 3.65 - 0.2, 4.95, 5.95, -24.42, -24.28, '#9a4330', { skip: 'b' });
for (const [x, r] of [[-11.2, 1], [14.9, -1]]) lite(k.at(x, -35.2, r * Math.PI / 2, 5.6), { ...O, bx: [3.4, 3.6, 3.4], bz: [3.1, 3.1], base: 1.3, colH: 3, podiumOut: 1, over: 1.5, overEnd: 1.1, rise: 2.9, pitch: 0.95, rafters: 1.1, steps: [{ side: 's', w: 1.6 }] }, { s: 'd', n: '-', e: '-', w: '-' }, { ...WD, glow: 1 });
{ const f = k.at(2.3, -46.6, 0, 7.6);
  lite(f, { ...O, bx: [4.4, 4.7, 4.9, 4.7, 4.4], bz: [3.5, 3.6, 3.5], base: 2.4, colH: 3.7, podiumOut: 1.3, over: 1.8, overEnd: 1.4, rise: 4.4, pitch: 1.15, rafters: 1.6, steps: [{ side: 's', w: 3.4 }] }, { s: 'd', n: '-', e: '-', w: '-' }, { ...WD, glow: 2, bars: true });
  for (let i = 0; i < 17; i++) { const x = -11.5 + i * 23 / 16; f.box(x - 0.24, x + 0.24, 6.1, 6.42, 5.35, 5.85, i % 2 ? C.greenHi : '#3a5f8a', { skip: 'ntb', low: 0.7 }); f.poly([[x - 0.12, 5.8, 5.42], [x + 0.12, 5.8, 5.42], [x + 0.2, 6.12, 5.7], [x - 0.2, 6.12, 5.7]], C.red); }
  f.box(-1.2, 1.2, 5.35, 6.15, 5.86, 5.96, '#191b1d', { skip: 'n' }); }
await K.save('chuncheon-cheongpyeongsa-hoejeonmun');
