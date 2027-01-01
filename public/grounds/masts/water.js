// Water towers: a steel tank on a frame of legs as at factories and old estates, and a concrete shaft with a wider tank, as beside railway stations of the steam age.
// ESTIMATED: which of the two, height and proportions.
import { tint } from '../../nature/kit.js';
import { strip } from '../barriers/lay.js';
import { blockRect, blockRound, level } from '../stand.js';
import { CONCRETE, DARK, RAIL, WATER, ZINC, pick } from './colours.js';
import { handrail, ladder, lathe, ring, sidesOf } from './round.js';

export function* legs({ mast }, f, out) {
  const { half: r, high, look } = mast;
  const { far, near, high: ground, drop } = level(f, out, r);
  const colour = pick(WATER, look);
  const n = sidesOf(r);
  const floor = high - Math.min(high * .4, r * 1.9);
  const a = r * .78;
  const feet = [[-a, a], [a, a], [a, -a], [-a, -a]];
  for (const [x, z] of feet) {
    far.bar([x * 1.12, -drop, z * 1.12], [x, floor, z], .11, .11, 4, ZINC);
    far.box(x * 1.12, -drop, z * 1.12, .7, drop + .2, .7, CONCRETE[1]);
  }
  yield;
  const tiers = Math.max(1, Math.round(floor / 4));
  for (let i = 0; i < tiers; i++) {
    const [y0, y1] = [floor * i / tiers, floor * (i + 1) / tiers];
    feet.forEach(([x, z], j) => {
      const [u, v] = feet[(j + 1) % 4];
      const wide = y => 1.12 - .12 * y / floor;
      const p = (q, w, y) => [q * wide(y), y, w * wide(y)];
      strip(far, p(x, z, y1), p(u, v, y1), .05, [0, 1, 0], ZINC);
      strip(near, p(x, z, y0), p(u, v, y1), .03, [0, 1, 0], ZINC);
      strip(near, p(u, v, y0), p(x, z, y1), .03, [0, 1, 0], ZINC);
    });
    yield;
  }
  lathe(far, [[0, floor], [r, floor], [r, high - r * .25], [.2, high], [0, high]], n, i => tint(colour, [.7, 1, 1.06, 1][i]));
  yield;
  handrail(near, ring(r + .5, floor, n), RAIL, { closed: true });
  lathe(near, [[r + .55, floor - .06], [r, floor - .05]], n, DARK);
  lathe(near, [[r, floor + .01], [r + .55, floor]].reverse(), n, DARK);
  ladder(near, a + .15, .2, floor, DARK);
  near.bar([0, -drop, 0], [0, floor, 0], .12, .12, 6, ZINC);
  blockRect(f, out, 0, 0, 2.3 * a, 2.3 * a, ground + high);
}

export function* shaft({ mast }, f, out) {
  const { half: r, high, look } = mast;
  const { far, near, high: ground, drop } = level(f, out, r);
  const colour = pick(CONCRETE, look);
  const n = sidesOf(r);
  const stem = r * .62;
  const neck = high * .62;
  lathe(far, [[stem * 1.15, -drop], [stem, neck], [r, neck + r * .45], [r, high - r * .2], [r * .15, high], [0, high]], n, i => tint(colour, [1, .85, 1.03, .9, .9][i]));
  yield;
  // door, windows one above another, ivy is not drawn
  const face = y => stem * (1.15 - .15 * (y + drop) / (neck + drop)) + .03;
  far.quad([-.5, 0, face(0)], [.5, 0, face(0)], [.5, 2.1, face(2.1)], [-.5, 2.1, face(2.1)], DARK);
  for (let y = 3.4; y < neck - 1; y += 2.6) near.quad([-.3, y, face(y)], [.3, y, face(y)], [.3, y + .9, face(y + .9)], [-.3, y + .9, face(y + .9)], DARK);
  lathe(near, [[r + .1, neck + r * .45], [r + .1, neck + r * .45 + .2], [r, neck + r * .45 + .2]], n, tint(colour, .9));
  lathe(near, [[r + .1, high - r * .2 - .15], [r + .1, high - r * .2], [r - .05, high - r * .2 + .02]], n, tint(colour, .9));
  blockRound(f, out, 0, 0, stem * 1.15, ground + high);
}
