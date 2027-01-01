// Jeju Hyanggyo, Daeseongjeon shrine (moved here in 1827). Heritage pages give
// a hipped-gable hall of 5 by 4 bays (155 m2), an open front bay, a door wall
// on the inner column row, basalt fire walls on the other three sides, swelling
// columns, long beak-like brackets, and extra posts under the eaves at the
// corners and the rear. Bay widths, heights, colours, the yard wall and the
// gate are estimated. The yard follows the public elevation tiles.
import { BOTH, HUE, addBox, addPolyFrustum, addQuad, bar, column, finishModel, jitter, latticeDoors, mulberry32, panel, paving, shade, startModel, steps, tiledRoof, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1827), id = 'hyanggyo-jeju', G = 3, rnd = mulberry32(27);
const red = 0x713a2d, dark = 0x4a2c24, green = 0x41695a, basalt = 0x545357, pale = 0x6d6b6b, mortar = 0x9a958a, plaster = 0xcfc7b5;
// Height over the site centre in centimetres, 6 m grid, +Z east (downhill).
const DEM = `238 238 244 252 260 261 257 241 210 198 199 200 200 196 191 190 180 156 158 159 153 141 126 115 114 108 88
119 120 106 84 58 44 40 32 13 79 80 63 34 0 -17 -27 -42 -64 40 41 23 -7 -42 -71 -93 -114 -133
8 9 -14 -47 -82 -112 -140 -161 -174 -7 -21 -52 -87 -122 -147 -165 -179 -188 -31 -59 -95 -130 -161 -180 -186 -190 -194`.split(/\s+/).map(Number);
const ground = (x, z) => {
  const p = Math.max(0, Math.min(7.999, x / 6 + 4)), q = Math.max(0, Math.min(7.999, z / 6 + 4)), i = p | 0, j = q | 0, u = p - i, v = q - j, at = (a, c) => DEM[c * 9 + a] / 100;
  return G + (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
};

// Basalt laid in uneven courses: each stone is its own skewed face.
function rubble(f, u0, u1, y0, y1, { d = 0, row = .3, len = .5, hex = basalt, bed = mortar, gap = .022, relief = .035, wild = .2 } = {}) {
  panel(b, f, u0, u1, y0, y1, d, bed);
  const n = Math.max(1, Math.round((y1 - y0) / row)), h = (y1 - y0) / n;
  for (let j = 0; j < n; j++) for (let u = u0; u < u1 - .01;) {
    let w = len * (.6 + rnd() * .9); if (u1 - u - w < len * .45) w = u1 - u;
    const k = () => (rnd() - .5) * h * wild, y = y0 + j * h, e = d + .008 + rnd() * relief, g = gap;
    addQuad(b, f(u + g, y + g + Math.max(0, k()), e), f(u + w - g, y + g + Math.max(0, k()), e), f(u + w - g - Math.abs(k()), y + h - g + Math.min(0, k()), e), f(u + g + Math.abs(k()), y + h - g + Math.min(0, k()), e), jitter(b, rnd() > .8 ? pale : hex, .16));
    u += w;
  }
}

// Low basalt platform.
const F = G + .9, H = F + 2.62, BX = 9.7, BZ = 6.35, xs = [-8.05, -5.05, -1.8, 1.8, 5.05, 8.05], zs = [-4.75, -2.55, 0, 2.45, 4.75], D = zs[3];
addBox(b, -BX + .1, BX - .1, G - 1.6, F - .02, -BZ + .1, BZ - .1, shade(basalt, .5));
for (const [s, U, dist] of [['front', BX, BZ], ['back', BX, BZ], ['left', BZ, BX], ['right', BZ, BX]]) rubble(wallFrame(s, dist - .06), -U + .06, U - .06, s === 'back' ? G : G - (s === 'front' ? 1.3 : .8), F - .16, { row: .4, len: .95, bed: shade(basalt, .55), wild: .35 });
for (const [x0, x1, z0, z1, n, ax] of [[-BX, BX, BZ - .5, BZ, 13, 1], [-BX, BX, -BZ, -BZ + .5, 13, 1], [-BX, -BX + .5, -BZ + .5, BZ - .5, 8, 0], [BX - .5, BX, -BZ + .5, BZ - .5, 8, 0]])
  for (let i = 0; i < n; i++) { const w = ((ax ? x1 - x0 : z1 - z0)) / n, a = (ax ? x0 : z0) + i * w; ax ? addBox(b, a + .01, a + w - .01, F - .17, F, z0, z1, jitter(b, pale, .1)) : addBox(b, x0, x1, F - .17, F, a + .01, a + w - .01, jitter(b, pale, .1)); }
paving(b, -BX + .5, BX - .5, D, BZ - .5, F - .005, { size: 1.1, hex: 0x77736c });
paving(b, -BX + .5, BX - .5, -BZ + .5, -4.75, F - .005, { size: 1.1, hex: 0x6d6a66 });
for (const s of BOTH) paving(b, s > 0 ? 8 : -BX + .5, s > 0 ? BX - .5 : -8, -4.75, D, F - .005, { size: 1.1, hex: 0x6d6a66 });
for (const [u, w] of [[0, 2.2], [-6.5, 1.7], [6.5, 1.7]]) steps(b, { u, w, edge: BZ - .02, y0: ground(u, BZ + 1.2), y1: F, n: 6, tread: .32, hex: pale, base: G - 1.5 });

// Swelling columns: open front row, inner row that holds the doors.
for (const x of xs) { column(b, x, zs[4], F, H, .2, { hex: red, foot: pale, footH: .16, sides: 12 }); addPolyFrustum(b, { cx: x, cz: D, y0: F, y1: H + .3, r0: .2, r1: .17, sides: 8, hex: red, capTop: false }); }
const f = wallFrame('front', D), ff = wallFrame('front', zs[4]), LT = F + 2.35;
panel(b, f, xs[0], xs[5], LT, H + .6, -.03, plaster);
bar(b, f, xs[0], xs[5], F, F + .16, -.03, .1, red); bar(b, f, xs[0], xs[5], LT, LT + .2, -.03, .12, red); bar(b, f, xs[0], xs[5], H + .22, H + .5, -.03, .12, green);
for (let i = 0; i < 5; i++) {
  const c = (xs[i] + xs[i + 1]) / 2, half = (xs[i + 1] - xs[i]) / 2 - .2, end = i % 4 === 0, w = end ? .78 : Math.min(half, 1.32);
  for (const k of BOTH) panel(b, f, c + k * (w + half) / 2 - (half - w) / 2 - .06, c + k * (w + half) / 2 + (half - w) / 2 + .06, F + .1, LT + .05, .004, plaster);
  panel(b, f, c - .05, c + .05, F + .1, LT, .008, dark);
  for (const k of BOTH) bar(b, f, c + k * w - .06, c + k * w + .06, F, LT, 0, .11, red);
  if (end) { rubble(f, c - half, c + half, F + .16, F + .9, { d: .01 }); bar(b, f, c - half, c + half, F + .9, F + 1.02, 0, .13, red); }
  latticeDoors(b, f, c - w + .06, c + w - .06, F + (end ? 1.02 : .16), LT, { leaves: 2, solid: end ? 0 : .4, vert: 5, horiz: end ? 8 : 9, frame: 0x7a3b2d, lat: 0x3f5f52, d: .015 });
  if (!end) for (const k of BOTH) addPolyFrustum(b, { cx: c + k * .12, cz: D + .09, y0: F + 1.02, y1: F + 1.1, r0: .045, r1: .045, sides: 6, hex: 0x35322f });
}
// Basalt fire walls on the two sides and the rear, timber frame above them.
const wallTop = F + 1.95;
for (const [s, U, dist, cz, cols] of [['back', xs[5], -zs[0], 0, xs], ['left', (D - zs[0]) / 2, xs[5], (D + zs[0]) / 2, zs.slice(0, 4).map(z => z - (D + zs[0]) / 2)], ['right', (D - zs[0]) / 2, xs[5], (D + zs[0]) / 2, zs.slice(0, 4).map(z => (D + zs[0]) / 2 - z)]]) {
  const w = wallFrame(s, dist, 0, s === 'back' ? 0 : cz);
  rubble(w, -U - .3, U + .3, F, wallTop, { d: .26, row: s === 'back' ? .33 : .28, len: s === 'back' ? .62 : .5, relief: .05, wild: .4 });
  addQuad(b, w(-U - .3, wallTop, .27), w(U + .3, wallTop, .27), w(U + .3, wallTop + .1, 0), w(-U - .3, wallTop + .1, 0), mortar);
  for (const k of BOTH) { const q = [w(k * (U + .3), F, 0), w(k * (U + .3), F, .27), w(k * (U + .3), wallTop, .27), w(k * (U + .3), wallTop, 0)]; addQuad(b, ...(k > 0 ? q.reverse() : q), basalt); }
  panel(b, w, -U, U, wallTop, H + .5, 0, plaster);
  for (const u of cols) bar(b, w, u - .15, u + .15, wallTop, H + .05, 0, .1, red);
  bar(b, w, -U - .2, U + .2, H - .26, H + .02, 0, .14, green);
}
// Side beams of the open front bay.
for (const x of [xs[0], xs[5]]) addBox(b, x - .11, x + .11, H - .28, H, D, zs[4], green, 0, { bottom: true });
for (const x of xs.slice(1, 5)) addBox(b, x - .1, x + .1, H - .24, H + .04, D, zs[4], red, 0, { bottom: true });
bar(b, ff, xs[0] - .3, xs[5] + .3, H - .3, H - .02, -.13, .13, green);
bar(b, ff, xs[0], xs[5], H + .18, H + .62, -.06, .06, dark);
bar(b, ff, xs[0] - .5, xs[5] + .5, H + .5, H + .72, -.12, .12, green);
for (let i = 0; i < 5; i++) for (const s of BOTH) { const m = (xs[i] + xs[i + 1]) / 2, e = (xs[i + 1] - xs[i]) / 2; [HUE.redDark, 0xb08a4a, 0x4b6f78].forEach((c, k) => panel(b, ff, m + s * (e - .32 - k * .13) - .045, m + s * (e - .32 - k * .13) + .045, H - .28, H - .04, .138, c)); panel(b, ff, m + s * e * .4 - .16, m + s * e * .4 + .16, H + .2, H + .48, .066, 0x7d8a72); }

// Beak brackets: the lower arm reaches farther than the upper one.
function beak(w, u, y, reach, hex, t = .075) {
  const prof = [[-.35, 0, .26], [reach * .45, -.02, .24], [reach * .8, .02, .16], [reach, .16, .03]];
  for (let k = 0; k < 3; k++) {
    const [d0, a0, h0] = prof[k], [d1, a1, h1] = prof[k + 1], P = (s, d, v) => w(u + s * t, y + v, d);
    addQuad(b, P(1, d0, a0), P(1, d1, a1), P(1, d1, a1 + h1), P(1, d0, a0 + h0), hex);
    addQuad(b, P(-1, d1, a1), P(-1, d0, a0), P(-1, d0, a0 + h0), P(-1, d1, a1 + h1), hex);
    addQuad(b, P(-1, d0, a0), P(-1, d1, a1), P(1, d1, a1), P(1, d0, a0), 0xb59a63);
    addQuad(b, P(1, d0, a0 + h0), P(1, d1, a1 + h1), P(-1, d1, a1 + h1), P(-1, d0, a0 + h0), hex);
  }
}
const sideCols = zs.map(z => z);
const sets = [[ff, xs], [wallFrame('back', -zs[0]), xs], [wallFrame('right', xs[5]), sideCols], [wallFrame('left', xs[5]), sideCols]];
for (const [w, cols] of sets) for (const u of cols) {
  beak(w, u, H - .1, 1.15, green); beak(w, u, H + .2, .78, 0x7a3b2d);
  bar(b, w, u - .42, u + .42, H + .3, H + .46, -.08, .08, 0x4b6f78);
}

const roof = tiledRoof(b, { X: 9.95, Z: 7.1, eave: H + .18, ridge: H + 3.72, gx: 6.5, zg: 2.9, lift: .42, sag: .3, pitch: .46, seg: 3, rollR: .095, ridgeH: .52, ridgeW: .4, thick: .13, gable: 0x8a8478, tile: 0x43474b, roll: 0x5b5f63, rafters: { step: .56, r: .07, hex: 0x4b6b5c, inset: 2.2, tip: 0xb9ab8c, flying: false } });
// Gable triangles: rubble-free plaster face with a round vent.
for (const s of BOTH) { const w = wallFrame(s > 0 ? 'right' : 'left', 6.23), y = roof.high(6.5, 2.9) + .45; for (const u of [-.5, 0, .5]) bar(b, w, u - .16, u + .16, y, y + .32, 0, .03, 0x3a3532); bar(b, w, -1.9, 1.9, y - .3, y - .2, 0, .05, dark); }

// Extra posts under the eaves: four corners and the rear, on tall stones.
const posts = [[-9.15, 5.85], [9.15, 5.85], [-9.15, -5.85], [9.15, -5.85], ...xs.slice(1, 5).map(x => [x, -5.95])];
for (const [x, z] of posts) {
  const top = roof.high(x, z) - .3;
  addPolyFrustum(b, { cx: x, cz: z, y0: F - .02, y1: F + .42, r0: .24, r1: .17, sides: 8, hex: pale });
  addPolyFrustum(b, { cx: x, cz: z, y0: F + .42, y1: top - .12, r0: .125, r1: .11, sides: 8, hex: red, capTop: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: top - .62, y1: top - .5, r0: .15, r1: .15, sides: 8, hex: 0xb08a4a });
  for (const [k, h] of [[.34, .16], [.52, .15]]) { const y = top - (k < .4 ? .42 : .24); addBox(b, x - k, x + k, y, y + h, z - .08, z + .08, k < .4 ? green : 0x7a3b2d, 0, { bottom: true }); addBox(b, x - .08, x + .08, y, y + h, z - k, z + k, k < .4 ? green : 0x7a3b2d, 0, { bottom: true }); }
  addBox(b, x - .13, x + .13, top - .12, top + .16, z - .13, z + .13, red);
}
// Name board without lettering.
bar(b, ff, -.95, .95, H + .02, H + .74, .4, .46, 0x3f5f52); panel(b, ff, -.8, .8, H + .12, H + .64, .468, 0x2a2725);

// Yard wall of field basalt with a tiled coping, stepping with the slope.
function wall(x0, z0, x1, z1, tall = 1.55) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 4)), ax = z0 === z1;
  for (let i = 0; i < n; i++) {
    const c = [x0 + (x1 - x0) * (i + .5) / n, z0 + (z1 - z0) * (i + .5) / n], l = L / n, e = [-1, 1].map(k => ax ? ground(c[0] + k * l / 2, c[1]) : ground(c[0], c[1] + k * l / 2)), lo = Math.min(...e) - .25, top = Math.max(...e) + tall;
    for (const s of ax ? ['front', 'back'] : ['left', 'right']) {
      const w = wallFrame(s, .22, ...c);
      rubble(w, -l / 2, l / 2, lo, top, { row: .47, len: .82, bed: 0x37363a, gap: .03, relief: .07, wild: .5 });
      addQuad(b, w(-l / 2, top - .02, .2), w(l / 2, top - .02, .2), w(l / 2, top + .28, -.22), w(-l / 2, top + .28, -.22), jitter(b, HUE.tile, .08));
      panel(b, w, -l / 2, l / 2, top - .1, top - .02, .2, HUE.lime);
      for (let k = 0; k < 5; k++) { const u = -l / 2 + (k + .5) * l / 5; addQuad(b, w(u - .1, top + .03, .2), w(u + .1, top + .03, .2), w(u + .07, top + .32, -.2), w(u - .07, top + .32, -.2), HUE.roll); }
    }
    for (const s of ax ? ['left', 'right'] : ['front', 'back']) panel(b, wallFrame(s, l / 2, ...c), -.22, .22, Math.max(lo, top - .9), top + .16, 0, basalt);
    addBox(b, c[0] - (ax ? l / 2 : .1), c[0] + (ax ? l / 2 : .1), top + .22, top + .42, c[1] - (ax ? .1 : l / 2), c[1] + (ax ? .1 : l / 2), HUE.ridge);
  }
}
const WX = 12.4, N = -8.6, S = 12.6;
wall(-WX, S, -3.55, S); wall(3.55, S, WX, S); wall(-WX, N, -WX, S); wall(WX, N, WX, S); wall(-WX, N, WX, N);
for (const x of BOTH) for (const z of [N, S]) { const y = ground(x * WX, z); addBox(b, x * WX - .27, x * WX + .27, y - .5, y + 1.95, z - .27, z + .27, shade(basalt, .9)); addPolyFrustum(b, { cx: x * WX, cz: z, y0: y + 1.95, y1: y + 2.3, r0: .46, r1: .12, sides: 4, hex: HUE.tile }); }

// Three-door outer gate at the foot of the yard.
const g0 = ground(0, S) + .3, gx = [-3.3, -1.15, 1.15, 3.3];
addBox(b, -3.75, 3.75, g0 - 1, g0, S - 1.35, S + 1.35, pale); steps(b, { u: 0, w: 3, edge: S + 1.33, y0: g0 - .42, y1: g0, n: 2, hex: pale, base: g0 - 1 });
for (const x of gx) for (const z of [-.95, .95]) column(b, x, S + z, g0, g0 + 2.35, .125, { hex: red, foot: pale, footH: .12, sides: 8 });
for (const side of ['front', 'back']) {
  const w = wallFrame(side, .05, 0, S), e = wallFrame(side, .95, 0, S);
  bar(b, e, -3.5, 3.5, g0 + 2.12, g0 + 2.36, -.09, .09, green);
  for (const i of [0, 2]) {                    // side doors shut, boards over a dark backing
    const c = (gx[i] + gx[i + 1]) / 2, h = (gx[i + 1] - gx[i]) / 2 - .1;
    panel(b, w, c - h - .05, c + h + .05, g0 + .1, g0 + 2, -.03, shade(0x74382b, .55));
    for (let j = 0; j < 8; j++) panel(b, w, c - h + j * h / 4 + .012, c - h + (j + 1) * h / 4 - .012, g0 + .12, g0 + 1.95, 0, jitter(b, 0x74382b, .1));
    for (const y of [.4, 1.55]) bar(b, w, c - h, c + h, g0 + y, g0 + y + .1, 0, .045, dark);
  }
  bar(b, w, -3.3, 3.3, g0 + 1.95, g0 + 2.12, -.04, .08, red); panel(b, w, -3.3, 3.3, g0 + 2.1, g0 + 2.95, 0, plaster); for (const [u, v] of [[-3.3, -1.1], [1.1, 3.3]]) bar(b, w, u, v, g0, g0 + .12, -.04, .08, dark);
}
// The middle pair stands open towards the yard.
for (const s of BOTH) for (let j = 0; j < 4; j++) addBox(b, s * 1.02 - .035, s * 1.02 + .035, g0 + .12, g0 + 1.95, S - .1 - (j + 1) * .25 + .01, S - .1 - j * .25, jitter(b, 0x74382b, .1), 0, { bottom: true });
for (const s of BOTH) addBox(b, s * 1.13 - .06, s * 1.13 + .06, g0, g0 + 2, S - .09, S + .09, red);
for (const s of ['left', 'right']) { const w = wallFrame(s, 3.3, 0, S); rubble(w, -.95, .95, g0, g0 + 1.7, { d: .14 }); panel(b, w, -.95, .95, g0 + 1.7, g0 + 2.5, 0, plaster); addQuad(b, w(-1.1, g0 + 2.5, 0), w(1.1, g0 + 2.5, 0), w(.12, g0 + 3.2, 0), w(-.12, g0 + 3.2, 0), 0x6d4434); }
tiledRoof(b, { cx: 0, cz: S, X: 4.3, Z: 1.95, gx: 4.3, eave: g0 + 2.35, ridge: g0 + 3.4, lift: .16, sag: .25, pitch: .54, seg: 2, thick: .1, ridgeH: .34, ridgeW: .3, rafters: { step: .72, r: .055, hex: 0x4b6b5c, inset: .9, tip: 0xb9ab8c, flying: false } });
// Stone path from the gate to the steps, laid on the slope.
for (let z = 8.5; z < 11; z += .62) for (const s of BOTH) { const y = Math.max(ground(0, z), ground(0, z + .6)) + .03; addQuad(b, [s > 0 ? .02 : -.95, y, z + .59], [s > 0 ? .95 : -.02, y, z + .59], [s > 0 ? .95 : -.02, y, z], [s > 0 ? .02 : -.95, y, z], jitter(b, pale, .1)); }
if (process.env.TERRAIN) for (let x = -24; x < 24; x += 2) for (let z = -24; z < 24; z += 2) addQuad(b, [x, ground(x, z + 2), z + 2], [x + 2, ground(x + 2, z + 2), z + 2], [x + 2, ground(x + 2, z), z], [x, ground(x, z), z], 0x77705c);
addBox(b, -3, 3, 0, 1.4, -3, 3, basalt); // footing down to the pivot level
await finishModel(b, id, { fine: .8 });
