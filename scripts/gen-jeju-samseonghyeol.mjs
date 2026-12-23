// Samseonghyeol, Jeju (Historic Site): Samseongjeon shrine behind the sacred
// hollow with its three holes, basalt walls and old trees bowed to the holes.
// The Encyclopedia of Korean Culture gives the triangular layout, girths of
// about 1.8 m and 0.9 m for the holes, the wall, red gate, stele and shrine.
// All other sizes are estimated and the grounds are compressed to the present footprint.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addTri, bar, brackets, column, finishModel, jitter, latticeDoors, paintedBeam, panel, paving, shade, startModel, steps, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { LAVA, LAVA_DARK, lavaWall, oldTree } from './lib/jeju-kit.mjs';

const b = startModel(134), id = 'jeju-samseonghyeol', G = 1.5;
// Shrine hall, three bays by two, with an open front aisle.
const cz = -6.45, X = 4.2, Z = 2.3, F = 2.3, H = 4.75, red = 0x7a3a2c, green = 0x40705d;
stoneBase(b, -5, 5, 0, F, cz - 3.1, cz + 3.1, { course: .4, block: .95, hex: LAVA });
paving(b, -4.95, 4.95, cz - 3.05, cz + 3.05, F + .02, { size: 1, hex: 0x77736c });
for (const u of [-2.8, 0, 2.8]) steps(b, { u, w: 1.7, edge: cz + 3.16, y0: G, y1: F, n: 3, tread: .3, base: 0, hex: 0x73706a });
const xs = [-X, -1.5, 1.5, X];
for (const x of xs) for (const z of [-Z, .9, Z]) if (z !== .9 || Math.abs(x) < 9) column(b, x, cz + z, F, H, .17, { hex: red, foot: LAVA, footH: .16, head: green });
for (const [side, U, dist, bays, sets] of [['front', X, Z, 3, 6], ['back', X, Z, 3, 6], ['left', Z, X, 2, 3], ['right', Z, X, 2, 3]]) {
  const f = wallFrame(side, dist, 0, cz);
  paintedBeam(b, f, U + .15, H - .42, .32, { bays, hex: green, d: .12 });
  bar(b, f, -U - .3, U + .3, H - .08, H + .06, -.18, .2, red);
  brackets(b, f, U, H + .06, .66, { sets, levels: 2, reach: .2, size: .15, colors: [green, red], tip: 0xc79a55 });
  panel(b, f, -U, U, H + .72, H + 1.3, -.05, HUE.redDark);
}
const inner = wallFrame('front', .9, 0, cz);
for (let i = 0; i < 3; i++) {
  latticeDoors(b, inner, xs[i] + .2, xs[i + 1] - .2, F + .16, H - .75, { leaves: i === 1 ? 4 : 2, vert: 5, horiz: 8, solid: .34, frame: red, lat: 0x4a2a20 });
  bar(b, inner, xs[i] + .12, xs[i + 1] - .12, F, F + .16, -.1, .1, red);
  panel(b, inner, xs[i] + .15, xs[i + 1] - .15, H - .75, H - .4, .02, HUE.plaster);
  const back = wallFrame('back', Z, 0, cz);
  panel(b, back, xs[i] + .12, xs[i + 1] - .12, F, H - .4, -.03, HUE.plaster);
  bar(b, back, xs[i] + .12, xs[i + 1] - .12, F + 1.05, F + 1.17, -.03, .04, red);
}
for (const s of ['left', 'right']) {
  const f = wallFrame(s, X, 0, cz), k = s === 'left' ? 1 : -1, a = Math.min(-Z * k, .9 * k), c = Math.max(-Z * k, .9 * k);
  panel(b, f, a, c, F + .85, H - .4, -.03, HUE.plaster);
  panel(b, f, a, c, F, F + .85, -.03, 0x7b6a5a);
  for (const y of [F + .8, F + 1.75]) bar(b, f, a, c, y, y + .11, -.03, .05, red);
  bar(b, f, (a + c) / 2 - .06, (a + c) / 2 + .06, F, H - .4, -.03, .05, red);
}
const face = wallFrame('front', Z, 0, cz);
bar(b, face, -.8, .8, H + .06, H + .68, .42, .5, 0x2c3a33);
panel(b, face, -.7, .7, H + .14, H + .6, .512, 0x1e2320);
addBox(b, -X, X, H + .1, H + .14, cz - Z, cz + Z, 0x5b3a2c, 0, { bottom: true });
tiledRoof(b, { X: 6.1, Z: 4.05, cz, eave: 5.02, ridge: 8.42, gx: 3.9, zg: 1.85, lift: .42, pitch: .5, seg: 3, rollR: .085, ridgeH: .42, ridgeW: .32, gable: 0x7a4335, rafters: { step: .64, r: .072, hex: green, inset: 1.5, tip: 0xcdb98f } });

// Sacred hollow: a grassy rim falling to the three holes in a triangle.
const C = [0, 4.75], R = 5.9, grass = 0x56643f, holes = [[0, 3.5, .3], [-1.3, 5.6, .16], [1.3, 5.6, .16]];
const lie = r => G + .1 + .5 * Math.min(1, (r / R)) ** 2, N = 34, rings = [0, .8, 1.6, 2.4, 3.2, 4, 4.8, 5.5];
const spot = (r, k) => { const a = k / N * Math.PI * 2; return [C[0] + Math.cos(a) * r, lie(r), C[1] + Math.sin(a) * r]; };
for (let j = 1; j < rings.length; j++) for (let k = 0; k < N; k++)
  addQuad(b, spot(rings[j], k + 1), spot(rings[j], k), spot(rings[j - 1], k), spot(rings[j - 1], k + 1), jitter(b, grass, .13));
for (const [x, z, r] of holes) {
  const y = lie(Math.hypot(x, z - C[1])), n = 16, p = (k, q, h) => { const a = k / n * Math.PI * 2, w = q * (1 + .1 * Math.sin(k * 2.1 + x)); return [x + Math.cos(a) * w, h, z + Math.sin(a) * w]; };
  for (let k = 0; k < n; k++) {
    // Turf lip, worn earth, then the dark mouth just above the real ground.
    addQuad(b, p(k + 1, r + .95, y - .02), p(k, r + .95, y - .02), p(k, r + .3, y + .1), p(k + 1, r + .3, y + .1), jitter(b, 0x5d6a43, .12));
    addQuad(b, p(k + 1, r + .3, y + .1), p(k, r + .3, y + .1), p(k, r, y + .07), p(k + 1, r, y + .07), jitter(b, 0x57523b, .1));
    addQuad(b, p(k + 1, r, y + .07), p(k, r, y + .07), p(k, r * .62, y + .03), p(k + 1, r * .62, y + .03), jitter(b, 0x3a3429, .12));
  }
  addPolyFrustum(b, { cx: x, cz: z, y0: y + .02, y1: y + .035, r0: r * .68, r1: r * .68, sides: 14, hex: 0x151312 });
}
// Tufts in the hollow.
for (let i = 0; i < 116; i++) {
  const a = b.rng() * 6.283, r = 1 + b.rng() * 4.2, x = C[0] + Math.cos(a) * r, z = C[1] + Math.sin(a) * r;
  if (holes.some(h => Math.hypot(x - h[0], z - h[1]) < h[2] + .4)) continue;
  const y = lie(r) - .02;
  for (let k = 0; k < 4; k++) {
    const t = b.rng() * 6.283, w = .022, h = .09 + b.rng() * .13, dx = Math.cos(t) * w, dz = Math.sin(t) * w, l = .05 + b.rng() * .07;
    addTri(b, [x - dx, y, z - dz], [x + dx, y, z + dz], [x + dz * l / w, y + h, z - dx * l / w], jitter(b, 0x66754a, .25));
  }
}
// Round basalt wall, open at the front where a low offering stone stands.
const arc = (a0, a1, r, n, o = C) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [o[0] + Math.cos(a) * r, o[1] + Math.sin(a) * r]; });
lavaWall(b, arc(102, 438, R - .1, 24), .75, 1.6, { t: .46, size: .5, course: .3 });
for (const s of BOTH) { addBox(b, s * 1.36 - .2, s * 1.36 + .2, .7, G + 1.02, 10.32, 10.72, 0x716d66); addBox(b, s * 1.36 - .25, s * 1.36 + .25, G + 1.02, G + 1.13, 10.27, 10.77, 0x7f7a72); }
for (const y of [.34, .7]) addBox(b, -1.16, 1.16, G + y, G + y + .08, 10.48, 10.56, 0x6d6a65, 0, { bottom: true });
// Red spiked gate in front, then the capped stele of the holes inside the wall.
for (const s of BOTH) {
  addPolyFrustum(b, { cx: s * 1.55, cz: 11.35, y0: .9, y1: G + .4, r0: .24, r1: .2, sides: 8, hex: 0x7a766f });
  addPolyFrustum(b, { cx: s * 1.55, cz: 11.35, y0: G + .4, y1: G + 4.3, r0: .13, r1: .1, sides: 8, hex: 0x7d3a2d });
}
for (const [y, w] of [[3.35, 1.95], [3.85, 1.85]]) addBox(b, -w, w, G + y, G + y + .12, 11.29, 11.41, 0x7d3a2d, 0, { bottom: true });
for (let i = 0; i < 11; i++) { const u = -1.3 + i * .26; addPolyFrustum(b, { cx: u, cz: 11.35, y0: G + 3.25, y1: G + 4.7 + (i === 5 ? .3 : 0), r0: .035, r1: .02, sides: 4, hex: 0x84402f }); }
addBox(b, -3.15, -2.05, G, G + .55, 8.15, 8.85, 0x6b6862); addBox(b, -2.93, -2.27, G + .55, G + 1.95, 8.38, 8.62, 0x8b877f);
addBox(b, -3.08, -2.12, G + 1.95, G + 2.08, 8.22, 8.78, 0x5f5c58); addPolyFrustum(b, { cx: -2.6, cz: 8.5, y0: G + 2.08, y1: G + 2.35, r0: .55, r1: .16, sides: 4, hex: 0x5f5c58 });
// Paved way round the hollow, stele and lanterns.
for (const s of BOTH) {
  addBox(b, s * 3.4 - .3, s * 3.4 + .3, 0, G + .9, -2.35, -1.75, LAVA_DARK);
  addPolyFrustum(b, { cx: s * 3.4, cz: -2.05, y0: G + .9, y1: G + 1, r0: .44, r1: .4, sides: 6, hex: 0x6f6b65 });
  for (const [x, z] of [[-.19, -.19], [.19, -.19], [.19, .19], [-.19, .19]]) addBox(b, s * 3.4 + x - .05, s * 3.4 + x + .05, G + 1, G + 1.36, -2.05 + z - .05, -2.05 + z + .05, 0x6f6b65);
  addBox(b, s * 3.4 - .14, s * 3.4 + .14, G + 1, G + 1.34, -2.19, -1.91, 0xf0d9a4, GLOW);
  addPolyFrustum(b, { cx: s * 3.4, cz: -2.05, y0: G + 1.36, y1: G + 1.62, r0: .5, r1: .12, sides: 6, hex: 0x5f5c58, capBot: true });
}
// Outer basalt wall round the back of the shrine and the old trees.
lavaWall(b, arc(168, 372, 12.35, 20, [0, 0]), .6, 2.05, { t: .55, size: .85, course: .41 });
for (const s of BOTH) {
  oldTree(b, s * 9.1, .2, 1.3, { h: 7.2, spread: 2.9, lean: [-s * 1.1, .9], leaves: 300, blobs: 10 });
  oldTree(b, s * 8.9, 5.9, 1.3, { h: 5.4, spread: 2.3, lean: [-s * .9, .1], leaves: 170, blobs: 7, hex: s > 0 ? 0x4a6338 : 0x38523a });
  oldTree(b, s * 8.7, -5.6, 1.3, { h: 5.6, spread: 2, lean: [s * .2, .3], leaves: 130, blobs: 5, hex: 0x46603a });
}
await finishModel(b, id, { fine: 1 });
