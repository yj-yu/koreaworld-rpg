// Bongjeongsa Manseru, Andong. The gate pavilion at the front of the temple yard, 5 by 3 bays under a
// gable roof with single eaves, two storeys high from outside and one from the yard, a door in the
// middle bay below, wooden floor and plain railing above, straight cut brackets, a black board with
// the name in white (Encyclopedia of Korean Culture E0067173; built in 1680). Roof outline, place and direction
// from the map footprint of 15 by 8.5 m (ODbL). Estimated from general knowledge of the building:
// bay widths, all heights, stairs, plank end walls, drum and fish, wind boards, bare wood colours.
import { createLeveled, addBox, addPolyFrustum, edge, tube } from '../leveled-kit.mjs';
import { giwaRoof, body, steps, place, tone, outEdges, boxPts } from './hanok.mjs';
import { brackets, nameBoard, flatRail, fieldstone } from './temple.mjs';

export const F = { ry: -.073 };
const W = 6.3, D = 2.9, G0 = -.3, FL = 2.85, CT = 2.35, B = -2.2, T0 = -5.2, X0 = 7.4, Z1 = 4.6;
const xs = [-W, -3.9, -1.4, 1.4, 3.9, W], zs = [-D, -.95, .95, D];
export function build() {
  const L = createLeveled({ flat: true, seed: 16, matte: { rough: .9, metal: 0 } });
  place(L, F, () => {
    const { b, d } = L, wood = 0x73675a, dark = 0x5a5046;
    // Front terrace with the stairs from the temple road, higher yard behind.
    for (const [p, q, n] of [[[-X0, Z1], [-1.55, Z1], 1], [[1.55, Z1], [X0, Z1], 2]]) fieldstone(b, edge(p, q, -1), { y0: -4.4, y1: G0, row: .72, seed: n });
    for (const s of [-1, 1]) { fieldstone(b, edge([s * X0, Z1], [s * X0, B], -s), { y0: -4.4, y1: G0, row: .9, seed: 5 + s }); addBox(b, s * 1.55, s * X0, G0 - .06, G0, B, Z1 + .04, 0xa89f8c); }
    addBox(b, -1.55, 1.55, G0 - .06, G0, B, Z1 - .3, 0xa89f8c);
    steps(b, -1.35, 1.35, Z1 - .3, Z1 + 3.9, -2.5, G0, 11, 0xa49c8e);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) addBox(b, s * 1.35, s * 1.62, -4.6, G0 + .06 - k * .78, Z1 - .3 + k * 1.4, Z1 + 1.1 + k * 1.4, tone(0x968e81, k % 2 ? 1 : .93));
    for (const s of [-1, 1]) {
      fieldstone(b, edge([s * 1.3, B], [s * X0, B], -s), { y0: G0, y1: CT, row: .68, seed: 8 + s });
      fieldstone(b, edge([s * 1.3, T0], [s * 1.3, B], -s), { y0: G0, y1: CT, row: .68, seed: 11 + s });
      fieldstone(b, edge([s * X0, B], [s * X0, T0], -s), { y0: -1.6, y1: CT, row: 1, seed: 14 + s });
      addBox(b, s * 1.25, s * X0, CT, CT + .08, T0, B + .06, 0xaca390);
    }
    b.pushQuad(0, [-X0, CT, T0], [X0, CT, T0], [X0, -1.5, T0], [-X0, -1.5, T0], 0x978d79, [0, 0, -1]);
    steps(b, -1.3, 1.3, T0, -.7, G0 + .02, CT + .06, 10, 0xa49c8e);
    // Lower posts, rough and thick, on tall field stones.
    for (const x of xs) for (const z of zs) {
      const up = z < B ? CT : G0; if (up === CT && Math.abs(x) < 1.5) { addPolyFrustum(b, { cx: x, cz: z, y0: CT, y1: FL, r0: .24, r1: .22, sides: 7, hex: wood, capTop: false }); continue; }
      const st = up === CT ? .1 : .42; addPolyFrustum(b, { cx: x, cz: z, y0: up, y1: up + st, r0: .42, r1: .33, sides: 6, hex: 0x99917f }); addPolyFrustum(b, { cx: x, cz: z, y0: up + st, y1: FL - .1, r0: .25, r1: .22, sides: 7, hex: wood, capTop: false });
    }
    // Door frame in the middle bay, its two plank leaves standing open.
    addBox(b, -1.2, 1.2, FL - .72, FL - .5, D - .1, D + .1, dark, 0, { bottom: true }); for (const s of [-1, 1]) { addBox(b, s * 1.02, s * 1.2, G0, FL - .7, D - .1, D + .1, dark); addBox(b, s * .96, s * 1.03, G0 + .1, FL - .75, D - 1.05, D - .1, tone(wood, .9)); }
    const R = .3;
    for (const x of xs) addBox(b, x - .13, x + .13, FL - .5, FL - .16, -D - .3, D + .5, dark, 0, { bottom: true, top: false });
    for (const z of zs) addBox(b, -W - .3, W + .3, FL - .42, FL - .16, z - .12, z + .12, tone(dark, .92), 0, { bottom: true, top: false });
    addBox(b, -W - .2, W + .2, FL - .16, FL, -D - .2, D + R, 0x7f7262, 0, { bottom: true });
    for (let i = 1; i < 24; i++) { const x = -W - .2 + i * (2 * W + .4) / 24; d.pushQuad(0, [x - .012, FL + .005, D + R], [x + .012, FL + .005, D + R], [x + .012, FL + .005, -D - .2], [x - .012, FL + .005, -D - .2], 0x584838); }
    // Upper storey: open to the front and the yard, plank walls with shutters at both ends.
    const head = FL + 2.55, opt = { plaster: 0xc6bba3 };
    body(L, { xs, zs, y0: FL - .1, y1: head, r: .2, wood, base: .1, head: .32, footing: wood, opt, sides: { left: ['plank', 'plank', 'plank'], right: ['plank', 'plank', 'plank'] } });
    for (let i = 0; i < 5; i++) flatRail(L, [xs[i] + .2, D + .02], [xs[i + 1] - .2, D + .02], { y: FL });
    for (const z of [-.95, .95]) for (const x of [-3.9, -1.4, 1.4, 3.9]) addPolyFrustum(b, { cx: x, cz: z, y0: FL, y1: head + .3, r0: .2, r1: .18, sides: 6, hex: tone(wood, .85), capTop: false });
    const cx = xs.map(x => x + W);
    brackets(L, { x0: -W, x1: W, z0: -D, z1: D, y0: head, y1: head + .62, out: .4, tiers: 2, spots: { front: cx, back: cx, left: [], right: [] }, skip: ['left', 'right'], arm: 0x806e5b, panel: 0xc2b79f, purlin: 0x6e5a49, plate: 0x6a5646, tip: 0x97836b, w: .16 });
    b.pushQuad(0, [-W, head + .75, -D], [W, head + .75, -D], [W, head + .75, D], [-W, head + .75, D], 0x6b5a49, [0, -1, 0]);
    for (const x of xs) addBox(d, x - .13, x + .13, head + .36, head + .7, -D, D, dark, 0, { bottom: true, top: false });
    const g = { X: 7.5, Z: 4.25, y: head + .5, h: 2.65 };
    giwaRoof(L, { ...g, kind: 'matbae', wx: W, wz: D, lift: .32, ridgeLift: .22, nu: 8, gap: .55, flat: true, rafters: .45, rafterR: .06, soffit: 0x75654f, rafter: 0x5e4f40, gable: 0xc6bba3, ornament: .42, ridgeH: .46 });
    // Wind boards hanging under both gables.
    const f = t => .6 * t + .4 * t * t, Y = t => g.y + .1 + g.h * f(t);
    for (const s of [-1, 1]) { const x = s * (g.X - .12), z = t => g.Z * (1 - t), lo = head - .35;
      for (const q of [-1, 1]) for (const [p, r] of [[.3, .5], [.5, .75], [.75, 1]]) b.pushQuad(0, [x, lo, q * z(p)], [x, Y(p) - .2, q * z(p)], [x, Y(r) - .2, q * z(r)], [x, lo, q * z(r)], 0x706352, [s, 0, 0]);
      for (let v = -2.75; v < 2.9; v += .42) d.pushQuad(0, [x + s * .02, lo, v - .03], [x + s * .02, Y(1 - Math.abs(v) / g.Z) - .4, v - .03], [x + s * .02, Y(1 - Math.abs(v) / g.Z) - .4, v + .03], [x + s * .02, lo, v + .03], 0x574738, [s, 0, 0]); }
    // Drum and wooden fish on the open floor.
    addPolyFrustum(b, { cx: 4.9, cz: 0, y0: FL + .5, y1: FL + 1.5, r0: .52, r1: .52, sides: 10, hex: 0x8a4b38 }); addPolyFrustum(b, { cx: 4.9, cz: 0, y0: FL + 1.5, y1: FL + 1.52, r0: .47, r1: .47, sides: 10, hex: 0xc4b79a });
    for (const s of [-1, 1]) addBox(b, 4.9 + s * .35 - .06, 4.9 + s * .35 + .06, FL, FL + .55, -.4, .4, dark);
    tube(b, [[-5.7, FL + 1.65, .3], [-5.2, FL + 1.7, .3], [-4.4, FL + 1.66, .3], [-3.7, FL + 1.82, .3]], u => .09 + .15 * Math.sin(Math.min(1, u * 1.25) * Math.PI), 0x6f7f6d, { sides: 6 });
    nameBoard(L, { text: '萬歲樓', w: 2, h: .7, face: (u, v, o) => [u, head - .14 + v, D + .5 + o + v * .28 - .12], frame: 0x6e5a46 });
  });
  return L;
}
const q = (x0, x1, z0, z1, h, low) => ({ pts: boxPts(F, x0, x1, z0, z1), h, ...(low == null ? {} : { low }) });
export const coll = [
  q(-X0, X0, B, Z1, G0), q(-X0, -1.3, T0, B, CT + .08), q(1.3, X0, T0, B, CT + .08),
  ...Array.from({ length: 5 }, (_, i) => q(-1.35, 1.35, Z1 - .4, Z1 + 3.9 - i * .84, +(-2.1 + i * .42).toFixed(2))),
  ...Array.from({ length: 5 }, (_, i) => q(-1.3, 1.3, T0, -.7 - i * .9, +(.25 + i * .53).toFixed(2))),
  q(-W - .2, W + .2, -D - .2, D + .3, FL, FL - .16), q(-W - .1, -W + .1, -D, D, 6.4, FL), q(W - .1, W + .1, -D, D, 6.4, FL),
  ...xs.flatMap(x => [-.95, .95, D].map(z => q(x - .23, x + .23, z - .23, z + .23, FL - .2))),
];
