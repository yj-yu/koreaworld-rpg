// Hyangiram, Yeosu: Wontongbojeon, the main hall burnt in December 2009 and
// dedicated again in May 2012, with the row of roofs round its narrow court as
// seen from above: a second tiled hall to the north, a small tiled pavilion at
// the south end and a low orange roof behind. The mapped roof outline (13.5 by
// 9 m, long side towards the sea) sets the size of the main hall. Bays, brackets,
// heights and the use of the smaller buildings are estimates.
import { BOTH, HUE, addBox, addQuad, addTri, addPolyFrustum, bar, brackets, column, finishModel, jitter, latticeDoors, paintedBeam, panel, paving, shade, startModel, steps, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2012), id = 'yeosu-hyangiram';
const O = 12, T = O + .4, F = O + 2.1, H = F + 3.35, X = 4.35, Z = 2.95; // pivot ground, court, hall floor, column head
const stone = 0xa8a196, rock = 0x837b6e;

// Boulder: a jittered, squat shape with flat facets, sunk in the slope.
function boulder(cx, cy, cz, rx, ry, rz, hex = rock, n = 8) {
  const rings = [[-1, .8], [-.35, 1.02], [.25, .98], [.7, .72], [1, .3]], a0 = b.rng() * 6;
  const P = rings.map(([y, r]) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * Math.PI * 2, k = r * (.86 + b.rng() * .26); return [cx + Math.cos(a) * rx * k, cy + ry * (y + (b.rng() - .5) * .16), cz + Math.sin(a) * rz * k]; }));
  for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, c = jitter(b, hex, .13); addTri(b, P[j][i], P[j + 1][i], P[j + 1][k], c); addTri(b, P[j][i], P[j + 1][k], P[j][k], jitter(b, c, .04)); }
  for (let i = 1; i < n - 1; i++) addTri(b, P[4][0], P[4][i + 1], P[4][i], shade(hex, 1.08));
}

// Court on coursed retaining walls: shallow at the hall, deep on the sea side.
const wallHex = 0x958d80;
stoneBase(b, -11.6, 9, O - 8.2, T, 3.6, 14, { course: 1.4, block: 2.9, hex: wallHex, cap: .2, lip: .1 });
stoneBase(b, 9, 18.8, 0, T, 2.6, 13.2, { course: 1.4, block: 2.6, hex: 0x8f877a, cap: .2, lip: .1 });
stoneBase(b, -7.3, 7.3, O - 5, O + .95, -5.4, 3.7, { course: 1.5, block: 2.6, hex: wallHex, cap: .18, lip: .06 });
paving(b, -3.4, 8.9, 4.2, 13.9, T + .015, { size: 2.6, hex: 0xb0a78f, bed: false });
// Granite parapet with turtles along the sea side.
const rail = (x0, x1, z0, z1) => {
  const len = Math.max(x1 - x0, z1 - z0), n = Math.round(len / 4.4), alongX = x1 - x0 > z1 - z0;
  const box = (a, c, y0, y1, t, hex) => alongX ? addBox(b, x0 + a, x0 + c, y0, y1, z0 - t, z0 + t, hex) : addBox(b, x0 - t, x0 + t, y0, y1, z0 + a, z0 + c, hex);
  box(0, len, T, T + .2, .14, shade(stone, .95)); box(0, len, T + .82, T + 1, .17, shade(stone, 1.08));
  for (let i = 0; i <= n; i++) { const u = i * len / n; box(Math.max(0, u - .1), Math.min(len, u + .1), T + .2, T + .82, .1, jitter(b, stone, .06)); if (i < n) box(u + .3, u + len / n - .3, T + .3, T + .72, .05, jitter(b, 0x9c9589, .06)); }
  for (let i = 0; i < n; i += 2) { // turtle: shell, head and four feet, looking out to sea
    const u = (i + .5) * len / n, x = alongX ? x0 + u : x0, z = alongX ? z0 : z0 + u, y = T + 1, c = jitter(b, 0x8b857a, .1);
    addPolyFrustum(b, { cx: x, cz: z, y0: y + .03, y1: y + .2, r0: .2, r1: .1, sides: 6, hex: c });
    const [dx, dz] = alongX ? [0, .22] : [.22, 0];
    addBox(b, x + dx - .05, x + dx + .05, y + .06, y + .17, z + dz - .07, z + dz + .07, c);
    for (const t of BOTH) addBox(b, x - .19, x + .19, y, y + .05, z + t * .13 - .035, z + t * .13 + .035, c, 0);
  }
};
rail(-11.4, 8.9, 13.8, 13.8); rail(9.2, 18.6, 13, 13); rail(-11.4, -11.4, 5, 13.8);

// Podium, steps and the painted timber hall.
stoneBase(b, -5.4, 5.4, T - .1, F, -4.05, 4.05, { course: .62, block: 1.5, hex: stone, cap: .17 });
steps(b, { u: 0, w: 2.3, edge: 4.1, y0: T, y1: F, n: 8, tread: .29, hex: stone });
const red = 0x82392a, xs = [-X, -1.62, 1.62, X], zs = [-Z, 0, Z], green = 0x3c6f5b;
for (const x of xs) for (const z of zs) if (z || Math.abs(x) === X) column(b, x, z, F, H, .21, { hex: red, sides: 8, head: green });
addBox(b, -X, X, F, H + 1, -Z + .05, Z - .05, 0x6c4030);
for (const [side, U, dist, cols] of [['front', X, Z, xs], ['back', X, Z, xs], ['left', Z, X, zs], ['right', Z, X, zs]]) {
  const f = wallFrame(side, dist), front = side === 'front';
  bar(b, f, -U, U, F, F + .2, -.05, .14, red);
  for (let i = 0; i + 1 < cols.length; i++) {
    const a = cols[i] + .2, c = cols[i + 1] - .2, wide = c - a > 2.6;
    if (front || (side !== 'back' && i === (side === 'left' ? 1 : 0))) {
      latticeDoors(b, f, a, c, F + .2, H - .78, { leaves: front ? (wide ? 4 : 3) : 2, vert: 3, horiz: 4, solid: .26, frame: 0x7a4a32, lat: 0x3f6a58, lit: false, d: .02 });
      bar(b, f, a, c, H - .8, H - .68, 0, .1, red);
    } else {
      panel(b, f, a, c, F + .2, H - .5, .03, 0xcfc3a8);
      bar(b, f, a, c, F + 1.35, F + 1.52, .02, .12, red); bar(b, f, (a + c) / 2 - .08, (a + c) / 2 + .08, F + .2, H - .5, .02, .11, red);
      panel(b, f, a + .1, (a + c) / 2 - .16, F + .32, F + 1.25, .04, 0xb98f4c); panel(b, f, (a + c) / 2 + .16, c - .1, F + .32, F + 1.25, .04, 0xb98f4c);
    }
  }
  paintedBeam(b, f, U + .2, H - .62, .42, { bays: cols.length - 1, d: .19, hex: green, motif: [HUE.gold, HUE.teal, HUE.white] });
  bar(b, f, -U - .4, U + .4, H - .18, H + .02, -.2, .3, 0x8a4a33);
  paintedBeam(b, f, U + .35, H + .02, .14, { bays: cols.length - 1, d: .27, hex: 0x2f5f68, motif: [HUE.gold, HUE.red] });
  brackets(b, f, U, H + .16, 1, { sets: front ? 6 : 2, levels: 2, reach: .34, size: .19, colors: [0x3f7a63, 0x9a4a35, 0x2f6472], tip: 0xc99b4e, back: 0x8d5a3a });
}
// Name board with the public name of the hall.
const f = wallFrame('front', Z);
bar(b, f, -1.18, 1.18, H + .14, H + .98, .9, 1.02, 0x9c4a32);
panel(b, f, -1.06, 1.06, H + .24, H + .88, 1.032, 0x23262a);
signText(b, f, '원통보전', 0, H + .36, .4, { d: 1.045, hex: 0xc9a557, w: .12, gap: .14 });
tiledRoof(b, { X: 6.7, Z: 4.5, eave: H + 1.28, ridge: H + 4.35, gx: 4.35, zg: 2.15, lift: .62, sag: .3, pitch: 1.3, seg: 3, rollR: .1, ridgeH: .5, ridgeW: .36, gable: 0x9a5138, rafters: { step: 2.1, r: .11, hex: green, inset: 1.55, tip: 0xd8c8a0 } });

// Second hall on the north side of the court, long side to the sea.
{ const cx = 13.8, cz = 7.8, P = T + .7, E = P + 2.7, U = 3.9, W = 2.5; stoneBase(b, cx - U - .7, cx + U + .7, T - .1, P, cz - W - .7, cz + W + .7, { course: .4, block: 3, hex: stone, cap: .14 });
  addBox(b, cx - U, cx + U, P, E + .7, cz - W, cz + W, 0xcabfa6);
  for (const [side, dist, L, n] of [['front', W, U, 3], ['back', W, U, 3], ['left', U, W, 2], ['right', U, W, 2]]) { const f = wallFrame(side, dist, cx, cz), w = 2 * L / n; for (let i = 0; i <= n; i++) bar(b, f, -L + i * w - .13, -L + i * w + .13, P, E, 0, .14, red); bar(b, f, -L - .2, L + .2, E - .15, E + .2, 0, .2, green); bar(b, f, -L - .3, L + .3, E + .32, E + .62, 0, .34, 0x9a4a35); bar(b, f, -L, L, P, P + .18, 0, .12, red);
    for (let i = 0; i < n; i++) if (side === 'front' || (side === 'left' && i === 1)) latticeDoors(b, f, -L + i * w + .15, -L + (i + 1) * w - .15, P + .18, E - .2, { leaves: 2, vert: 2, horiz: 2, solid: .28, frame: 0x7a4a32, lat: 0x3f6a58, lit: false, d: .02 }); else panel(b, f, -L + i * w + .5, -L + (i + 1) * w - .5, P + .9, P + 1.9, .02, 0x6a4a35); }
  tiledRoof(b, { cx, cz, X: 5.4, Z: 3.9, eave: E + .72, ridge: E + 3.2, gx: 3.6, zg: 1.9, lift: .5, sag: .3, pitch: 1.75, seg: 2, ends: false, rollR: .1, ridgeH: .42, ridgeW: .32, gable: 0x9a5138 });
  steps(b, { u: cx, w: 2, edge: cz + W + .75, y0: T, y1: P, n: 3, tread: .3, hex: stone, cheek: false }); }
// Small open pavilion at the south end of the court, with the bell.
{ const cx = -7.7, cz = 9.2, P = T + .5, E = P + 3; stoneBase(b, cx - 2.7, cx + 2.7, T - .1, P, cz - 2.4, cz + 2.4, { course: .4, block: 5, hex: stone, cap: .14 });
  for (const i of BOTH) for (const k of BOTH) column(b, cx + i * 2.1, cz + k * 1.8, P, E, .17, { hex: red, sides: 8, head: green, footH: .15 });
  for (const [side, dist, L] of [['front', 1.8, 2.1], ['back', 1.8, 2.1], ['left', 2.1, 1.8], ['right', 2.1, 1.8]]) { const f = wallFrame(side, dist, cx, cz); paintedBeam(b, f, L + .2, E - .5, .34, { bays: 2, d: .15, hex: green, motif: [HUE.gold, HUE.teal] }); bar(b, f, -L - .3, L + .3, E - .1, E + .5, -.2, .3, 0x9a4a35); }
  addBox(b, cx - 2, cx + 2, E - .1, E + .1, cz - .15, cz + .15, red, 0, { bottom: true }); const bell = (y0, y1, r0, r1) => addPolyFrustum(b, { cx, cz, y0: P + y0, y1: P + y1, r0, r1, sides: 8, hex: 0x4d5346 }); bell(.75, .95, .62, .64); bell(.95, 2, .64, .56); bell(2, 2.35, .56, .3); bell(2.35, 2.9, .1, .1);
  tiledRoof(b, { cx, cz, X: 3.9, Z: 3.5, eave: E + .55, ridge: E + 2.8, gx: 2, zg: 1.5, lift: .5, sag: .3, pitch: 1.75, seg: 2, ends: false, rollR: .1, ridgeH: .38, ridgeW: .3, gable: 0x9a5138 }); }
// Low hut with an orange sheet roof behind the second hall.
{ const cx = 20.6, cz = -3, y = O + 3.2, W = 2.2, L = 3.6; stoneBase(b, cx - L - .3, cx + L + .3, O - 4.5, O + .7, cz - W - .3, cz + W + .3, { course: 1.2, block: 2, hex: 0x8f877a, cap: .2 }); addBox(b, cx - L, cx + L, O + .7, y, cz - W, cz + W, 0xb5ad9b); const e = L + .5, w = W + .6, o = 0xb4763f; for (const k of BOTH) { const v = [[cx - e, y - .1, cz + k * w], [cx + e, y - .1, cz + k * w], [cx + e, y + 1.2, cz], [cx - e, y + 1.2, cz]]; addQuad(b, ...(k > 0 ? v : v.reverse()), shade(o, k > 0 ? 1 : .94)); addTri(b, ...(k > 0 ? [[cx + L, y, cz + W], [cx + L, y, cz - W], [cx + L, y + 1.1, cz]] : [[cx - L, y, cz - W], [cx - L, y, cz + W], [cx - L, y + 1.1, cz]]), 0xb5ad9b); }
  const f = wallFrame('front', W, cx, cz); panel(b, f, -2.6, -1.4, O + .75, O + 2.8, .03, 0x6a4a35); for (const u of [0, 1.8]) panel(b, f, u, u + 1.1, O + 1.5, O + 2.5, .03, 0x4a5a60); }

// A stone lantern beside the steps, and the boulders that crowd the hall from behind.
{ const x = 3.4, z = 9.4, l = (y0, y1, r0, r1, c = stone, n = 8) => addPolyFrustum(b, { cx: x, cz: z, y0: T + y0, y1: T + y1, r0, r1, sides: n, hex: c }); l(0, .25, .42, .36); l(.25, 1.15, .15, .13); l(1.15, 1.35, .2, .36); l(1.35, 1.8, .24, .24, 0x6d665b, 4); l(1.8, 2.15, .52, .14); l(2.15, 2.4, .1, .03); }
boulder(-8.4, O + 1.6, -4.6, 2, 2.2, 1.9); boulder(-3.4, O + 1.4, -7, 2.8, 2.2, 1.4, 0x8c8476); boulder(2.6, O + 1, -7, 2.6, 2.4, 1.4, 0x7f786b); boulder(9.4, O - .2, -3.2, 2, 2.9, 2.4, 0x7b7467); boulder(13.8, O - 1.2, -.6, 2.5, 2.6, 2.2, 0x8c8476); boulder(-9.6, O, 1.2, 1.6, 2, 1.9, 0x837b6e);
await finishModel(b, id, { fine: 1, slack: .012 });
