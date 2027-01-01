// The shapes of the hourglass park: the great disc with its sand, the stand with rollers, rails, twelve stones, the wish tree of the last night.
import { RING, RAIL, BULB, width, levels } from './plan.js';

const { cos, sin, PI } = Math, GOLD = 0xb98a35, STEEL = 0x8b9196, DARK = 0x3a3f44, GLASS = 0x9fb9bf, SANDY = 0xd8b06a, STONE = 0xa7a49a;
/** The disc stands in the plane of x (along the rails) and y, its axis is z. b: its bone, at the middle of the disc */
export function disc(T, b, share) {
  const n = 32, w = RING.wide / 2, at = (r, i) => [sin(i / n * 2 * PI) * r, cos(i / n * 2 * PI) * r];
  const quad = (p, q, r, s, nrm, c) => { const f = [c >> 16 & 255, c >> 8 & 255, c & 255].map(v => (v / 255) ** 2.2), P = [...p, ...q, ...r, ...p, ...r, ...s]; T.raw(b, P, Array.from({ length: 6 }, () => nrm).flat(), Array.from({ length: 6 }, () => f).flat()); };
  // rim: outside, inside and both edges
  for (let i = 0; i < n; i++) {
    const [a0, b0] = at(RING.r, i), [a1, b1] = at(RING.r, i + 1), [c0, d0] = at(BULB.r + .06, i), [c1, d1] = at(BULB.r + .06, i + 1), m = (i + .5) / n * 2 * PI, o = [sin(m), cos(m), 0], c = i % 8 < 1 ? GOLD : STEEL;
    quad([a0, b0, -w], [a1, b1, -w], [a1, b1, w], [a0, b0, w], o, c); quad([c0, d0, w], [c1, d1, w], [c1, d1, -w], [c0, d0, -w], [-o[0], -o[1], 0], DARK);
    for (const s of [-1, 1]) quad([a0, b0, s * w], [a1, b1, s * w], [c1, d1, s * w], [c0, d0, s * w], [0, 0, s], GOLD);
  }
  // the two bulbs as a band of glass between the faces, metal in what is left of the disc, and the sand
  const rows = 14, d = BULB.deep, lv = levels(share);
  for (const s of [1, -1]) for (let i = 0; i < rows; i++) {
    const h0 = i / rows * BULB.r, h1 = (i + 1) / rows * BULB.r, x0 = width(h0), x1 = width(h1), e0 = Math.sqrt(Math.max(0, BULB.r ** 2 - h0 * h0)), e1 = Math.sqrt(Math.max(0, BULB.r ** 2 - h1 * h1));
    for (const z of [-1, 1]) for (const k of [-1, 1]) { if (e0 > x0 + .02) quad([k * x0, s * h0, z * d], [k * x1, s * h1, z * d], [k * e1, s * h1, z * d], [k * e0, s * h0, z * d], [0, 0, z], DARK); quad([k * x0, s * h0, d], [k * x1, s * h1, d], [k * x1, s * h1, -d], [k * x0, s * h0, -d], [-k, 0, 0], GLASS); }
    const a = s > 0 ? h0 : Math.max(h0, lv.low), q = s > 0 ? Math.min(h1, lv.top) : h1; if (q - a < .004) continue; const u = width(a), v = width(q);
    for (const z of [-1, 1]) quad([-u, s * a, z * d * .96], [u, s * a, z * d * .96], [v, s * q, z * d * .96], [-v, s * q, z * d * .96], [0, 0, z], SANDY);
    if (s > 0 ? q < h1 || i === rows - 1 : a > h0) { const h = s > 0 ? q : a, x = width(h); quad([-x, s * h, -d], [x, s * h, -d], [x, s * h, d], [-x, s * h, d], [0, s > 0 ? 1 : 1, 0], 0xe6c484); }
  }
}
/** what does not move. b: bone of the ground in the middle under the disc */
export function yard(T, b, { base }) {
  for (const z of [-1.05, 1.05]) T.box(b, STEEL, 0, .09, z, RAIL, .14, .09); for (let i = 0; i < 40; i++) T.box(b, 0x5a4634, (i - 19.5) * .8, .02, 0, .22, .09, 2.9);
  // cradle: two pairs of rollers, side frames
  for (const s of [-1, 1]) for (const z of [-1.05, 1.05]) { T.skin(b, [[s * 1.9, base - RING.r + .42, z - .18, .26, .26, DARK], [s * 1.9, base - RING.r + .42, z + .18, .26]], 10, false); T.box(b, DARK, s * 1.9, .34, z, .5, .5, .5); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, x = sin(a) * 9, z = cos(a) * 9; T.box(b, STONE, x, .28, z, .8, .56, .8).skin(b, [[x, .56, z, .24, .24, STONE], [x, .95, z, .3], [x, 1.2, z, .22], [x, 1.42, z, .17], [x, 1.55, z, .02]], 7); }
}
/** the tree that wishes are tied to, with its paper strips and lamps */
export function tree(T, b, x, y, z) {
  T.skin(b, [[x, y, z, .13, .13, 0x4a3626], [x, y + 1.5, z, .09], [x, y + 3.1, z, .03]], 6);
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, h = 1.3 + i * .1, r = 1.15 - i * .045, ex = x + sin(a) * r, ez = z + cos(a) * r; T.skin(b, [[x, y + h, z, .03, .03, 0x4a3626], [ex, y + h + .35, ez, .012]], 4, false);
    for (let j = 1; j < 4; j++) { const k = j / 4, c = [0xf4f0e6, 0xd8434a, 0xf0c545, 0x4f8fc4][(i + j) % 4]; T.box(b, c, x + sin(a) * r * k, y + h + .35 * k - .14, z + cos(a) * r * k, .05, .22, .006, { ry: a }); }
    T.lit = 1; T.box(b, 0xffd9a0, ex, y + h + .3, ez, .05, .05, .05); T.lit = 0;
  }
}
