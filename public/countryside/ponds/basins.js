// Ponds behind earth banks. Shrimp: a black liner, paddle wheels that drive the water round, a pier to feed from and lines against birds; empty in winter.
//   Catfish: bare earth, green brown water, a feeder on a pier, nets against herons. Snails: shallow, under a low net, with pink eggs on the stakes in summer.
//   The apple snail that weeds the rice paddies lays its eggs above the water, bright pink. ESTIMATED: all sizes but the area of the shrimp pond, see places.js.
import { hash, tint } from '../../nature/kit.js';
import { BLUE, MUD, POLE, aerator, banks, basin, lines, moved, poles, shoal } from './parts.js';

const LINER = [.12, .13, .14];
const SHRIMP_WATER = [.3, .36, .24];
const CATFISH_WATER = [.33, .34, .2];
const PLANK = [.52, .45, .34];
const NET = [.18, .28, .26];
const EGGS = [.93, .38, .55];

/** A pier from the bank at z0 to z1, on posts */
function pier({ far, near }, x, z0, z1, y, foot) {
  far.box(x, y, (z0 + z1) / 2, 1, .08, Math.abs(z1 - z0), PLANK, { bottom: true });
  for (let k = 1; k <= 3; k++) for (const e of [-.42, .42]) far.bar([x + e, foot, z0 + (z1 - z0) * k / 3.1], [x + e, y + (e > 0 ? .9 : 0), z0 + (z1 - z0) * k / 3.1], .05, .05, 3, POLE);
  near.bar([x + .42, y + .9, z0 + (z1 - z0) / 3.1], [x + .42, y + .9, z0 + (z1 - z0) * 3 / 3.1], .03, .03, 4, POLE);
  const n = 7;
  for (let k = 1; k < n; k++) near.box(x, y + .08, z0 + (z1 - z0) * k / n, 1, .015, .05, tint(PLANK, .6));
}

/** Drum on legs that throws the feed */
function feeder({ far, near }, x, z, y) {
  far.bar([x, y + .75, z], [x, y + 1.35, z], .3, .3, 8, BLUE, 1);
  far.bar([x, y + .45, z], [x, y + .75, z], .07, .3, 8, tint(BLUE, .8));
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) near.bar([x + a * .24, y, z + b * .24], [x + a * .24, y + .8, z + b * .24], .025, .025, 3, POLE);
  near.box(x, y + .3, z, .2, .16, .2, [.8, .8, .76], { bottom: true });
}

export function* shrimp(h, { w, d }, { stage, air, green }) {
  const { far, near, drop } = h;
  const dry = stage === 'empty';
  const high = 1.05;
  const floor = .14;
  const level = dry ? null : stage === 'harvest' ? .55 : .8;
  basin(far, { w, d, drop, outer: 2, crown: 1.3, inner: 1.6, high, floor, level, bank: banks(green), lining: LINER, bed: tint(LINER, 1.25), water: SHRIMP_WATER });
  h.block(0, 0, w - 2, d - 2, high);
  yield;
  const shore = d / 2 - 4;
  pier(h, -6, shore + 1.8, shore - 8, high + .02, floor);
  if (dry) {
    // rain stands on the liner, and the silt of the year
    near.mark(1);
    for (let k = 0; k < 4; k++) near.rock((hash(h.seed, k, 1) - .5) * 30, floor + .02, (hash(h.seed, k, 2) - .5) * 24, 2 + 2 * hash(h.seed, k, 3), .03, 1.5, k % 2 ? [.4, .46, .5] : MUD, { seed: k + 1, sides: 9, rows: 1, sunk: 0 });
    near.mark();
  } else {
    // four wheels, each a quarter turn on: they push the water round the pond
    for (const [a, b, turn] of [[-1, 1, Math.PI / 2], [1, 1, Math.PI], [1, -1, -Math.PI / 2], [-1, -1, 0]]) {
      moved(h, a * w * .27, b * d * .2, turn, s => aerator(s, level, air));
      yield;
    }
    feeder(h, -6, shore - 7.2, high + .1);
  }
  if (stage === 'harvest') {
    // a trap of netting: the wing leads along the bank into the bag
    const P = [[8, shore - 1], [8, shore - 7], [6, shore - 9], [8, shore - 11], [10, shore - 9], [8, shore - 7]];
    poles(far, P.slice(0, 5), floor, 1.7, .05, [.75, .68, .45]);
    for (let i = 1; i < P.length; i++) {
      const [[a, b], [p, q]] = [P[i - 1], P[i]];
      const net = [[a, level, b], [p, level, q], [p, 1.3, q], [a, 1.3, b]];
      far.quad(...net, NET).quad(...net.reverse(), NET);
    }
    yield;
  }
  const line = d / 2 - 2.6;
  const posts = [];
  for (let i = 0; i < 5; i++) for (const e of [-1, 1]) posts.push([(i / 4 - .5) * (w - 6), e * line]);
  if (!dry) {
    poles(far, posts, high - .1, 3.3, .05);
    lines(near, 0, 0, w - 6, 2 * line, 3.2, 5, 2);
    // strips of foil on the lines
    for (let k = 0; k < 12; k++) near.blade(((k % 5) / 4 - .5) * (w - 6), 2.85, (hash(h.seed, k, 6) - .5) * 24, .35, .12, hash(h.seed, k, 7) * 3, .05, [.86, .86, .84]);
  }
}

export function* catfish(h, { w, d }, { air, cold, green }) {
  const { far, near, drop, seed } = h;
  const high = .95;
  const level = cold ? .5 : .62;
  const water = cold ? [.36, .4, .38] : CATFISH_WATER;
  basin(far, { w, d, drop, outer: 1.7, crown: 1.4, inner: 1.5, high, floor: .1, level, bank: banks(green), lining: tint(MUD, 1.15), bed: MUD, water });
  h.block(0, 0, w - 1.8, d - 1.8, high);
  yield;
  const shore = d / 2 - 3.2;
  pier(h, 4, shore + 1.4, shore - 4.5, high + .02, .1);
  feeder(h, 4, shore - 3.8, high + .1);
  if (!cold) moved(h, -3, -4, seed % 7, s => aerator(s, level, air));
  yield;
  // the net over the shallow end, where herons fish
  const [x, z, wide, long] = [0, -d / 4 - 1, w - 5, d / 2 - 6];
  const rim = [];
  for (const a of [-.5, 0, .5]) for (const b of [-.5, .5]) rim.push([x + a * wide, z + b * long]);
  poles(far, rim, .1, 2.5);
  lines(near, x, z, wide, long, 2.45, 9, 6);
  yield;
  // reeds that nobody cut at the foot of the banks
  const reed = green ? [.42, .52, .24] : [.68, .58, .38];
  near.mark(0, 0, 1.4);
  for (let k = 0; k < 26; k++) near.blade((k % 2 ? 1 : -1) * (w / 2 - 3.8), level - .1, (hash(seed, k, 8) - .5) * (d - 9), .7 + .6 * hash(seed, k, 9), .12, k, .15, tint(reed, .85 + .3 * hash(seed, k, 10)));
  near.mark();
}

export function* snail(h, { w, d }, { stage, green }) {
  const { far, near, drop, seed } = h;
  const level = stage === 'empty' ? null : .3;
  basin(far, { w, d, drop, outer: .7, crown: .6, inner: .5, high: .5, floor: .08, level, bank: banks(green), lining: MUD, bed: tint(MUD, 1.2), water: [.32, .36, .24] });
  h.block(0, 0, w - 1, d - 1, .5);
  yield;
  if (stage === 'empty') return;
  const rim = [];
  for (const a of [-.5, .5]) for (const b of [-.5, -.17, .17, .5]) rim.push([a * (w - 2), b * (d - 2)]);
  poles(far, rim, .1, 1.5);
  lines(near, 0, 0, w - 2, d - 2, 1.45, 6, 8, NET);
  yield;
  for (let k = 0; k < 18; k++) {
    const [x, z] = [((k % 3) / 2 - .5) * (w - 5), (Math.floor(k / 3) / 5 - .5) * (d - 5)];
    near.box(x, .06, z, .06, .85, .06, [.62, .5, .34]);
    if (stage === 'eggs' && hash(seed, k, 11) < .7) near.box(x, .5 + .2 * hash(seed, k, 12), z, .1, .14, .1, EGGS, { bottom: true, taper: .8 });
  }
  shoal(near, 0, 0, w - 5, d - 5, level + .03, 24, [.2, .17, .1], seed);
}
