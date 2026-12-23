// Chuncheon Station: concourse over the tracks, glazed plaza front, covered bridge to the west side.
// +X runs along the tracks (north), +Z faces the plaza. Plan from the mapped footprint, teal L-shaped roof and flat
// plant deck from satellite imagery, elevations estimated.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 1310, emissive: [.74, .7, .58], rough: .5, metal: .12 });
const WHITE = '#d3d8da', GREY = '#8d969c', DARK = '#4a5359', PAVE = '#a39d93', STEEL = '#aab2b6', TEAL = '#3f7775', TEAL_D = '#336462';
const DECK = 8.4, TOP = 15.2, FLOOR = 1.35, BACK = -30, WEST = -19, EAST = 13;
const front = [[-19, 35.6], [-13.7, 35.8], [-2, 32.7], [5.2, 29], [14.2, 22.6], [21.5, 14.7], [22.8, 10.7]];
const frontZ = x => { for (let i = 1; i < front.length; i++) if (x <= front[i][0]) return lerp(front[i - 1][1], front[i][1], Math.max(0, x - front[i - 1][0]) / (front[i][0] - front[i - 1][0])); return 10.7; };
const roofY = (x, t) => TOP + .4 + 1.8 * Math.sin(Math.PI * (.08 + .74 * t)) + .9 * ((x + 19) / 42) ** 2;

// deck over the tracks
const plan = [[WEST, BACK], [EAST, BACK], [EAST, 10.7], [22.8, 10.7], ...front.slice(0, -1).reverse()];
K.prism(plan, DECK - .9, DECK, GREY, { bottom: '#7a8186', top: '#9aa0a2' });
for (let x = -17; x <= 12; x += 5.8) K.box(x - .3, x + .3, DECK - 1.7, DECK - .9, BACK, 3, GREY, 'ewb', .8);
for (const z of [2, -12.5, -29.2]) {
  K.box(WEST, EAST, DECK - 2, DECK - 1.7, z - .5, z + .5, GREY, 'nsb', .85);
  for (let x = -17; x <= 12; x += 5.8) K.cyl(x, z, -1.5, DECK - 1.9, .42, .42, 10, '#a4a8a6', { cap: false });
}
// ground floor on the plaza side
const low = [[WEST, 3], [EAST, 3], [EAST, 10.7], [22.8, 10.7], ...front.slice(0, -1).reverse()];
K.prism(low, -2.6, FLOOR, PAVE);
K.face([EAST, 3], [WEST, 3], FLOOR, w => K.windows(w, DECK - .9 - FLOOR, { cols: 8, rows: 1, hex: WHITE, winW: .6, sill: .3, lit: .3 }));
K.face([WEST, 3], [WEST, 35.6], FLOOR, w => K.windows(w, DECK - .9 - FLOOR, { cols: 9, rows: 1, hex: WHITE, winW: .7, sill: .2, lit: .4 }));
K.face([22.8, 10.7], [EAST, 10.7], FLOOR, w => K.windows(w, TOP - FLOOR, { cols: 3, rows: 2, hex: WHITE, winW: .7, lit: .4 }));
// glazed front, facet by facet
for (let i = 1; i < front.length; i++) K.face(front[i - 1], front[i], 0, w => {
  const cols = Math.max(2, Math.round(w / 1.5));
  K.curtain(w, DECK - 1 - FLOOR - .1, { base: FLOOR + .1, cols, rows: 3, lit: .55 });
  K.box(0, w, DECK - 1, DECK + .2, 0, .22, WHITE, 'stb');
  K.curtain(w, 5.2, { base: DECK + .2, cols, rows: 3, lit: .35, glass: '#4d6d7c' });
  K.box(0, w, DECK + 5.4, TOP + 1.1, 0, .25, WHITE, 'stb');
  K.box(0, w, DECK + 5.4, DECK + 5.6, .25, .34, '#2c5f94', 'stb');
  if (i === 2 || i === 4) { // main doors
    const c = w / 2;
    K.box(c - 3.2, c + 3.2, FLOOR + 2.9, FLOOR + 3.2, .1, 3.4, STEEL, 'nsewtb');
    for (let d = 0; d < 4; d++) { const x = c - 2.9 + d * 1.45; K.glow([x + .06, FLOOR + .1, .22], [x + 1.39, FLOOR + .1, .22], [x + 1.39, FLOOR + 2.7, .22], [x + .06, FLOOR + 2.7, .22], '#e9dcc0', .55); K.box(x - .05, x + .05, FLOOR, FLOOR + 2.9, .16, .3, DARK, 'sew'); }
    for (const x of [c - 3, c + 3]) K.cyl(x, 3.1, -1.5, FLOOR + 2.9, .11, .11, 8, STEEL, { cap: false });
  }
});
K.face(front[1], front[2], 0, w => {
  K.box(w / 2 - 5.1, w / 2 + 5.1, DECK + 2, DECK + 4.9, .28, .5, '#1f4c7d', 'nsewtb');
  K.sign('춘천역', w / 2, DECK + 2.5, 1.9, .53, '#f2f6ff', { glow: true, gap: .35 });
});
const outer = (i, o) => { // point of the front line moved out by o, mitred at the facets
  const ns = [[i - 1, i], [i, i + 1]].filter(([a, c]) => a >= 0 && c < front.length).map(([a, c]) => { const d = [front[c][0] - front[a][0], front[c][1] - front[a][1]], L = Math.hypot(...d); return [-d[1] / L, d[0] / L]; });
  const m = [0, 1].map(k => ns.reduce((v, n) => v + n[k], 0) / ns.length), l = m[0] ** 2 + m[1] ** 2;
  return [front[i][0] + m[0] * o / l, front[i][1] + m[1] * o / l];
};
// long plaza canopy and entrance steps following the front
for (let i = 1; i < front.length - 1; i++) {
  const [a, c] = [front[i - 1], front[i]], d = [c[0] - a[0], c[1] - a[1]], L = Math.hypot(...d), n = [-d[1] / L, d[0] / L], P = (p, o) => p === a ? outer(i - 1, o) : p === c ? outer(i, o) : [p[0] + n[0] * o, p[1] + n[1] * o];
  for (let s = 1; s <= 5; s++) K.prism([P(a, 3.4 + s * .36), P(c, 3.4 + s * .36), P(c, 3 + s * .3 - .4), P(a, 3 + s * .3 - .4)], -2.6, FLOOR - s * .16, PAVE, { k: s % 2 ? .93 : 1.05 });
  K.prism([P(a, 3.45), P(c, 3.45), c, a], -2.6, FLOOR, '#b1aba0');
  K.prism([P(a, 4), P(c, 4), P(c, .2), P(a, .2)], 5.5, 5.72, WHITE, { bottom: '#cfd3d1' });
  K.beam([P(a, 4)[0], 5.6, P(a, 4)[1]], [P(c, 4)[0], 5.6, P(c, 4)[1]], .16, .4, STEEL);
  for (const t of [.25, .75]) { const p = P([a[0] + d[0] * t, a[1] + d[1] * t], 3.2); K.cyl(p[0], p[1], FLOOR, 5.5, .12, .12, 8, STEEL, { cap: false }); K.beam([p[0], 4.4, p[1]], [p[0] - n[0] * 1.6, 5.5, p[1] - n[1] * 1.6], .1, .1, STEEL); }
}
// concourse sides
const side = (x, z0, z1, flip) => {
  const n = 12, a = flip ? [x, z1] : [x, z0], c = flip ? [x, z0] : [x, z1];
  K.face(a, c, DECK, w => {
    K.windows(w, 5.4, { cols: n, rows: 1, hex: WHITE, winW: .84, sill: .22, head: .1, depth: .2, lit: .35, mull: 2, frame: STEEL });
    K.box(0, w, -.95, .25, 0, .16, '#2c5f94', 'stb');
  });
  for (let i = 0; i < 10; i++) { const za = lerp(z0, z1, i / 10), zb = lerp(z0, z1, (i + 1) / 10), h = z => x < 0 && z > -5.5 ? TOP + 1.1 : roofY(x, (z - BACK) / (frontZ(x) - BACK)) - .3; K.q([x, DECK + 5.4, za], [x, DECK + 5.4, zb], [x, h(zb), zb], [x, h(za), za], WHITE, .95); }
};
side(WEST, BACK, 35.6, false); side(EAST, BACK, 10.7, true);
K.face([EAST, BACK], [WEST, BACK], DECK, w => { K.windows(w, 5.4, { cols: 9, rows: 1, hex: WHITE, winW: .8, sill: .22, depth: .2, lit: .3, mull: 1 }); K.box(0, w, -.95, .25, 0, .16, '#2c5f94', 'stb'); K.box(0, w, 5.4, TOP + 1 - DECK, -.1, 0, WHITE, 's'); });
K.face([22.8, 10.7], [EAST, 10.7], TOP - 1, w => K.box(0, w, 0, 2.6, -.1, 0, WHITE, 's'));
// wave roof with standing seams
{
  const X = Array.from({ length: 22 }, (_, i) => -21 + i * 2.2), N = 12, end = x => frontZ(Math.min(22.8, Math.max(-19, x))) + 4.4, P = (x, t, o = 0) => [x, roofY(x, t) + o, lerp(BACK - 2.4, end(x), t)];
  const from = x => x > 15.3 ? .58 : 0, cut = -6, to = x => x < 1.2 ? (cut - BACK + 2.4) / (end(x) - BACK + 2.4) : 1;
  const strip = (xa, xb) => { for (let j = 0; j < N; j++) { const s = from(xb), e = to(xb), M = e < 1 ? 5 : N; if (j >= M) break; const ta = lerp(s, e, j / M), tb = lerp(s, e, (j + 1) / M); K.q(P(xa, tb), P(xb, tb), P(xb, ta), P(xa, ta), TEAL, 1.05); K.q(P(xa, ta, -.55), P(xb, ta, -.55), P(xb, tb, -.55), P(xa, tb, -.55), '#d9dbd8', .62); K.beam(P(xa, ta, .05), P(xa, tb, .05), .07, .14, TEAL_D); }
    const s = from(xb), e = to(xb), fall = e < 1 ? -3 : -.6; K.q(P(xa, e, fall), P(xb, e, fall), P(xb, e, .08), P(xa, e, .08), WHITE, 1.08); K.q(P(xb, s, -.6), P(xa, s, -.6), P(xa, s, .08), P(xb, s, .08), WHITE); };
  for (let i = 1; i < X.length; i++) strip(X[i - 1], X[i]);
  for (let j = 0; j < 6; j++) { const a = lerp(to(0), 1, j / 6), c = lerp(to(0), 1, (j + 1) / 6), x = 1; K.q(P(x, a, -3), P(x, c, -3), P(x, c, .08), P(x, a, .08), WHITE); }
  // flat plant deck behind a parapet over the south half
  const yd = TOP + .55, line = [...front.slice(0, 3), [1, frontZ(1)]]; K.prism([[WEST, cut], [1, cut], ...line.slice().reverse()].reverse(), yd - .3, yd, '#b0aca2', { sides: false });
  for (let i = 1; i < line.length; i++) K.beam([line[i - 1][0], yd + .5, line[i - 1][1]], [line[i][0], yd + .5, line[i][1]], .3, 1.2, WHITE); K.beam([WEST, yd + .5, cut], [WEST, yd + .5, 35.6], .3, 1.2, WHITE);
  for (const [x, z, w, h] of [[-9, 0, 3.4, 1.8], [-4, 2, 2.6, 1.6], [-9, 6, 3.4, 1.8], [-4, 8, 2.6, 1.6], [-9, 12, 3.4, 1.8]]) K.box(x, x + w, yd, yd + h, z, z + 3.6, '#7f8a8e'); K.box(-15, -8, yd, yd + 2.6, 21, 28, WHITE); K.box(-15.2, -7.8, yd + 2.6, yd + 2.8, 20.8, 28.2, STEEL);
  for (const x of [X[0], X.at(-1)]) for (let j = 0; j < N; j++) { const s = from(x), e = to(x), a = lerp(s, e, j / N), c = lerp(s, e, (j + 1) / N); K.q(P(x, a, -.6), P(x, c, -.6), P(x, c, .1), P(x, a, .1), WHITE, 1.05); }
}
// covered stairs down to the two island platforms
for (const z of [-8.9, -26.5]) {
  const y0 = 1.5, x0 = WEST;
  K.in(x0, 0, z, -Math.PI / 2, () => {
    K.steps(-1.5, 1.5, y0, DECK, 0, 13, '#8f9391', { n: 22 });
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = i / 6 * 13, c = (i + 1) / 6 * 13, h = v => lerp(DECK, y0, v / 13), p = [[s * 1.6, h(a) + .1, a], [s * 1.6, h(c) + .1, c], [s * 1.6, h(c) + 2.9, c], [s * 1.6, h(a) + 2.9, a]]; K.rng() < .4 ? K.glow(...p, '#a9b8b4', .35) : K.q(...p, '#54707c'); K.box(s * 1.6 - .06, s * 1.6 + .06, h(a), h(a) + 2.9, a - .06, a + .06, STEEL, 'nsew'); K.beam([s * 1.6, h(a) + .1, a], [s * 1.6, h(c) + .1, c], .14, .22, STEEL); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 13.6, c = (i + 1) / 6 * 13.6, h = v => lerp(DECK, y0, v / 13) + 3; K.q([-1.9, h(a), a], [1.9, h(a), a], [1.9, h(c), c], [-1.9, h(c), c], WHITE); K.beam([-1.9, h(a) - .1, a], [-1.9, h(c) - .1, c], .12, .3, STEEL); K.beam([1.9, h(a) - .1, a], [1.9, h(c) - .1, c], .12, .3, STEEL); }
  });
}
// footbridge over the yard to the west exit
{
  const z0 = -94.5, x0 = 13, x1 = 17.5;
  K.box(x0, x1, DECK - .8, DECK, z0, BACK + 41, GREY, 'nsewtb');
  for (const [a, c] of [[[x0, z0 + 8], [x0, BACK]], [[x1, 10.7], [x1, z0]]]) K.face(a, c, DECK, w => {
    const n = Math.round(w / 3); K.box(0, w, 0, .9, -.1, .04, WHITE, 'st'); K.box(0, w, 3.1, 3.5, -.1, .1, WHITE, 'stb');
    for (let i = 0; i < n; i++) { const p = [[i * w / n, .9, 0], [(i + 1) * w / n, .9, 0], [(i + 1) * w / n, 3.1, 0], [i * w / n, 3.1, 0]]; K.rng() < .4 ? K.glow(...p, '#b9c2b6', .35) : K.q(...p, '#56727e'); K.box(i * w / n - .07, i * w / n + .07, 0, 3.5, 0, .14, STEEL, 'sew'); K.beam([i * w / n, i % 2 ? .9 : 3.1, .06], [(i + 1) * w / n, i % 2 ? 3.1 : .9, .06], .08, .1, STEEL); }
  });
  for (let i = 0; i < 14; i++) { const a = lerp(z0, 10.7, i / 14), c = lerp(z0, 10.7, (i + 1) / 14); K.q([x0 - .35, DECK + 3.5, a], [15.25, DECK + 4, a], [15.25, DECK + 4, c], [x0 - .35, DECK + 3.5, c], TEAL); K.q([15.25, DECK + 4, a], [x1 + .35, DECK + 3.5, a], [x1 + .35, DECK + 3.5, c], [15.25, DECK + 4, c], TEAL); }
  for (const z of [-50.7, -66, -80]) for (const x of [x0 + .5, x1 - .5]) K.cyl(x, z, -2, DECK - .8, .4, .4, 10, '#a4a8a6', { cap: false });
  for (const z of [-50.7, -66, -80]) K.box(x0, x1, DECK - 1.3, DECK - .8, z - .5, z + .5, GREY, 'nsb');
  // west stair hall
  const w0 = -11; K.box(w0, x1, -2, 1.7, z0, z0 + 8, PAVE, 'nsewt');
  const wall = (a, c, cols) => K.face(a, c, 1.7, w => { K.curtain(w, 10.2, { cols, rows: 4, lit: .35 }); });
  wall([w0, z0 + 8], [x0, z0 + 8], 12); wall([x1, z0 + 8], [x1, z0], 4); wall([x1, z0], [w0, z0], 14); wall([w0, z0], [w0, z0 + 8], 4);
  K.box(w0 - 1, x1 + 1, 11.9, 12.5, z0 - 1, z0 + 9, WHITE, 'nsewtb');
  K.box(w0 - 3.4, w0, 4.6, 4.8, z0 + 1.6, z0 + 6.4, STEEL, 'nsewtb'); K.box(w0 - 3.2, w0, -2, 1.55, z0 + 1, z0 + 7, PAVE, 'nswt');
  for (const z of [z0 + 1.9, z0 + 6.1]) K.cyl(w0 - 3.1, z, 1.5, 4.6, .1, .1, 8, STEEL, { cap: false });
  K.face([w0, z0], [w0, z0 + 8], 0, w => { K.box(w / 2 - 3, w / 2 + 3, 9, 11, .2, .35, '#1f4c7d', 'nsewtb'); K.sign('춘천역', w / 2, 9.35, 1.25, .38, '#f2f6ff', { glow: true, gap: .3 }); });
}
await K.save('chuncheon-station');
