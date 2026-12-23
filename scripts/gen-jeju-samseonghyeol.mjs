// Samseonghyeol, Jeju (Historic Site): the three holes in a round grassy hollow
// inside a low basalt wall, with the red spiked gate and the stele on its north
// side; east of it, on one axis, the Samseongjeon shrine hall and its three-door
// gate in a walled court. Hall and gate follow mapped outlines of 20 x 12.6 m and
// 10 x 6 m, the hollow the clearing in the trees seen from the air. Triangular
// layout and girths of the holes (1.8 m, 0.9 m) are published; bays, heights and
// all other sizes are estimates. +Z faces east; pivot ground is y = 4.5.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addTri, bar, brackets, column, finishModel, jitter, latticeDoors, paintedBeam, panel, paving, shade, startModel, steps, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { LAVA, LAVA_DARK, lavaFace } from './lib/jeju-kit.mjs';

const b = startModel(134), id = 'jeju-samseonghyeol', P = 4.5;
// Terrain under the plan, 5 m grid in model axes (x -20..20, z -45..30).
const DEM = [
  [-0.8, -0.7, -0.8, -1.0, -1.5, -2.1, -2.7, -3.6, -4.5],
  [-0.3, -0.1, -0.2, -0.6, -1.1, -1.8, -2.4, -3.2, -3.9],
  [0.0, 0.2, 0.1, -0.2, -0.8, -1.4, -2.0, -2.7, -3.4],
  [0.2, 0.4, 0.3, 0.0, -0.4, -0.9, -1.5, -2.2, -2.8],
  [0.4, 0.4, 0.4, 0.3, 0.1, -0.3, -0.9, -1.6, -2.3],
  [0.5, 0.5, 0.5, 0.4, 0.3, 0.0, -0.5, -1.2, -1.8],
  [0.5, 0.5, 0.5, 0.5, 0.4, 0.3, -0.3, -0.9, -1.6],
  [0.5, 0.5, 0.5, 0.5, 0.4, 0.2, -0.4, -1.0, -1.6],
  [0.3, 0.3, 0.3, 0.3, 0.3, 0.1, -0.5, -1.1, -1.7],
  [-0.0, 0.0, 0.1, 0.1, 0.0, -0.2, -0.8, -1.4, -2.0],
  [-0.3, -0.3, -0.3, -0.2, -0.4, -0.6, -1.2, -1.8, -2.4],
  [-0.6, -0.6, -0.5, -0.5, -0.7, -1.0, -1.6, -2.2, -2.7],
  [-0.9, -0.9, -0.8, -0.8, -1.0, -1.4, -2.0, -2.5, -3.1],
  [-1.2, -1.2, -1.1, -1.1, -1.4, -1.8, -2.4, -2.9, -3.4],
  [-1.6, -1.5, -1.5, -1.5, -1.7, -2.2, -2.7, -3.2, -3.7],
  [-1.9, -1.8, -1.8, -1.9, -2.1, -2.5, -3.0, -3.5, -3.8],
];
const ground = (x, z) => { const a = Math.max(0, Math.min(7.999, (x + 20) / 5)), c = Math.max(0, Math.min(14.999, (z + 45) / 5)), i = Math.floor(a), j = Math.floor(c), u = a - i, v = c - j; return P + (DEM[j][i] * (1 - u) + DEM[j][i + 1] * u) * (1 - v) + (DEM[j + 1][i] * (1 - u) + DEM[j + 1][i + 1] * u) * v; };
const red = 0x7a3a2c, green = 0x40705d;

// Shrine hall, five bays by three, with an open front aisle on a basalt base.
const X = 7.5, Z = 4, F = P + .75, H = F + 3.35, xs = [-7.5, -4.6, -1.7, 1.7, 4.6, 7.5], q = 1.7;
stoneBase(b, -8.7, 8.7, 0, F, -5.2, 5.2, { course: .46, block: 1.8, hex: LAVA });
paving(b, -8.6, 8.6, -5.1, 5.1, F + .02, { size: 2.4, hex: 0x77736c });
for (const u of [-4.6, 0, 4.6]) steps(b, { u, w: 2, cheek: u === 0, edge: 5.26, y0: P - .35, y1: F, n: 5, tread: .31, base: P - 1.6, hex: 0x73706a });
for (const x of xs) for (const z of [-Z, q, Z]) column(b, x, z, F, H, .19, { hex: red, foot: LAVA, footH: .16, head: z === Z ? green : null, sides: 7 });
for (const [side, U, dist, bays, sets] of [['front', X, Z, 5, 10], ['back', X, Z, 5, 5], ['left', Z, X, 2, 2], ['right', Z, X, 2, 2]]) {
  const f = wallFrame(side, dist);
  if (side === 'back') bar(b, f, -U - .15, U + .15, H - .44, H - .1, -.02, .12, green); else paintedBeam(b, f, U + .15, H - .44, .34, { bays, hex: green, d: .12, motif: [red, 0xc79a55, HUE.white] });
  bar(b, f, -U - .3, U + .3, H - .08, H + .06, -.18, .2, red);
  brackets(b, f, U, H + .06, .62, { sets, levels: 1, reach: .24, size: .17, colors: [green, red], tip: 0xc79a55 });
  panel(b, f, -U, U, H + .68, H + 1.3, -.05, HUE.redDark);
}
const inner = wallFrame('front', q), back = wallFrame('back', Z);
for (let i = 0; i < 5; i++) {
  const l = xs[i], r = xs[i + 1];
  latticeDoors(b, inner, l + .2, r - .2, F + .16, H - .7, { leaves: i === 2 ? 4 : 2, vert: 3, horiz: 4, solid: .34, frame: red, lat: 0x4a2a20 });
  bar(b, inner, l + .12, r - .12, F, F + .16, -.1, .1, red); panel(b, inner, l + .15, r - .15, H - .7, H - .4, .02, HUE.plaster);
  panel(b, back, l + .12, r - .12, F, H - .4, -.03, HUE.plaster); for (const y of [1.05, 2.1]) bar(b, back, l + .12, r - .12, F + y, F + y + .12, -.03, .04, red);
}
for (const s of ['left', 'right']) {
  const f = wallFrame(s, X), k = s === 'left' ? 1 : -1, a = Math.min(-Z * k, q * k), c = Math.max(-Z * k, q * k);
  panel(b, f, a, c, F + .95, H - .4, -.03, HUE.plaster); panel(b, f, a, c, F, F + .95, -.03, 0x7b6a5a);
  for (const y of [F + .9, F + 1.95]) bar(b, f, a, c, y, y + .11, -.03, .05, red); bar(b, f, (a + c) / 2 - .07, (a + c) / 2 + .07, F, H - .4, -.03, .05, red);
}
const face = wallFrame('front', Z);
bar(b, face, -1.05, 1.05, H - .02, H + .72, .46, .54, 0x2c3a33); panel(b, face, -.95, .95, H + .06, H + .64, .552, 0x1e2320);
signText(b, face, '삼성전', 0, H + .13, .44, { d: .57, hex: 0xd8d0b4, gap: .16 });
addBox(b, -X, X, H + .1, H + .14, -Z, Z, 0x5b3a2c, 0, { bottom: true });
tiledRoof(b, { X: 9.7, Z: 6.15, eave: H + .34, ridge: H + 4.5, gx: 6.6, zg: 2.9, lift: .5, pitch: .97, seg: 3, rollR: .12, ridgeH: .5, ridgeW: .36, gable: 0x7a4335, rafters: { step: 1.2, r: .09, hex: green, inset: 1.9, tip: 0xcdb98f, flying: false } });

// Three-door gate of the court.
{
  const cz = 23.3, g = P - 1.15, e = 2.95, W = 3.9, D = 1.35, f = wallFrame('front', 0, 0, cz), k = wallFrame('back', 0, 0, cz);
  stoneBase(b, -4.6, 4.6, g - 1.4, g, cz - 2.3, cz + 2.3, { course: .46, block: 2, hex: LAVA });
  for (const w of [f, k]) { bar(b, w, -4.4, 4.4, g - 1.2, g - .12, 2.3, 2.75, 0x73706a); }
  for (const x of [-W, -1.35, 1.35, W]) for (const z of [-D, 0, D]) column(b, x, cz + z, g, g + e, .16, { hex: red, foot: LAVA, footH: .14, sides: 7 });
  for (const [w, d] of [[f, D], [k, D]]) { bar(b, w, -W - .3, W + .3, g + e - .3, g + e, d - .1, d + .12, green); }
  for (const [u, w] of [[-2.62, 2.2], [0, 2.3], [2.62, 2.2]]) for (const s of BOTH) {
    const l = u + (s < 0 ? -w / 2 : .02), r = u + (s < 0 ? -.02 : w / 2);
    for (const n of [f, k]) { panel(b, n, l, r, g + .12, g + 2.35, .05, 0x7e3b2c); for (const y of [.5, 1.25, 2]) bar(b, n, l, r, g + y, g + y + .1, .05, .09, 0x5f2c21); }
  }
  for (const n of [f, k]) bar(b, n, -W, W, g + 2.35, g + e - .28, 0, .06, 0x8a4a38);
  for (const s of BOTH) panel(b, wallFrame(s > 0 ? 'right' : 'left', W, 0, cz), -D, D, g, g + e, 0, HUE.plaster);
   
  tiledRoof(b, { X: 5.1, Z: 2.95, cz, eave: g + e + .1, ridge: g + e + 2.1, gx: 5.1, zg: 1.4, lift: .22, pitch: .95, seg: 2, rollR: .11, ridgeH: .38, ridgeW: .3, gable: 0xc9c2b2, rafters: { step: 1, r: .075, hex: green, inset: 1.3, flying: false } });
}

// Basalt wall that steps with the ground, with loose cap stones.
function wall(points, h, { t = .55, sink = .9, course = .7, size = 2.2, step = 5 } = {}) {
  for (let i = 1; i < points.length; i++) {
    const [p, r] = [points[i - 1], points[i]], len = Math.hypot(r[0] - p[0], r[1] - p[1]), n = Math.max(1, Math.round(len / step)), dx = (r[0] - p[0]) / len, dz = (r[1] - p[1]) / len;
    for (let j = 0; j < n; j++) {
      const s0 = j * len / n, l = len / n, at = s => ground(p[0] + dx * s, p[1] + dz * s), y = Math.min(at(s0), at(s0 + l)), top = Math.max(at(s0), at(s0 + l)) + h;
      const f = (u, v, d = 0) => [p[0] + dx * (s0 + u) - dz * d, v, p[1] + dz * (s0 + u) + dx * d], k = (u, v, d = 0) => f(l - u, v, -d);
      for (const w of [f, k]) lavaFace(b, w, -.03, l + .03, y - .15, top, t / 2, { course, size });
      addQuad(b, f(0, y - sink, t / 2), f(l, y - sink, t / 2), f(l, y - .1, t / 2), f(0, y - .1, t / 2), LAVA_DARK); addQuad(b, k(0, y - sink, t / 2), k(l, y - sink, t / 2), k(l, y - .1, t / 2), k(0, y - .1, t / 2), LAVA_DARK);
      for (let u = 0; u < l - .1;) { const v = Math.min(l, u + size * (.8 + b.rng() * .7)); const y1 = top + .1 + b.rng() * .1, w = t / 2 + .04, c = jitter(b, LAVA, .2); addQuad(b, f(u, top, w), f(v, top, w), f(v, y1, w), f(u, y1, w), c); addQuad(b, f(u, y1, w), f(v, y1, w), f(v, y1, -w), f(u, y1, -w), c); addQuad(b, f(v, top, -w), f(u, top, -w), f(u, y1, -w), f(v, y1, -w), c); u = v; }
      if (j === 0 && i === 1) addQuad(b, f(0, y - .2, -t / 2), f(0, y - .2, t / 2), f(0, top, t / 2), f(0, top, -t / 2), LAVA_DARK);
      if (j === n - 1 && i === points.length - 1) addQuad(b, f(l, y - .2, t / 2), f(l, y - .2, -t / 2), f(l, top, -t / 2), f(l, top, t / 2), LAVA_DARK);
    }
  }
}
wall([[4.6, 23.3], [12.6, 23.3], [12.6, -8.2], [1.4, -8.2]], 1.75); wall([[-4.6, 23.3], [-12.6, 23.3], [-12.6, -8.2], [-1.4, -8.2]], 1.75);
// Three-lane stone way from the gate to the hall, and the way on to the holes.
const way = (x0, x1, z0, z1, n, hex, up) => { for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, c = z0 + (z1 - z0) * (i + 1) / n - .04; addQuad(b, [x0, ground(x0, c) + up, c], [x1, ground(x1, c) + up, c], [x1, ground(x1, a) + up, a], [x0, ground(x0, a) + up, a], jitter(b, hex, .08)); } };
way(-.95, .95, 7, 20.6, 11, 0x7f7b73, .16); for (const s of BOTH) way(Math.min(s * .98, s * 2.1), Math.max(s * .98, s * 2.1), 7, 20.6, 8, 0x716d66, .09);
way(-1.1, 1.1, -17.6, -8.6, 7, 0x767169, .09);
for (const s of BOTH) { // stone lanterns before the hall
  const x = s * 3.6, z = 9.4, G = ground(x, z);
  addBox(b, x - .3, x + .3, G - .3, G + .9, z - .3, z + .3, LAVA_DARK); addPolyFrustum(b, { cx: x, cz: z, y0: G + .9, y1: G + 1, r0: .44, r1: .4, sides: 6, hex: 0x6f6b65 });
  addBox(b, x - .19, x + .19, G + 1, G + 1.36, z - .19, z + .19, 0xf0d9a4, GLOW); for (const i of BOTH) for (const j of BOTH) addBox(b, x + i * .19 - .05, x + i * .19 + .05, G + 1, G + 1.36, z + j * .19 - .05, z + j * .19 + .05, 0x6f6b65);
  addPolyFrustum(b, { cx: x, cz: z, y0: G + 1.36, y1: G + 1.62, r0: .5, r1: .12, sides: 6, hex: 0x5f5c58, capBot: true });
}

// Sacred hollow: turf rising to the rim, the three holes in a triangle.
const C = [-.5, -29.4], R = 10.4, grass = 0x676b45, holes = [[1.9, 0, .29], [-1.5, -1.9, .15], [-1.5, 1.9, .15]];
const lie = (x, z) => ground(x, z) + .1 + .55 * Math.min(1, Math.hypot(x - C[0], z - C[1]) / R) ** 2, N = 32, rings = [0, 1.3, 2.6, 4.2, 6, 8, R];
const spot = (r, k) => { const a = k / N * Math.PI * 2, x = C[0] + Math.cos(a) * r, z = C[1] + Math.sin(a) * r; return [x, lie(x, z), z]; };
for (let j = 1; j < rings.length; j++) for (let k = 0; k < N; k += j < 3 ? 2 : 1) { const m = j < 3 ? 2 : 1; addQuad(b, spot(rings[j], k + m), spot(rings[j], k), spot(rings[j - 1], k), spot(rings[j - 1], k + m), jitter(b, grass, .1)); }
for (const [dx, dz, r] of holes) {
  const x = C[0] + dx, z = C[1] + dz, y = Math.max(...[0, 1, 2, 3].map(i => lie(x + Math.cos(i * 1.57) * (r + .5), z + Math.sin(i * 1.57) * (r + .5)))), n = 14, p = (k, w, h) => { const a = k / n * Math.PI * 2, v = w * (1 + .1 * Math.sin(k * 2.1 + x)); return [x + Math.cos(a) * v, h, z + Math.sin(a) * v]; };
  for (let k = 0; k < n; k++) {
    // Turf lip, worn earth, then the dark mouth just above the real ground.
    addQuad(b, p(k + 1, r + 1.1, y - .12), p(k, r + 1.1, y - .12), p(k, r + .3, y + .12), p(k + 1, r + .3, y + .12), jitter(b, 0x5d6a43, .12));
    addQuad(b, p(k + 1, r + .3, y + .12), p(k, r + .3, y + .12), p(k, r, y + .08), p(k + 1, r, y + .08), jitter(b, 0x57523b, .1));
    addQuad(b, p(k + 1, r, y + .08), p(k, r, y + .08), p(k, r * .62, y + .03), p(k + 1, r * .62, y + .03), jitter(b, 0x3a3429, .12));
  }
  addPolyFrustum(b, { cx: x, cz: z, y0: y + .02, y1: y + .035, r0: r * .68, r1: r * .68, sides: 12, hex: 0x151312 });
}
for (let i = 0; i < 24; i++) { // winter tufts
  const a = b.rng() * 6.283, r = 1 + b.rng() * 8.8, x = C[0] + Math.cos(a) * r, z = C[1] + Math.sin(a) * r;
  if (holes.some(h => Math.hypot(x - C[0] - h[0], z - C[1] - h[1]) < h[2] + .5)) continue;
  const y = lie(x, z) - .03;
  for (let k = 0; k < 2; k++) { const t = b.rng() * 6.283, w = .03, h = .14 + b.rng() * .18, dx = Math.cos(t) * w, dz = Math.sin(t) * w, l = .06 + b.rng() * .09; addTri(b, [x - dx, y, z - dz], [x + dx, y, z + dz], [x + dz * l / w, y + h, z - dx * l / w], jitter(b, 0x7d7a50, .25)); }
}
// Low round wall, open to the north where the offering stone stands.
const arc = Array.from({ length: 19 }, (_, i) => { const a = (9 + 342 * i / 18) * Math.PI / 180; return [C[0] + Math.cos(a) * (R + .15), C[1] + Math.sin(a) * (R + .15)]; });
wall(arc, 1.15, { t: .5, course: .42, size: 1.6, step: 9 });
const GN = ground(C[0] + R, C[1]);
for (const s of BOTH) { addBox(b, 9.75, 10.15, GN - .8, GN + 1.35, C[1] + s * 1.75 - .2, C[1] + s * 1.75 + .2, 0x716d66); addBox(b, 9.7, 10.2, GN + 1.35, GN + 1.47, C[1] + s * 1.75 - .25, C[1] + s * 1.75 + .25, 0x7f7a72); }
for (const y of [.5, .9]) addBox(b, 9.9, 9.99, GN + y, GN + y + .09, C[1] - 1.6, C[1] + 1.6, 0x6d6a65, 0, { bottom: true });
addBox(b, 7.4, 8.5, ground(8, C[1]) - .3, ground(8, C[1]) + .75, C[1] - .95, C[1] + .95, 0x6b6862);
// Red spiked gate and the capped stele of the holes, north of the wall.
{
  const x = 13.4, z = C[1], G = ground(x, z);
  for (const s of BOTH) { addPolyFrustum(b, { cx: x, cz: z + s * 1.8, y0: G - .8, y1: G + .45, r0: .28, r1: .24, sides: 8, hex: 0x7a766f }); addPolyFrustum(b, { cx: x, cz: z + s * 1.8, y0: G + .45, y1: G + 4.9, r0: .15, r1: .12, sides: 8, hex: 0x7d3a2d }); }
  for (const [y, w] of [[3.8, 2.25], [4.35, 2.15]]) addBox(b, x - .07, x + .07, G + y, G + y + .14, z - w, z + w, 0x7d3a2d, 0, { bottom: true });
  for (let i = 0; i < 11; i++) addPolyFrustum(b, { cx: x, cz: z - 1.5 + i * .3, y0: G + 3.7, y1: G + 5.3 + (i === 5 ? .35 : 0), r0: .04, r1: .022, sides: 4, hex: 0x84402f });
  const u = 11.6, v = z + 4.6, g = ground(u, v);
  addBox(b, u - .4, u + .4, g - .4, g + .5, v - .6, v + .6, 0x6b6862); addBox(b, u - .13, u + .13, g + .5, g + 2, v - .36, v + .36, 0x8b877f); addBox(b, u - .3, u + .3, g + 2, g + 2.13, v - .52, v + .52, 0x5f5c58); addPolyFrustum(b, { cx: u, cz: v, y0: g + 2.13, y1: g + 2.42, r0: .6, r1: .16, sides: 4, hex: 0x5f5c58 });
}
if (process.env.T) for (let i = -20; i < 20; i += 2.5) for (let j = -45; j < 30; j += 2.5) addQuad(b, [i, ground(i, j + 2.5), j + 2.5], [i + 2.5, ground(i + 2.5, j + 2.5), j + 2.5], [i + 2.5, ground(i + 2.5, j), j], [i, ground(i, j), j], 0x5a5b45);
await finishModel(b, id, { quantum: .002, fine: 1 });
