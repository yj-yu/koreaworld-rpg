// Buseoksa bell pavilion (Beomjonggak), Yeongju. Published: two storeys, 3 bays wide and 4 deep, the
// short side is the front; the roof is hip and gable over the entrance and a plain gable at the other
// end; rebuilt in 1747; carved panels between the bracket sets; it stands on the seventh platform and
// the next one is 2.0 m higher, the axis turns 28 degrees between here and Anyangnu (Encyclopedia of
// Korean Culture E0024295; koreascience.kr JAKO201020733088056; heritage notice of 2022). Plan size
// and direction from the map footprint of 10.5 by 8 m. Estimated: which footprint it is (chosen by
// size, direction and the published turn), storey heights, roof overhang, drum and fish, colours.
import { createLeveled, addBox, addPolyFrustum, edge, lathe, tube } from '../leveled-kit.mjs';
import { giwaRoof, body, steps, place, tone, outEdges, boxPts } from './hanok.mjs';
import { brackets, nameBoard, gyeja, fieldstone, clip } from './temple.mjs';

export const F = { ry: -.692 };
const W = 3.6, D = 5.1, FL = 3.0, R = .75;
export function build() {
  const L = createLeveled({ flat: true, seed: 13, matte: { rough: .9, metal: 0 } });
  place(L, F, () => {
    const { b, d } = L, wood = 0x75604c, dark = 0x5d4a3a, xs = [-W, -1.3, 1.3, W], zs = [-D, -2.55, 0, 2.55, D];
    // Stone platform, stairs up to it, and the higher ground at the far end reached under the floor.
    const X0 = 5.6, Z1 = 6.6, B = -4.3, T0 = -7.4, CT = 1.95;
    for (const [p, q, n] of [[[-X0, Z1], [-1.7, Z1], 1], [[1.7, Z1], [X0, Z1], 2]]) fieldstone(b, edge(p, q, -1), { y0: -3.2, y1: 0, row: .7, seed: n });
    for (const s of [-1, 1]) { fieldstone(b, edge([s * X0, Z1], [s * X0, B], -s), { y0: -3.2, y1: 0, row: .9, seed: 5 + s }); addBox(b, s * 1.7, s * X0, -.02, .06, B, Z1 + .04, 0xa89f8c); }
    addBox(b, -1.7, 1.7, -.02, .06, B, Z1 - .3, 0xa89f8c);
    steps(b, -1.45, 1.45, Z1 - .3, Z1 + 3.4, -2.5, .04, 10, 0xa49c8e);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) addBox(b, s * 1.45, s * 1.75, -3.6, .1 - k * .85, Z1 - .3 + k * 1.24, Z1 + .94 + k * 1.24, tone(0x968e81, k % 2 ? 1 : .93));
    for (const s of [-1, 1]) {
      fieldstone(b, edge([s * 1.2, B], [s * X0, B], -s), { y0: 0, y1: CT, row: .65, seed: 8 + s });
      fieldstone(b, edge([s * 1.2, T0], [s * 1.2, B], -s), { y0: 0, y1: CT, row: .65, seed: 11 + s });
      fieldstone(b, edge([s * X0, B], [s * X0, T0], -s), { y0: -1.5, y1: CT, row: .9, seed: 14 + s });
      addBox(b, s * 1.15, s * X0, CT, CT + .08, T0, B + .06, 0xaca390);
      b.pushTri(0, [s * X0, CT, T0], [s * X0, -1.5, T0], [s * (X0 - 1), -.5, T0 - 3.6], 0x857b64, [s, 0, 0]);
    }
    b.pushQuad(0, [-X0, CT + .02, T0], [X0, CT + .02, T0], [X0 - 1, -.5, T0 - 3.6], [-X0 + 1, -.5, T0 - 3.6], 0x94896f, [0, 1, -.6]);
    steps(b, -1.2, 1.2, T0, -3.6, .06, CT + .06, 8, 0xa49c8e);
    // Lower storey: thick crooked posts on field stones, beams under the floor.
    for (const x of xs) for (const z of zs) {
      if (Math.abs(x) < 3 && Math.abs(z) < 1) continue;
      const up = z < B ? CT : 0;
      addPolyFrustum(d, { cx: x, cz: z, y0: up, y1: up + .3, r0: .48, r1: .36, sides: 7, hex: 0x99917f }); addPolyFrustum(b, { cx: x, cz: z, y0: up, y1: FL - .1, r0: .26, r1: .22, sides: 8, hex: wood, capTop: false });
    }
    for (const x of xs) addBox(b, x - .14, x + .14, FL - .5, FL - .16, -D - .6, D + .6, dark, 0, { bottom: true, top: false });
    for (const z of zs) addBox(b, -W - .6, W + .6, FL - .42, FL - .16, z - .12, z + .12, tone(dark, .92), 0, { bottom: true, top: false });
    addBox(b, -W - R, W + R, FL - .16, FL, -D - R, D + R, 0x83705a, 0, { bottom: true });
    for (let i = 1; i < 26; i++) { const z = -D - R + i * 2 * (D + R) / 26; d.pushQuad(0, [-W - R, FL + .005, z - .012], [-W - R, FL + .005, z + .012], [W + R, FL + .005, z + .012], [W + R, FL + .005, z - .012], 0x584838); }
    // Upper storey, open between the posts, with a railing on the floor edge.
    const head = FL + 2.5;
    body(L, { xs, zs, y0: FL - .1, y1: head, r: .19, wood, base: .1, head: .32, footing: wood, sides: {} });
    const X = W + R - .1, Z = D + R - .1;
    gyeja(L, [[-1, FL, -Z], [-X, FL, -Z], [-X, FL, Z], [X, FL, Z], [X, FL, -Z], [1, FL, -Z]], { h: .74, wood: 0x7d6853, gap: 1.2, sides: -1 });
    // Bracket sets on the posts only, a carved panel in the middle of each bay between them.
    const cx = xs.map(x => x + W), cz = zs.map(z => z + D);
    brackets(L, { x0: -W, x1: W, z0: -D, z1: D, y0: head, y1: head + .92, out: .46, tiers: 2, spots: { front: cx, back: cx, left: cz, right: cz }, arm: 0x7f6d58, panel: null, purlin: 0x6f5947, plate: 0x6a5544, tip: 0x98836a, w: .16 });
    outEdges(-W, W, -D, D).forEach((e, i) => { const c = i % 2 ? cz : cx; for (let k = 0; k + 1 < c.length; k++) { const m = (c[k] + c[k + 1]) / 2;
      [[.62, .1, .3], [.5, .3, .52], [.34, .52, .76]].forEach(([w, a, z], j) => e.bar(j ? d : b, m - w, m + w, head + a, head + z, -.05, .05, [0x6a7a68, 0x9a7a55, 0x6a7a68][j])); e.quad(b, m - .3, m + .3, head + .3, head + .76, 0, 0x83694f); } });
    b.pushQuad(0, [-W, head + .9, -D], [W, head + .9, -D], [W, head + .9, D], [-W, head + .9, D], 0x6b5946, [0, -1, 0]);
    // Roof along the walk: hip and gable over the front, plain gable at the back.
    const g = { X: 6.75, Z: 5.1, y: head + .82, h: 3.0, wx: D, wz: W, ridgeLift: .24, nu: 8, gap: .62, flat: true, rafters: .45, rafterR: .06, soffit: 0x72614d, rafter: 0x5f4f3f, gable: 0x9a866b, ornament: .5, ridgeH: .46 };
    place(L, { ry: -Math.PI / 2 }, () => {
      clip(L, m => m[0] > -.01, () => giwaRoof(L, { ...g, g: .5, lift: .55 }));
      clip(L, m => m[0] < .01, () => giwaRoof(L, { ...g, kind: 'matbae', lift: .3 }));
    });
    // Drum on its stand and the hanging wooden fish.
    const dy = FL + 1.15;
    lathe(b, 0, 0, [[.05, 0], [.62, .01], [.74, .45], [.62, .89], [.05, .9]], 0x8a4b38, { sides: 12 });
    const k = b.buckets[0], n = k.pos.length / 3, c = 5 * 2 * 13; // turn the drum onto its side
    for (let i = n - 4 * 26; i < n; i++) { const [x, y, z] = [k.pos[i * 3], k.pos[i * 3 + 1], k.pos[i * 3 + 2]], [p, q, r] = [k.norm[i * 3], k.norm[i * 3 + 1], k.norm[i * 3 + 2]]; k.pos[i * 3] = 1.9 + x; k.pos[i * 3 + 1] = dy + z; k.pos[i * 3 + 2] = 2.2 + y; k.norm[i * 3 + 1] = r; k.norm[i * 3 + 2] = q; if (Math.hypot(x, z) < .63) k.color.splice(i * 3, 3, .62, .52, .38); }
    for (const s of [-1, 1]) addBox(b, 1.9 + s * .5 - .06, 1.9 + s * .5 + .06, FL, FL + .75, 2.25, 3.05, dark);
    tube(b, [[-1.9, FL + 1.55, -.9], [-1.9, FL + 1.6, -.4], [-1.9, FL + 1.58, .4], [-1.9, FL + 1.7, 1.1]], u => .1 + .17 * Math.sin(Math.min(1, u * 1.25) * Math.PI), 0x4f7a72, { sides: 7 });
    b.pushTri(0, [-1.9, FL + 1.7, 1.0], [-1.9, FL + 2, 1.45], [-1.9, FL + 1.4, 1.45], 0x9a5a40);
    for (const z of [-.5, .5]) addBox(d, -1.92, -1.88, FL + 1.75, head, z - .02, z + .02, 0x3f372f);
    nameBoard(L, { text: '鳳凰山浮石寺', w: 3.3, h: .72, face: (u, v, o) => [u, head - .2 + v, D + .62 + o + v * .3 - .15], frame: 0x6e5a46 });
  });
  return L;
}
const q = (x0, x1, z0, z1, h, low) => ({ pts: boxPts(F, x0, x1, z0, z1), h, ...(low == null ? {} : { low }) });
export const coll = [
  q(-5.6, 5.6, -4.3, 6.6, .06), q(-5.6, -1.2, -7.4, -4.3, 2.03), q(1.2, 5.6, -7.4, -4.3, 2.03),
  ...Array.from({ length: 4 }, (_, i) => q(-4.8, 4.8, -10 + i * .7, -7.3, +(.35 + i * .45).toFixed(2))),
  ...Array.from({ length: 5 }, (_, i) => q(-1.45, 1.45, 6.3, 10 - i * .74, +(-2.25 + i * .5).toFixed(2))),
  ...Array.from({ length: 4 }, (_, i) => q(-1.2, 1.2, -7.4, -4.07 - i * .95, +(.53 + i * .49).toFixed(2))),
  q(-W - R, W + R, -D - R, D + R, FL, FL - .16),
  ...[-W, -1.3, 1.3, W].flatMap(x => [-D, -2.55, 2.55, D].map(z => q(x - .24, x + .24, z - .24, z + .24, FL - .2))), ...[-W, W].map(x => q(x - .24, x + .24, -.24, .24, FL - .2)),
];
