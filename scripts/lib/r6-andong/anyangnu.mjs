// Buseoksa Anyangnu, Yeongju. Published: rebuilt 1576, two-storey gate pavilion of 3 by 2 bays with
// multi-arm brackets; it stands on the tenth stone platform, 4.4 m high, whose stairs are 3.15 m
// wide below and 2.63 m above at 35 degrees, and the platform of Muryangsujeon behind it is 2.3 m
// higher (Encyclopedia of Korean Culture E0024295; koreascience.kr JAKO201020733088056; heritage
// notice of 2022). Place and direction from the map footprint. Estimated: column spacing, storey
// heights, roof size, how far the platform walls run, colours.
import { createLeveled, addBox, addPolyFrustum, edge } from '../leveled-kit.mjs';
import { C, giwaRoof, body, steps, place, tone, outEdges, boxPts } from './hanok.mjs';
import { brackets, spread, nameBoard, gyeja, fieldstone } from './temple.mjs';

export const F = { ry: -.2145 };
const W = 3.75, D = 2.4, FL = 3.05, CT = 2.4, B = -3.1;
export function build() {
  const L = createLeveled({ flat: true, seed: 12, matte: { rough: .88, metal: 0 } });
  place(L, F, () => {
    const { b, d } = L, wood = 0x674c3e, xs = [-W, -1.35, 1.35, W], zs = [-D, 0, D];
    // Lower platform: fieldstone face with the stairs in the middle.
    const Z1 = 4.3, X0 = 8.6;
    for (const [p, q, n] of [[[-X0, Z1], [-1.65, Z1], 1], [[1.65, Z1], [X0, Z1], 2]]) fieldstone(b, edge(p, q, -1), { y0: -4.4, y1: -.02, row: .8, seed: n });
    for (const s of [-1, 1]) fieldstone(b, edge([s * X0, Z1], [s * X0, B], -s), { y0: -4.4, y1: -.02, row: .95, seed: 5 + s });
    for (const s of [-1, 1]) addBox(b, s * 1.65, s * X0, -.02, .06, B, Z1, 0xa89f8c);
    addBox(b, -1.65, 1.65, -.02, .06, B, Z1 - .3, 0xa89f8c);
    steps(b, -1.4, 1.4, Z1 - .3, Z1 + 5.7, -4.35, .04, 18, 0xa49c8e);
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) addBox(b, s * 1.4, s * 1.72, -5.2, .12 - k * .88, Z1 - .3 + k * 1.2, Z1 + .9 + k * 1.2, tone(0x968e81, k % 2 ? 1 : .93));
    // Court terrace behind, cut by the stairs that come up under the floor.
    const T0 = -5.6;
    for (const s of [-1, 1]) {
      fieldstone(b, edge([s * 1.25, B], [s * X0, B], -s), { y0: 0, y1: CT, row: .75, seed: 8 + s });
      fieldstone(b, edge([s * 1.25, T0], [s * 1.25, B], -s), { y0: 0, y1: CT, row: .8, seed: 11 + s });
      fieldstone(b, edge([s * X0, B], [s * X0, T0], -s), { y0: -1.5, y1: CT, row: 1, seed: 14 + s });
      addBox(b, s * 1.2, s * X0, CT, CT + .1, T0, B + .08, 0xaca390);
    }
    // Earth bank from the terrace edge down to the ground of the court.
    b.pushQuad(0, [-X0, CT + .02, T0], [X0, CT + .02, T0], [X0 - 1, -.6, T0 - 4.6], [-X0 + 1, -.6, T0 - 4.6], 0x94896f, [0, 1, -.6]);
    for (const s of [-1, 1]) b.pushTri(0, [s * X0, CT, T0], [s * X0, -1.5, T0], [s * (X0 - 1), -.6, T0 - 4.6], 0x857b64, [s, 0, 0]);
    steps(b, -1.25, 1.25, T0, -1.9, .06, CT + .08, 9, 0xa49c8e);
    // Lower storey: posts on rough stones, floor beams.
    for (const x of xs) for (const z of zs) {
      if (z === 0 && Math.abs(x) < 3) continue;
      addPolyFrustum(b, { cx: x, cz: z, y0: .04, y1: .32, r0: .46, r1: .36, sides: 7, hex: 0x99917f }); addPolyFrustum(b, { cx: x, cz: z, y0: .3, y1: FL - .1, r0: .24, r1: .21, sides: 8, hex: wood, capTop: false });
    }
    for (const z of zs) addBox(b, -W - .3, W + .3, FL - .5, FL - .16, z - .13, z + .13, tone(wood, .9), 0, { bottom: true });
    for (const x of xs) addBox(b, x - .12, x + .12, FL - .42, FL - .16, -D - .85, D + .85, tone(wood, .85), 0, { bottom: true });
    const R = .92; addBox(b, -W - R, W + R, FL - .16, FL, -D - R, D + R, 0x7b634c, 0, { bottom: true });
    for (let i = 1; i < 22; i++) d.pushQuad(0, ...[[-.012, D + R], [.012, D + R], [.012, -D - R], [-.012, -D - R]].map(([o, z]) => [-W - R + i * (2 * W + 2 * R) / 22 + o, FL + .005, z]), 0x574434);
    // Upper storey: open on all sides, railing set out on the floor edge, gap at the back.
    const head = FL + 2.55, r = .2;
    body(L, { xs, zs, y0: FL - .1, y1: head, r, wood, base: .1, head: .32, footing: wood, sides: {}, inner: false });
    const X = W + R - .1, Z = D + R - .1;
    gyeja(L, [[-1, FL, -Z], [-X, FL, -Z], [-X, FL, Z], [X, FL, Z], [X, FL, -Z], [1, FL, -Z]], { h: .78, wood: 0x7a5946, gap: 1.05, sides: -1 });
    // The gaps between the bracket sets stay open: seen from below they draw seated figures.
    const sp = [2, 2, 2], sd = [1, 1], all = { front: spread(xs, sp), back: spread(xs, sp), left: spread(zs, sd), right: spread(zs.slice().reverse(), sd) };
    brackets(L, { x0: -W, x1: W, z0: -D, z1: D, y0: head, y1: head + 1.15, out: .7, tiers: 3, spots: all, arm: 0x5f7a6b, panel: null, purlin: 0x75493a, plate: 0x6c4936, tip: 0xb39b68, w: .15 });
    b.pushQuad(0, [-W, head + 1.12, -D], [W, head + 1.12, -D], [W, head + 1.12, D], [-W, head + 1.12, D], 0x6d5846, [0, -1, 0]);
    for (const z of [-1.2, 0, 1.2]) addBox(d, -W, W, head + .86, head + 1.1, z - .1, z + .1, 0x6a4a3a, 0, { bottom: true, top: false });
    outEdges(-W, W, -D, D).forEach((e, i) => { const c = i % 2 ? [0, D, 2 * D] : [0, W - 1.35, W + 1.35, 2 * W]; for (let k = 0; k + 1 < c.length; k++) for (const s of [c[k] + .28, c[k + 1] - .58]) [0x55776a, 0xa9603f].forEach((h, m) => e.quad(d, s + m * .15, s + m * .15 + .13, head - .3, head - .04, .125, h)); });
    giwaRoof(L, { X: 5.75, Z: 4.4, y: head + 1.02, h: 2.75, g: .52, wx: W, wz: D, lift: .6, ridgeLift: .26, nu: 8, gap: .58, flat: true, rafters: .4, rafterR: .055, soffit: 0x6e5c4a, rafter: 0x55695b, gable: 0x9b8060, ornament: .5, ridgeH: .46 });
    // Boards: the gate name below, the temple name above.
    nameBoard(L, { text: '安養門', w: 1.75, h: .68, face: (u, v, o) => [u, FL - .98 + v, D + .2 + o + v * .2], frame: 0x6e5a46 });
    nameBoard(L, { text: '浮石寺', w: 1.75, h: .72, face: (u, v, o) => [u, head - .16 + v, D + .92 + o + v * .3 - .2], frame: 0x6e5a46 });
  });
  return L;
}
const q = (x0, x1, z0, z1, h, low) => ({ pts: boxPts(F, x0, x1, z0, z1), h, ...(low == null ? {} : { low }) });
export const coll = [
  ...Array.from({ length: 5 }, (_, i) => q(-7.8, 7.8, -9 + i * .72, -5.5, +(.35 + i * .45).toFixed(2))),
  q(-8.6, 8.6, B, 4.3, .06), q(-8.6, -1.25, -5.6, B, CT + .1), q(1.25, 8.6, -5.6, B, CT + .1),
  ...Array.from({ length: 9 }, (_, i) => q(-1.4, 1.4, 4, 9.98 - i * .66, +(-4.1 + i * .49).toFixed(2))),
  ...Array.from({ length: 5 }, (_, i) => q(-1.25, 1.25, -5.6, -2.3 - i * .74, +(.58 + i * .48).toFixed(2))),
  q(-W - .92, W + .92, -D - .92, D + .92, FL, FL - .16),
  ...[-W, -1.35, 1.35, W].flatMap(x => [-D, D].map(z => q(x - .22, x + .22, z - .22, z + .22, FL - .2))),
];
