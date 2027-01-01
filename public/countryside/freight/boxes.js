// What stands about in the yards of the halls: containers, trailers without their tractor, loads on pallets. No firm has its colours or name on any of it.
// Sizes: container of 40 feet, 12.2 by 2.44 by 2.6 m (ISO 668); trailer 13 m. ESTIMATED: colours, how many and how high.
import { hash, tint } from '../../nature/kit.js';
import { rim, wheel } from '../town/forms.js';
import { empties, wrapped } from '../workshops/stacks.js';
import { CONCRETE, DARK, STEEL, panel } from '../works/parts.js';

const PAINT = [[.52, .24, .18], [.24, .36, .46], [.42, .46, .42], [.66, .6, .48], [.3, .42, .34], [.6, .61, .6]];
const [LONG, WIDE, TALL] = [12.2, 2.44, 2.6];

function container({ far, near }, x, y, z, col, turned) {
  far.box(x, y, z, LONG, TALL - .04, WIDE, col, { top: tint(col, 1.12), bottom: y > 1 });
  // corrugation of the long sides, the doors at one end
  for (const e of [-1, 1]) {
    const face = z + e * (WIDE / 2 + .04);
    for (let k = 0; k < 14; k++) {
      const u = x + ((k + .5) / 14 - .5) * (LONG - .4);
      const [a, b] = e > 0 ? [u - .16, u + .16] : [u + .16, u - .16];
      near.quad([a, y + .18, face], [b, y + .18, face], [b, y + TALL - .22, face], [a, y + TALL - .22, face], tint(col, .8));
    }
  }
  const end = turned ? -1 : 1;
  const out = x + end * (LONG / 2 + .03);
  for (const q of [-.85, -.35, .35, .85]) near.bar([out, y + .1, z + q], [out, y + TALL - .14, z + q], .03, .03, 4, tint(STEEL, 1.15));
}

/** Containers in two rows, up to three high */
export function* stack(h, { no }) {
  const { far, drop, seed } = h;
  for (const [j, z] of [-1.4, 1.4].entries()) {
    const high = 1 + Math.floor(hash(seed, j, 86) * (no ? 2 : 3));
    for (const x of [-5.6, 5.6]) far.box(x, -drop, z, .5, drop + .1, WIDE, CONCRETE);
    for (let k = 0; k < high; k++) {
      container(h, 0, .1 + k * TALL, z, tint(PAINT[Math.floor(hash(seed, j * 5 + k, 87) * PAINT.length)], .9 + .2 * hash(seed, j * 5 + k, 88)), hash(seed, k, 89) < .5);
      yield;
    }
    h.block(0, z, LONG, WIDE, .1 + high * TALL);
  }
}

/** Box trailer on its legs, the doors to the back (-z). cold: with a cooling unit at its front */
export function* trailer(h, { w, d, cold }) {
  const { far, near, seed, drop } = h;
  const col = tint([[.86, .87, .86], [.76, .78, .78], [.6, .66, .7]][Math.floor(hash(seed, 1, 90) * 3)], .94 + .1 * hash(seed, 2, 90));
  const wide = w - .14;
  const long = d - .8;
  const z = -.4;
  far.box(0, 1.15, z, wide, 2.7, long, col, { bottom: true, top: tint(col, 1.06) });
  far.box(0, .82, z, 1.1, .33, long - .4, DARK, { bottom: true });
  yield;
  for (const x of [-.98, .98]) {
    for (const at of [-4.6, -3.3, -2]) { wheel(far, x, at, .5, .36, 8); rim(near, x, at, .5, .36, .5, STEEL); }
    far.bar([x * .75, -drop, 3.6], [x * .75, .9, 3.6], .07, .07, 4, STEEL);
    near.box(x * .75, -drop, 3.6, .3, drop + .06, .3, STEEL);
    for (const at of [-.4, 1.1, 2.6]) near.box(x * 1.2, .55, at, .04, .5, 1.3, tint(STEEL, 1.1), { bottom: true });
  }
  if (cold) far.box(0, 2.1, z + long / 2 + .28, 1.7, 1.5, .55, [.72, .74, .74], { bottom: true });
  yield;
  const back = z - long / 2;
  panel(near, 2, -back + .04, 0, 1.2, .05, 2.55, tint(col, .5));
  for (const u of [-.75, -.3, .3, .75]) near.bar([u, 1.2, back - .05], [u, 3.75, back - .05], .025, .025, 4, STEEL);
  near.box(0, .5, back + .1, wide, .12, .1, [.72, .2, .16], { bottom: true });
  for (const side of [1, 3]) for (let k = 0; k < 9; k++) panel(near, side, wide / 2 + .04, (k / 8 - .5) * (long - .6) + (side === 1 ? -z : z), 1.2, .05, 2.55, tint(col, .82));
  h.block(0, z, w, long, 3.8);
}

/** Loads under film and piles of empty pallets */
export function* pallets(h, { w, d }) {
  const n = Math.floor(w / 1.45);
  for (let k = 0; k < n; k++) {
    for (const z of d > 2.6 ? [-.72, .72] : [0]) {
      const q = hash(h.seed, k * 2 + (z > 0), 91);
      if (q < .2) continue;
      const spot = Object.assign(h.sub(((k + .5) / n - .5) * w, z), { seed: h.seed + k * 7 + (z > 0) });
      if (q < .55) empties(spot, { n: 5 + Math.floor(q * 12), plastic: q < .38 });
      else wrapped(spot, { packed: q < .8 ? 'film' : 'carton', high: 1 + (q > .9) });
      yield;
    }
  }
}
