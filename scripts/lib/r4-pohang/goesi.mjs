// Goesi village: the head house of the Yeongyang Nam clan, a square court house
// with a men's hall standing out to the south, its shrine, the next court house
// and the tile capped earth walls. x east, z south, true size.
import { createLeveled, addBox, addPolyFrustum, addStrut, edge, mulberry32 } from '../leveled-kit.mjs';
import { place, giwaRoof, body, steps, outEdges, masonry, tone, balustrade, C } from './hanok.mjs';

// Ground heights (m) every 10 m, x -40..20, z -30..30, from the public DEM.
const DEM = [
  [10.5, 11.0, 11.1, 10.8, 10.2, 10.1, 10.4],
  [11.1, 11.6, 11.7, 11.4, 10.9, 10.7, 11.0],
  [11.3, 11.9, 12.3, 12.3, 11.9, 11.8, 12.1],
  [11.3, 12.0, 12.7, 13.1, 13.1, 13.1, 13.4],
  [11.3, 12.0, 13.0, 13.9, 14.3, 14.4, 14.7],
  [11.0, 12.0, 13.3, 14.5, 15.5, 16.0, 16.3],
  [10.8, 12.0, 13.3, 14.8, 16.6, 17.7, 18.5],
];
export const Y0 = 13.1;
export const ground = (x, z) => {
  const u = Math.max(0, Math.min(5.999, (x + 40) / 10)), v = Math.max(0, Math.min(5.999, (z + 30) / 10)), i = u | 0, j = v | 0, f = u - i, g = v - j;
  return (DEM[j][i] * (1 - f) + DEM[j][i + 1] * f) * (1 - g) + (DEM[j + 1][i] * (1 - f) + DEM[j + 1][i + 1] * f) * g - Y0;
};
export const HEAD = { x: 1.55, z: -3.2, y: 1.05, ry: -.044 }, NEXT = { x: -24.95, z: 17.3, y: .25, ry: -.271 }, SHRINE = { x: 5.8, z: 16.1, y: 2.35, ry: Math.PI / 2 - .05 };
const ROOF = { flat: true, rafters: .9, gap: .7, ribW: .11, lift: .22, ridgeLift: .12, ornament: 0, ridgeH: .34, ridgeW: .3, nu: 2 };
const WOOD = { wood: 0x75604a };

/** Dark seam between floor boards. */
const seamZ = (b, x, y, z0, z1) => b.pushQuad(0, [x - .012, y, z0], [x + .012, y, z0], [x + .012, y, z1], [x - .012, y, z1], 0x6b5238, [0, 1, 0]);

/** Stone base: plain sides and cap far off, coursed blocks close up. */
function terrace({ b, d }, x0, x1, z0, z1, y0, y1, { seed, floor }) {
  outEdges(x0, x1, z0, z1).forEach((e, i) => { e.quad(b, 0, e.len, y0, y1 - .16, 0, 0x8b8579); masonry({ pushQuad: (...a) => a[5] === C.joint || d.pushQuad(...a) }, e, { y0: y0 + .7, y1: y1 - .16, course: .52, len: 1.9, seed: seed + i }); e.bar(b, -.06, e.len + .06, y1 - .16, y1, -.4, .06, 0xb3ada2); });
  b.pushQuad(0, [x0 + .3, y1 - .005, z0 + .3], [x0 + .3, y1 - .005, z1 - .3], [x1 - .3, y1 - .005, z1 - .3], [x1 - .3, y1 - .005, z0 + .3], floor, [0, 1, 0]);
}

/** Court house: four wings round a yard. W by D outside, wings d1 (back), d2 deep. */
function court(L, { W, D, d1 = 4.7, d2 = 3.7, base, eave = 2.95, gate, full = true, seed = 1 }) {
  const { b, d } = L, w = W / 2, h = D / 2, f = .45, opt = { ...WOOD, bars: full ? 4 : 1, slats: full ? [.3, .6] : [] }, lite = true;
  terrace(L, -w - .7, w + .7, -h - .7, h + .7, base, 0, { seed: 3 + seed, floor: 0xa89c84 });
  const bays = (a, c, n) => Array.from({ length: n + 1 }, (_, i) => a + (c - a) * i / n), R = { ...ROOF, ribs: true, ...(full ? {} : { rafters: 0, gap: 1.05, ribW: .15 }) };
  // Women's quarters at the back: kitchen, room, three bay open hall, room.
  body(L, { xs: bays(-w, w, 6), zs: [-h, -h + d1], y0: f, y1: eave + .55, r: .15, lite, wood: WOOD.wood, opt, sides: { front: ['plank', 'door', 'open', 'open', 'open', 'door'], back: ['plank', 'window', 'plank', 'plank', 'plank', 'window'], left: 'plaster', right: 'plaster' } });
  const x1 = -w + W / 3, x2 = -w + W * 5 / 6;
  addBox(b, x1, x2, .1, f + .12, -h + .2, -h + d1 + .15, 0x9a7a54); for (let i = 1; i < 16; i++) seamZ(d, x1 + (x2 - x1) * i / 16, f + .125, -h + .2, -h + d1 + .15);
  addBox(b, -w, x1, 0, f + .02, -h + .1, -h + d1 - .1, 0x9c9383); addBox(b, x2, w, 0, f + .02, -h + .1, -h + d1 - .1, 0x9c9383);
  for (const x of [x1, x2]) b.pushQuad(0, [x, f, -h + .1], [x, eave + .5, -h + .1], [x, eave + .5, -h + d1 - .1], [x, f, -h + d1 - .1], C.plaster, [x === x1 ? 1 : -1, 0, 0]);
  place(L, { z: -h + d1 / 2 }, () => giwaRoof(L, { ...R, X: w + .75, Z: d1 / 2 + 1, y: eave + .5, h: 1.95, kind: 'matbae', wx: w, wz: d1 / 2, nu: full ? 4 : 2 }));
  // Side wings.
  for (const s of [-1, 1]) {
    const len = D - d1 - d2, zc = -h + d1 + len / 2, xs = s < 0 ? [-w, -w + d2] : [w - d2, w];
    body(L, { xs, zs: bays(zc - len / 2, zc + len / 2, 2), y0: f, y1: eave + .1, r: .13, lite, wood: WOOD.wood, opt, sides: { left: s < 0 ? ['window', 'plaster'] : ['door', 'plank'], right: s < 0 ? ['plank', 'door'] : ['plaster', 'window'] } });
    addBox(b, xs[0], xs[1], 0, f + .02, zc - len / 2, zc + len / 2, 0x9c9383);
    place(L, { x: (xs[0] + xs[1]) / 2, z: zc, ry: Math.PI / 2 }, () => giwaRoof(L, { ...R, X: len / 2 + 1.2, Z: d2 / 2 + .8, y: eave + .05, h: 1.5, kind: 'matbae', wx: len / 2 + 1.1, wz: d2 / 2 }));
  }
  // Front wing with the gate bay: plank leaves standing open.
  const n = 6, xs = bays(-w, w, n), z0 = h - d2, side = xs.slice(1).map((_, i) => i === gate ? 'open' : ['window', 'plaster', 'door', 'open', 'plank', 'plaster'][i]);
  body(L, { xs, zs: [z0, h], y0: f - .3, y1: eave + .1, r: .13, lite, wood: WOOD.wood, opt, sides: { front: side, back: xs.slice(1).map((_, i) => i === gate ? 'open' : i % 2 ? 'plank' : 'plaster').reverse(), left: 'plaster', right: 'plaster' } });
  const g0 = xs[gate], g1 = xs[gate + 1];
  addBox(b, -w, g0, 0, f, z0 + .1, h - .1, 0x9c9383); addBox(b, g1, w, 0, f, z0 + .1, h - .1, 0x9c9383);
  for (const [x, s] of [[g0, 1], [g1, -1]]) {
    b.pushQuad(0, [x, 0, z0], [x, eave, z0], [x, eave, h], [x, 0, h], C.plaster, [s, 0, 0]);
    const X = x + s * .22, Z = h - 1.2; addBox(b, X - .035, X + .035, .12, eave - .35, Z - 1.1, Z, 0x6f5a43); for (const y of [.6, 1.4, 2.1]) addBox(d, X + s * .035, X + s * .08, y, y + .12, Z - 1.05, Z - .05, 0x54432f);
  }
  addBox(b, g0, g1, 0, .14, h - .35, h - .1, 0x6f5a43);
  place(L, { z: h - d2 / 2 }, () => giwaRoof(L, { ...R, X: w + .75, Z: d2 / 2 + .85, y: eave + .05, h: 1.55, kind: 'matbae', wx: w, wz: d2 / 2, nu: full ? 4 : 2 }));
  // Yard: step stone, jar stand, chimney.
  addBox(b, x1 + .5, x2 - .5, 0, .3, -h + d1 + .5, -h + d1 + 1, C.granite);
  if (full) for (let i = 0; i < 5; i++) { const x = w - d2 - .7 - (i % 3) * .55, z = -h + d1 + 1.7 + (i > 2 ? .55 : 0), r = .2 + (i * 7 % 3) * .035; addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: r * 1.7, r0: r * .65, r1: r, sides: 7, hex: 0x5a4334, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: r * 1.7, y1: r * 2.6, r0: r, r1: r * .72, sides: 7, hex: 0x5a4334 }); addPolyFrustum(d, { cx: x, cz: z, y0: r * 2.6, y1: r * 2.85, r0: r * .85, r1: r * .3, sides: 7, hex: 0x4b382c }); }
  addBox(b, -w - .62, -w - .1, 0, 2.6, -h + 1.2, -h + 1.8, 0xa58a6d); addBox(b, -w - .72, -w, 2.6, 2.72, -h + 1.1, -h + 1.9, C.tileDark); addBox(d, -w - .5, -w - .22, 2.72, 2.98, -h + 1.35, -h + 1.65, 0x4a4540);
}

/** Men's hall in front of the wing: open timber floor on posts, hip and gable roof. */
function mens(L) {
  const { b, d } = L, x0 = -6.1, x1 = -.75, z0 = 7.5, z1 = 14.7, f = 1, base = -.9;
  terrace(L, x0 - .6, x1 + .6, z0 - .5, z1 + .6, base - 1, .02, { seed: 9, floor: 0xa89c84 });
  const zs = [z0, z0 + 2.4, z0 + 4.8, z1];
  body(L, { xs: [x0, (x0 + x1) / 2, x1], zs, y0: .05, y1: 3.55, r: .16, wood: WOOD.wood, lite: true, sides: {} });
  // Raised floor, room at the back, plank wall to the west.
  addBox(b, x0 - .25, x1 + .25, f - .22, f, z0, z1 + .3, 0x9a7a54, 0, { bottom: true });
  for (let i = 1; i < 14; i++) d.pushQuad(0, ...[[x0 - .25, -1], [x1 + .25, -1], [x1 + .25, 1], [x0 - .25, 1]].map(([x, k]) => [x, f + .006, z0 + 2.4 + i * .36 + k * .012]), 0x6b5238, [0, 1, 0]);
  body(L, { xs: [x0, (x0 + x1) / 2, x1], zs: [z0, z0 + 2.4], y0: f, y1: 3.5, r: .12, lite: true, wood: WOOD.wood, opt: { ...WOOD, lit: true, bars: 5, slats: [.25, .5, .75] }, sides: { front: ['door', 'door'], left: 'window', right: 'door' } });
  const P = [[x0 - .15, f, z0 + 2.5], [x0 - .15, f, z1 + .2], [x1 + .15, f, z1 + .2], [x1 + .15, f, z0 + 4.8]]; balustrade(L, P, { wood: WOOD.wood, h: .5 });
  addBox(b, x1 + .35, x1 + 1.05, 0, .4, z0 + 2.9, z0 + 4.3, C.granite);
  // Name board, blank.
  addBox(b, (x0 + x1) / 2 - .75, (x0 + x1) / 2 + .75, 2.75, 3.2, z1 + .16, z1 + .22, 0x3b3a36); addBox(d, (x0 + x1) / 2 - .65, (x0 + x1) / 2 + .65, 2.83, 3.12, z1 + .22, z1 + .235, 0xc9c0a8);
  place(L, { x: (x0 + x1) / 2, z: (z0 + z1) / 2 - .4, ry: Math.PI / 2 }, () => giwaRoof(L, { ...ROOF, X: (z1 - z0) / 2 + 1.5, Z: (x1 - x0) / 2 + 1.05, y: 3.5, h: 2, g: .5, lift: .35, kind: 'paljak', wx: (z1 - z0) / 2 + .4, wz: (x1 - x0) / 2, nu: 4, ornament: .2 }));
  steps(b, 1.9, 4.4, 8.3, 9.2, -.75, 0, 3);
}

/** Earth wall with stones bedded in rows and a tile cap, stepped along the slope. */
export const WALLS = [
  [[-10.8, -13.5], [-10.8, 21.5]], [[-10.8, 21.5], [-2.6, 21.5]], [[1.2, 21.5], [12.6, 21.5]], [[12.6, 21.5], [12.6, -12.5]], [[12.6, -12.5], [8.5, -12.9]],
];
export const pieces = WALLS.flatMap(([p, q]) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 5.2)); return Array.from({ length: n }, (_, i) => { const a = [0, 1].map(k => p[k] + (q[k] - p[k]) * i / n), c = [0, 1].map(k => p[k] + (q[k] - p[k]) * (i + 1) / n); return { a, c, top: Math.max(ground(...a), ground(...c)) + 1.5 }; }); });
function fence(L) {
  const { b, d } = L, rng = mulberry32(12);
  for (const { a, c, top } of pieces) {
    const lo = Math.min(ground(...a), ground(...c)) - 1.2, foot = lo + 1.15;
    for (const s of [-1, 1]) {
      const e = edge(a, c, s), W = .24;
      e.quad(b, 0, e.len, lo, foot + .45, W + .05, 0x8a8071); e.quad(b, 0, e.len, foot + .45, top, W, 0xa98d68);
      for (let k = 0; k < 5; k++) { const w = e.len / 4; if (s < 0 && k < 4) e.quad(d, k * w + .05, (k + 1) * w - .04 - rng() * .1, foot - .1 + rng() * .06, foot + .4, W + .06, tone(0x9c9486, .85 + rng() * .3)); }
      if (s < 0) for (let y = foot + .62; y < top - .15; y += .42) for (let k = 0; k < 3; k++) { const w = e.len / 3, x = (k + .15 + rng() * .3) * w, r = .16 + rng() * .14; e.quad(d, x - r, x + r, y - .06, y + .05, W + .012, tone(0x968c7d, .85 + rng() * .3)); }
      // Tile cap slope.
      const P = (t, y, o) => e.p(t * e.len, y, o); b.pushQuad(0, P(-.01, top - .04, .5), P(1.01, top - .04, .5), P(1.01, top + .24, .04), P(-.01, top + .24, .04), C.tile, [P(0, 0, 1)[0] - P(0, 0, 0)[0], 1.5, P(0, 0, 1)[2] - P(0, 0, 0)[2]]);
      b.pushQuad(0, P(-.01, top - .04, .5), P(1.01, top - .04, .5), P(1.01, top - .02, W - .02), P(-.01, top - .02, W - .02), C.woodDark, [0, -1, 0]);
      const m = Math.round(e.len / .7); for (let k = 0; k < m; k++) { const t = (k + .5) / m, q = .08 / e.len; d.pushQuad(0, P(t - q, top - .01, .51), P(t + q, top - .01, .51), P(t + q, top + .28, .04), P(t - q, top + .28, .04), C.rib, [P(0, 0, 1)[0] - P(0, 0, 0)[0], 1.5, P(0, 0, 1)[2] - P(0, 0, 0)[2]]); }
      e.quad(b, 0, e.len, top + .2, top + .36, .08, C.tileDark);
    }
    const e = edge(a, c, 1); b.pushQuad(0, e.p(0, top + .36, -.08), e.p(e.len, top + .36, -.08), e.p(e.len, top + .36, .08), e.p(0, top + .36, .08), C.tileDark, [0, 1, 0]);
    for (const [s, k] of [[0, -1], [e.len, 1]]) { b.pushQuad(0, e.p(s, lo, -.24), e.p(s, lo, .24), e.p(s, top, .24), e.p(s, top, -.24), 0xa08562, [e.dx * k, 0, e.dz * k]); b.pushTri(0, e.p(s, top - .04, -.5), e.p(s, top - .04, .5), e.p(s, top + .3, 0), C.tileDark, [e.dx * k, 0, e.dz * k]); }
  }
}

function shrine(L) {
  const { b } = L, X = 2.9, Z = 1.9;
  terrace(L, -X - .6, X + .6, -Z - .6, Z + 1.1, -1.9, 0, { seed: 21, floor: 0xa89c84 });
  body(L, { xs: [-X, -X / 3, X / 3, X], zs: [-Z, Z], y0: .05, y1: 2.7, r: .14, lite: true, wood: 0x7c4a38, opt: { wood: 0x7c4a38, bars: 3, slats: [.5] }, sides: { front: 'door', back: 'plaster', left: 'plaster', right: 'plaster' } });
  giwaRoof(L, { ...ROOF, X: X + .8, Z: Z + 1.1, y: 2.75, h: 1.45, kind: 'matbae', wx: X, wz: Z, rafters: 0 });
}

export function goesi() {
  const L = createLeveled({ seed: 41, flat: true, emissive: [1, .8, .5], matte: { rough: .86, metal: 0 } });
  place(L, HEAD, () => { court(L, { W: 15.6, D: 15, base: -2.6, gate: 3 }); mens(L); });
  place(L, NEXT, () => court(L, { W: 11.9, D: 13.4, d1: 4.2, d2: 3.4, base: -2.2, gate: 2, full: false, seed: 5 }));
  place(L, SHRINE, () => shrine(L)); fence(L);
  return L;
}
