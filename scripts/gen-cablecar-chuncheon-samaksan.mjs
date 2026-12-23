// Lake cable car, lower station on the Uiam lakeshore. The bent plan follows the map footprint.
// +Z faces the lake and the line; storeys, roof form, tower and cabins are estimated.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 361, emissive: [.74, .68, .54], rough: .48, metal: .12 });
const WHITE = '#dadcd8', GREY = '#8c9498', STONE = '#8a8378', STEEL = '#b0b7ba', DARK = '#434b50', WOOD = '#9a7350';
const F = .7, S1 = 5.6, DECK = 10.2;
const box = (x0, x1, z0, z1, y0, y1, f) => { f([x0, z1], [x1, z1], y0, y1, 's'); f([x1, z1], [x1, z0], y0, y1, 'e'); f([x1, z0], [x0, z0], y0, y1, 'n'); f([x0, z0], [x0, z1], y0, y1, 'w'); };
const storey = (a, c, y0, y1, side, lit = .4) => K.face(a, c, y0, w => {
  if (side === 'n') K.windows(w, y1 - y0, { cols: Math.round(w / 3.4), rows: 1, hex: WHITE, winW: .62, sill: .3, head: .2, depth: .22, lit: .3, frame: STEEL });
  else K.curtain(w, y1 - y0, { cols: Math.max(2, Math.round(w / 1.9)), rows: 2, lit });
});
// lake-side bar: hall, cafe storey, plant and boarding storey
const X0 = 2, X1 = 33.5, Z0 = -12, Z1 = 8;
K.box(X0, X1, -4, F, Z0, Z1, STONE, 'nsewt');
box(X0, X1, Z0, Z1, F, S1 - .5, (a, c, y0, y1, s) => storey(a, c, y0, y1, s));
K.box(X0 - .3, X1 + .3, S1 - .5, S1 + .1, Z0 - .3, Z1 + .3, WHITE, 'nsewtb');
box(X0 + .4, X1 - .4, Z0 + .4, Z1 - 3, S1 + .1, DECK - .5, (a, c, y0, y1, s) => storey(a, c, y0, y1, s));
K.box(X0 - .3, X1 + .3, DECK - .5, DECK + .1, Z0 - .3, Z1 + .3, WHITE, 'nsewtb');
K.rail([[X0 + 11, S1 + .1, Z1 + .1], [X1, S1 + .1, Z1 + .1], [X1, S1 + .1, Z1 - 3]], 1.15, STEEL, { step: 1.5, bars: 4, r: .025 });
for (const x of [14, 20, 26, 32]) K.cyl(x, Z1 - .5, S1, DECK - .5, .2, .2, 10, WHITE, { cap: false });
for (let i = 0; i < 4; i++) { const x = 15.5 + i * 4.6; K.cyl(x, 6.4, S1 + .1, S1 + .85, .05, .05, 6, DARK); K.cyl(x, 6.4, S1 + .85, S1 + .9, .5, .5, 10, WOOD); for (const d of [-.85, .85]) K.box(x + d - .22, x + d + .22, S1 + .1, S1 + .56, 6.2, 6.6, WOOD, 'nsewt'); }
// boarding hall, open to the line
const A0 = -9.4, A1 = 13.4, ZE = 20.8, E = 17.2;
for (const x of [-8.4, -1, 5, 12.4]) for (const z of [11, 19.4]) K.cyl(x, z, -4.5, DECK - 1, .55, .5, 12, '#b7b4ac', { cap: false });
K.box(A0, X0, -4, F, 3, 12, STONE, 'nsewt'); K.face([A0 + .4, 11.6], [X0, 11.6], F, w => K.curtain(w, DECK - 1 - F, { cols: 6, rows: 4, lit: .45 })); K.face([A0 + .4, 3], [A0 + .4, 11.6], F, w => K.curtain(w, DECK - 1 - F, { cols: 4, rows: 4, lit: .4 }));
K.box(A0, A1, DECK - 1, DECK, Z0 + .5, ZE, GREY, 'nsewtb'); K.box(A0 - .05, A1 + .05, DECK - .35, DECK + .05, ZE, ZE + .15, '#d8a53c', 'st');
for (const [a, c] of [[[A0, -4], [A0, ZE - 3]], [[A1, ZE - 3], [A1, -4]]]) K.face(a, c, DECK, w => { K.windows(w, E - DECK - .2, { cols: 7, rows: 1, hex: WHITE, winW: .86, sill: .16, head: .18, depth: .2, lit: .3, mull: 1, frame: STEEL }); });
K.face([X1, 7.6], [X1, Z0], DECK + .1, w => K.curtain(w, 4.6, { cols: 9, rows: 2, lit: .3 })); K.face([X1, Z0 + .1], [X0, Z0 + .1], DECK + .1, w => K.windows(w, 5, { cols: 9, rows: 1, hex: WHITE, winW: .6, sill: .3, depth: .2, lit: .25, frame: STEEL })); K.face([A1, 7.4], [X1, 7.4], DECK + .1, w => K.curtain(w, 4.6, { cols: 11, rows: 2, lit: .4 }));
// swept roof: rises to the lake and folds down along the edges
{
  const N = 14, M = 10, h = (x, z) => E - .3 + 3.9 * Math.max(0, (z + 10) / 34) ** 1.7 + 1.1 * Math.cos((x - 2) / 14 * Math.PI / 2) - .6;
  const zEnd = x => ZE + 3.6 - ((x - 2) / 13) ** 2 * 3.4, P = (i, j, o = 0) => { const x = lerp(A0 - 1.6, A1 + 1.6, i / N), z = lerp(-9, zEnd(x), j / M); return [x, h(x, z) + o, z]; };
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { K.q(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), '#e3e5e1', .98 + (i % 2) * .05); K.q(P(i, j, -.5), P(i + 1, j, -.5), P(i + 1, j + 1, -.5), P(i, j + 1, -.5), '#b9875a', .7); }
  for (let i = 0; i < N; i++) for (const j of [0, M]) K.q(P(i, j, -.55), P(i + 1, j, -.55), P(i + 1, j, .1), P(i, j, .1), WHITE, 1.05);
  for (let j = 0; j < M; j++) for (const i of [0, N]) { K.q(P(i, j, -.55), P(i, j + 1, -.55), P(i, j + 1, .1), P(i, j, .1), WHITE); const x = i ? A1 : A0, p = P(i, j, -.4), q = P(i, j + 1, -.4); if (q[2] < ZE - 2.6 && p[2] > -9.1) K.q([x, E - .2, Math.max(-4, p[2])], [x, E - .2, Math.max(-4, q[2])], [x, q[1], Math.max(-4, q[2])], [x, p[1], Math.max(-4, p[2])], WHITE, .92); }
  K.face([A1, -4], [A0, -4], DECK, w => K.box(0, w, 0, E - DECK + .5, -.1, .05, WHITE, 's'));
  for (const x of [A0 + .3, A1 - .3]) { K.beam([x, DECK, ZE - .6], [x, E + 2.2, ZE + .4], .5, .5, WHITE); K.beam([x, DECK, ZE - 3], [x, E + 1.6, ZE - 3], .35, .35, WHITE); }
}
K.box(A1 - .2, X1 + 1.2, DECK + 4.7, DECK + 5.2, Z0 - 1, Z1 + 1.4, WHITE, 'nsewtb'); K.box(X0 - .3, A1, DECK + 4.7, DECK + 5.1, Z0 - 1, -4, WHITE, 'nsewt');
for (let i = 0; i < 9; i++) K.box(A1 + 1 + i * 2.1, A1 + 2.6 + i * 2.1, DECK + 5.3, DECK + 5.45, -9, 4, '#2d3f55', 'nsewt');
// drive wheels, rails and platform inside the mouth
for (const x of [-3.4, 7.4]) { K.cyl(x, 6, DECK + 4.4, DECK + 4.7, 2.5, 2.5, 18, '#4e5a61', { under: true }); K.cyl(x, 6, DECK + 4.7, DECK + 5.6, .5, .5, 10, '#d0a03c'); }
for (const x of [-1.1, 5.1]) { K.box(x - .3, x + .3, DECK + 4.5, DECK + 5.1, 6, ZE + 1, '#66727a', 'nsewtb'); for (const z of [10, 14, 18]) K.box(x - .12, x + .12, DECK + 5.1, DECK + 7.2, z - .12, z + .12, STEEL, 'nsew'); for (let i = 0; i < 9; i++) K.box(x - .42, x + .42, DECK + 4.25, DECK + 4.5, 8 + i * 1.5, 8.7 + i * 1.5, '#343c41', 'nsewb'); }
K.rail([[A0 + .3, DECK, ZE - .2], [-3, DECK, ZE - .2]], 1.2, STEEL, { bars: 4, r: .03 }); K.rail([[7, DECK, ZE - .2], [A1 - .3, DECK, ZE - .2]], 1.2, STEEL, { bars: 4, r: .03 });
for (let i = 0; i < 5; i++) K.glow([-6 + i * 3.6, E + .55, 13], [-4.4 + i * 3.6, E + .55, 13], [-4.4 + i * 3.6, E + .55, 13.35], [-6 + i * 3.6, E + .55, 13.35], '#fff1d0');
// ticket wing, turned to follow the shore road
K.in(-18, 0, -5.5, .505, () => {
  const a = -13.5, c = 11.5, z0 = -12, z1 = 11;
  K.box(a, c, -4, F, z0, z1, STONE, 'nsewt');
  box(a, c, z0, z1, F, S1 - .4, (p, q, y0, y1, s) => storey(p, q, y0, y1, s === 'n' ? 's' : s, .5));
  K.box(a - .5, c + .5, S1 - .4, S1 + .2, z0 - .5, z1 + .5, WHITE, 'nsewtb');
  box(a + 2, c - .4, z0 + .3, z1 - 2.5, S1 + .2, DECK - .2, (p, q, y0, y1, s) => storey(p, q, y0, y1, s === 'w' ? 'n' : s, .35));
  for (let i = 0; i < 26; i++) K.box(a + 1.6 + i * .92, a + 1.72 + i * .92, S1 + .2, DECK - .1, z0 - .35, z0 - .1, WOOD, 'nsew');
  K.box(a + 1.2, c + .2, DECK - .2, DECK + .5, z0 - .6, z1 - 1.8, WHITE, 'nsewtb');
  for (const [x, z] of [[-6, -4], [0, -6], [4, 2]]) { K.box(x - 1.3, x + 1.3, DECK + .5, DECK + 1.9, z - .9, z + .9, '#9ba1a1', 'nsewt'); K.cyl(x, z, DECK + 1.9, DECK + 2.05, .6, .6, 10, '#555d61'); }
  // road entrance canopy and sign
  K.box(-8, 6, 4.1, 4.45, z0 - 5, z0, WHITE, 'nsewtb'); for (const x of [-7.4, -1, 5.4]) K.cyl(x, z0 - 4.4, -3, 4.1, .16, .16, 10, STEEL, { cap: false }); K.box(-8.4, 6.4, -4, F, z0 - 5.4, z0, '#a49d92', 'newt'); for (let s = 1; s < 5; s++) K.box(-8.4, 6.4, -4, F - s * .16, z0 - 5.4 - s * .38, z0 - 5.4 - (s - 1) * .38, '#a49d92', 'newt', s % 2 ? .94 : 1.05);
  K.in(-1, 0, z0 - 5, Math.PI, () => { K.box(-6.6, 6.6, 4.45, 6.2, 0, .18, '#23658f', 'nsewtb'); K.sign('삼악산 호수케이블카', 0, 4.85, .95, .22, '#ffffff', { glow: true, gap: .22 }); });
});
// first line tower with sheaves, cables and cabins
{
  const T = 66, top = 27, xl = [-1.1, 5.1];
  K.box(-.4, 4.4, -5, .3, T - 2.4, T + 2.4, '#a19b90', 'nsewt'); K.cyl(2, T, .2, 9, 1.05, .9, 14, WHITE, { cap: false }); K.cyl(2, T, 9, 18, .9, .74, 14, WHITE, { cap: false }); K.cyl(2, T, 18, top - .5, .74, .62, 14, WHITE); for (const y of [9, 18]) K.cyl(2, T, y - .15, y + .15, 1.02, 1.02, 14, STEEL);
  K.beam([-2.4, top - .5, T], [6.4, top - .5, T], .8, .7, WHITE, 1, true); K.beam([-2, top + 1.2, T], [6, top + 1.2, T], .3, .3, STEEL, 1, true); for (const x of [-1.9, 5.9]) K.beam([x, top, T], [x, top + 1.2, T], .2, .2, STEEL);
  for (let i = 0; i < 26; i++) K.box(2.95, 3.3, 1 + i * .95, 1.05 + i * .95, T - .22, T + .22, DARK, 'nsewtb'); K.beam([3.35, .4, T - .22], [3.35, top - .8, T - .22], .05, .05, DARK); K.beam([3.35, .4, T + .22], [3.35, top - .8, T + .22], .05, .05, DARK);
  const Y = z => z < T ? lerp(DECK + 4.3, top - 1, (z - ZE) / (T - ZE)) - 5.2 * (z - ZE) * (T - z) / (T - ZE) ** 2 : top - 1 + (z - T) * .06 - .00022 * (z - T) * (190 - z + T);
  for (const x of xl) {
    K.box(x - .22, x + .22, top - 1.35, top - .85, T - 2.6, T + 2.6, '#59656d', 'nsewtb'); for (let i = 0; i < 8; i++) K.box(x - .3, x + .3, top - 1.2, top - .8, T - 2.4 + i * .66, T - 1.95 + i * .66, '#2f363b', 'nsewt');
    const zs = [ZE, 28, 36, 46, 56, T, 85, 110, 140, 175, 215, 255]; for (let i = 1; i < zs.length; i++) K.beam([x, Y(zs[i - 1]), zs[i - 1]], [x, Y(zs[i]), zs[i]], .07, .07, '#3a4146');
  }
  const cabin = (x, y, z, hex) => K.in(x, y, z, 0, () => {
    K.beam([0, 0, 0], [0, -1.6, 0], .1, .14, STEEL); K.box(-.18, .18, -.12, .1, -.5, .5, DARK, 'nsewtb'); K.box(-.95, .95, -1.75, -1.6, -1.05, 1.05, hex, 'nsewt');
    const ring = (y, s) => [[-.8 * s, .95 * s], [.8 * s, .95 * s], [.98 * s, .7 * s], [.98 * s, -.7 * s], [.8 * s, -.95 * s], [-.8 * s, -.95 * s], [-.98 * s, -.7 * s], [-.98 * s, .7 * s]].map(p => [p[0], y, p[1]]);
    const L = [ring(-3.95, .86), ring(-3.05, 1), ring(-1.75, .96)]; for (let k = 0; k < 2; k++) for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, q = [L[k][i], L[k][j], L[k + 1][j], L[k + 1][i]]; if (!k) K.q(...q, hex); else if (i % 3 === 1) K.glow(...q, '#c8c6ae', .3); else K.q(...q, '#3f5663'); if (k) K.beam(L[1][i], L[2][i], .06, .06, hex); }
    K.q(L[0][0], L[0][1], L[0][4], L[0][5], '#5a6266', .7); K.q(L[0][1], L[0][2], L[0][3], L[0][4], '#5a6266', .7); K.q(L[0][5], L[0][6], L[0][7], L[0][0], '#5a6266', .7);
  });
  const C = ['#c9433a', '#e4e6e3', '#2f6ea3', '#e4e6e3', '#d59a34']; let n = 0;
  for (const [x, zs] of [[xl[0], [16, 38, 78, 122, 170, 222]], [xl[1], [11, 54, 98, 146, 196]]]) for (const z of zs) cabin(x, z < ZE ? DECK + 4.15 : Y(z), z, C[n++ % 5]);
}
// lakeside deck and planting
K.box(14.5, 33, -4, .35, Z1, Z1 + 10, WOOD, 'sewt'); for (let i = 0; i < 24; i++) K.box(14.5, 33, .34, .37, Z1 + .03 + i * .415, Z1 + .4 + i * .415, WOOD, 't', .85 + K.rng() * .3);
K.rail([[14.5, .35, Z1 + 9.8], [32.8, .35, Z1 + 9.8], [32.8, .35, Z1 + .3]], 1.15, STEEL, { bars: 4, r: .03 }); K.steps(24, 28, .35, F, Z1, Z1 + 1.8, '#a49d92', { n: 2 });
for (const [x, z, h] of [[18, 15.6, 5], [30.6, 15.4, 5.6], [-33, 14, 6.5], [-27, 18, 5.4]]) K.tree(x, x > 0 ? .3 : -.9, z, h, h * .3);
await K.save('cablecar-chuncheon-samaksan');
