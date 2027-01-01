// Water parsley (minari). In the open it stands in shallow water and is green when all else is brown, from autumn to spring (Jeonju, Naju); in the valley of Hanjae in
//   Cheongdo it grows under film and is cut from February to May. ESTIMATED: sizes, how a plot is cut from one side to the other.
import { hash, tint } from '../../nature/kit.js';
import { panel } from '../field/parts.js';
import { MUD, POLE, arch, banks, basin, ropes, rough } from './parts.js';

const GREEN = [.3, .55, .2];
const FRESH = [.45, .67, .28];
const CLEAR = [.76, .81, .79];
const WATER = [.33, .37, .33];

export function* parsley(h, { w, d }, { tall, cut, green }) {
  const { far, near, drop, seed } = h;
  const level = .24;
  basin(far, { w, d, drop, outer: .5, crown: .4, inner: .3, high: .4, floor: .08, level, bank: banks(green), lining: MUD, bed: MUD, water: WATER });
  yield;
  if (!tall) return;
  const [wide, long] = [w - 2.6, d - 2.6];
  const left = wide * (1 - cut);
  const high = [0, .32, .48, .66][tall];
  if (left > .5) {
    far.mark(0, 0, .9);
    rough(far, -wide / 2 + left / 2, 0, left, long, level, high - .1, high, GREEN, FRESH, seed, Math.max(2, Math.round(9 * (1 - cut))), 7);
    far.mark();
    near.mark(0, 0, .8);
    for (let k = 0; k < 170 * (1 - cut); k++) {
      near.blade(-wide / 2 + left * (.03 + .94 * hash(seed, k, 1)), high - .2, (hash(seed, k, 2) - .5) * long * .94, .24 + .1 * hash(seed, k, 3), .12, 7 * hash(seed, k, 4), .06, tint(FRESH, .75 + .45 * hash(seed, k, 5)));
      if (k % 40 === 39) yield;
    }
  }
  // stubble in rows where it is cut
  for (let k = 0; k < 90 * cut; k++) near.blade(wide / 2 - wide * cut * (.03 + .94 * hash(seed, k, 6)), level - .04, (Math.floor(hash(seed, k, 7) * 16) / 16 - .47) * long * .96, .13, .07, k, .02, tint(GREEN, .9));
  near.mark();
}

export function* tunnel(h, { w, d }, { tall, cut, open }) {
  const { far, near, drop, seed } = h;
  const house = { w: w - .5, h: 2.9, side: 1.1, long: d - .8, drop };
  // the crop shows through the film as a shade of green low down
  const inside = tall ? [.62, .75, .56] : [.7, .7, .63];
  arch(far, { ...house, colour: (i, k) => tint(k === 0 || k === 7 ? inside : CLEAR, .94 + .1 * hash(seed, i, k)), end: CLEAR, bays: 4 });
  h.block(0, 0, w - .5, d - .8, 2.4);
  yield;
  const front = house.long / 2;
  for (const side of [0, 2]) {
    panel(far, side, front + .05, 0, 0, 1.9, 2, open ? [.24, .3, .24] : [.66, .71, .7]);
    if (open && tall) panel(far, side, front + .1, 0, .05, 1.8, side || !cut ? .5 : .2, FRESH);
    for (const u of [-1, 1]) panel(near, side, front + .1, u, 0, .08, 2.05, POLE);
    panel(near, side, front + .1, 0, 2, 2.08, .08, POLE);
  }
  for (const e of [-1, 1]) {
    const x = e * (house.w / 2 + .07);
    if (open) {
      panel(far, e > 0 ? 1 : 3, house.w / 2 + .045, 0, .1, house.long - 1.5, .75, tall ? tint(GREEN, .7) : tint(MUD, .8));
      if (tall) panel(near, e > 0 ? 1 : 3, house.w / 2 + .09, 0, .12, house.long - 1.7, cut === 1 ? .12 : .4, FRESH);
    }
    far.bar([x, open ? .92 : .08, -front + .4], [x, open ? .92 : .08, front - .4], .06, .06, 5, [.86, .88, .87], 2);
  }
  yield;
  ropes(near, house, 9, [.5, .54, .52]);
}
