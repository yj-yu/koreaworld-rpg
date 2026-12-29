// Round a cattle barn: silage in wrapped bales, the bin for concentrate feed, the compost shed with its heap, the tractor with a front loader.
// ESTIMATED: sizes (bales of 1.25 m as in public/nature/farmland-plan.js, a bin of 2.2 m across, a shed of 8.4 by 6 m with walls of 1.5 m), colours.
import { hash, tint } from '../../nature/kit.js';
import { tractor } from '../town/rental.js';
import { CONCRETE, DARK, STEEL, face, footing } from './parts.js';

const WRAP = [[.9, .91, .89], [.62, .74, .6], [.9, .91, .89]];
const DUNG = [.25, .18, .13];
const R = .62;

/** Up to eleven bales on their sides, five in the lowest row */
export function* bales(h, [n]) {
  const { far, near, seed } = h;
  const col = WRAP[seed % 3];
  const long = 1.2;
  for (let i = 0; i < n; i++) {
    const row = i < 5 ? 0 : i < 9 ? 1 : 2;
    const k = i - [0, 5, 9][row];
    const x = (k - 2 + row * .5) * 2 * R;
    const y = R + row * R * 1.73;
    const z = .06 * (hash(seed, i, 3) - .5);
    const c = tint(col, .93 + .1 * hash(seed, i, 4));
    far.bar([x, y, z - long / 2], [x, y, z + long / 2], R, R, 9, c, 2);
    // overlapping turns of the film
    for (const v of [-.3, 0, .3]) near.bar([x, y, z + v - .02], [x, y, z + v + .02], R + .012, R + .012, 9, tint(c, .86));
    if (i % 4 === 3) yield;
  }
  h.block(0, 0, 10 * R, long, n > 5 ? 2.3 : 1.25);
}

/** Bin on four legs with a hopper below, filled from the lorry through the lid */
export function* feedBin(h) {
  const { far, near, drop } = h;
  const zinc = [.76, .79, .8];
  footing(far, 0, 0, 2.7, 2.7, drop);
  far.bar([0, 1, 0], [0, 2.3, 0], .2, 1.1, 10, tint(zinc, .88), 2);
  far.bar([0, 2.3, 0], [0, 4.9, 0], 1.1, 1.1, 10, zinc);
  far.bar([0, 4.9, 0], [0, 5.6, 0], 1.1, .28, 10, tint(zinc, .93), 1);
  for (const x of [-.8, .8]) for (const z of [-.8, .8]) far.bar([x, .05, z], [x, 2.7, z], .055, .055, 4, STEEL);
  yield;
  for (const y of [3.15, 4]) near.bar([0, y, 0], [0, y + .06, 0], 1.13, 1.13, 10, tint(zinc, .8));
  for (const x of [-.2, .2]) near.bar([x, .3, 1.2], [x, 5, 1.2], .025, .025, 3, STEEL);
  for (let i = 0; i < 11; i++) near.box(0, .6 + i * .4, 1.2, .4, .035, .035, STEEL, { bottom: true });
  near.bar([0, 5.6, 0], [0, 5.72, 0], .34, .34, 8, [.72, .3, .2], 1);
  near.box(0, .72, 0, .42, .32, .42, DARK, { bottom: true }); // the screw that carries the feed to the troughs
  near.bar([0, .88, -.2], [0, 1.5, -1.5], .07, .07, 5, [.85, .85, .82], 1);
  h.block(0, 0, 2.2, 2.2, 5.4);
}

/** Open to the front so that the loader can turn the heap */
export function* compostShed(h, [full]) {
  const { far, near, drop, seed } = h;
  const [w, d, wall] = [8.4, 6, 1.5];
  const roof = seed % 2 ? [.32, .46, .56] : [.74, .77, .76];
  far.box(0, -drop, -d / 2 + .1, w, drop + wall, .2, CONCRETE);
  for (const e of [-1, 1]) far.box(e * (w / 2 - .1), -drop, .1, .2, drop + wall, d - .2, CONCRETE);
  footing(far, 0, .1, w - .4, d - .2, drop, .04, tint(CONCRETE, .8));
  const [front, back] = [4.6, 3.7];
  for (const [x, z] of [[-1, -1], [0, -1], [1, -1], [-1, 1], [1, 1]]) { // none in the way of the loader
    far.bar([x * (w / 2 - .1), wall - .05, z * (d / 2 - .12)], [x * (w / 2 - .1), z > 0 ? front - .06 : back - .02, z * (d / 2 - .12)], .07, .07, 4, STEEL);
  }
  const over = .35;
  const P = [[-w / 2 - over, front, d / 2 + over], [w / 2 + over, front, d / 2 + over], [w / 2 + over, back, -d / 2 - over], [-w / 2 - over, back, -d / 2 - over]];
  face(far, P.map(([x, y, z]) => [x, y + .08, z]), roof, [0, 1, 0]);
  face(far, P, tint(roof, .6), [0, -1, 0]);
  far.box(0, front - .12, d / 2 + over - .03, w + 2 * over, .22, .06, tint(roof, .8), { bottom: true });
  yield;
  for (let i = 0; i <= 8; i++) {
    const x = (i / 8 - .5) * (w + .6);
    const seam = (u, y, v) => [x + u * .04, y + .115, v * (d / 2 + over)];
    face(near, [seam(-1, front, 1), seam(1, front, 1), seam(1, back, -1), seam(-1, back, -1)], tint(roof, .82), [0, 1, 0]);
  }
  for (const z of [-1, 1]) near.bar([-w / 2 + .1, (z > 0 ? front : back) - .1, z * (d / 2 - .12)], [w / 2 - .1, (z > 0 ? front : back) - .1, z * (d / 2 - .12)], .05, .05, 4, STEEL);
  yield;
  // the heap is highest at the back wall and grows to the front
  const high = .35 + .32 * full;
  const reach = 1.4 + .8 * full;
  const z = -d / 2 + .25;
  const [a, b] = [-w / 2 + .3, w / 2 - .3];
  const n = 7;
  // t: 0 at the wall, 1 on the brow, 2 at the foot of the heap
  const at = (k, t) => {
    const x = a + (b - a) * k / n;
    if (t === 2) return [x, .04, z + reach * (.88 + .12 * hash(seed + 5, k, t))];
    const y = .04 + high * (t ? .9 : 1) * (.8 + .3 * hash(seed, k, t));
    return [x, y, t ? z + reach * .5 * (.88 + .12 * hash(seed + 5, k, t)) : z];
  };
  for (let i = 0; i < n; i++) {
    for (const t of [0, 1]) {
      face(far, [at(i, t), at(i, t + 1), at(i + 1, t + 1)], tint(DUNG, .85 + .3 * hash(seed, i, t + 8)), [0, 1, .3]);
      face(far, [at(i, t), at(i + 1, t + 1), at(i + 1, t)], tint(DUNG, .9 + .25 * hash(seed, i, t + 18)), [0, 1, .3]);
    }
  }
  h.block(0, -d / 2 + .1, w, .3, wall);
  for (const e of [-1, 1]) h.block(e * (w / 2 - .1), 0, .3, d, wall);
}

/** The tractor of the rental yard with a bucket in front. busy: raised with dung in it, else down on the ground */
export function* loader(h, [busy]) {
  tractor({ ...h, solid() {} });
  yield;
  const { far, near } = h;
  const red = [.55, .17, .12];
  const [y, z] = busy ? [1.75, 2.35] : [.42, 2.3];
  for (const x of [-.52, .52]) {
    far.bar([x, 1.42, .5], [x, busy ? 2 : 1.3, 1.6], .06, .06, 4, red, 2);
    far.bar([x, busy ? 2 : 1.3, 1.6], [x, y, z], .06, .06, 4, red, 2);
    near.bar([x, .9, .7], [x, busy ? 1.75 : 1.2, 1.4], .035, .035, 5, STEEL, 2);
  }
  // bucket: back, floor and cheeks, seen from both sides
  const [w, deep, tall] = [1.7, .62, .62];
  const foot = y - .36;
  far.box(0, foot, z + .05, w, tall, .06, tint(DARK, 1.5), { bottom: true });
  far.box(0, foot, z + .05 + deep / 2, w, .05, deep, tint(DARK, 1.5), { bottom: true });
  for (const e of [-1, 1]) far.box(e * (w / 2 - .025), foot, z + .05 + deep / 2, .05, tall * .8, deep * .9, tint(DARK, 1.5), { bottom: true });
  for (let i = 0; i < 7; i++) near.box((i / 6 - .5) * (w - .1), foot, z + .05 + deep, .06, .05, .14, STEEL, { bottom: true });
  if (busy) far.rock(0, foot + .05, z + .36, .72, .5, .27, DUNG, { seed: h.seed, sunk: .2, rough: .3, sides: 7, rows: 2 });
  h.block(0, .6, 1.8, 4.6, 2.3);
}
