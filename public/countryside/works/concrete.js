// A ready mixed concrete plant: gravel and sand lie in open bays, a belt lifts them into the batching tower, cement comes from the silos behind it, and the mixers
// drive under the tower to be filled. What is left in them is washed out into the pit.
// ESTIMATED: all sizes and colours, in the usual proportions of such plants. No plant has a name on it: the sign says 레미콘, ready mixed concrete.
import { hash, tint } from '../../nature/kit.js';
import { CONCRETE, DARK, GLASS, STEEL, heap, ladder, panel, rail, sheet, silo } from './parts.js';

const { max } = Math;
const SKIN = [[.42, .55, .62], [.72, .73, .7], [.5, .6, .52]];
const FRAME = [.34, .4, .46];
const GRAVEL = [[.52, .52, .51], [.66, .58, .43], [.45, .46, .48], [.6, .55, .46]];

export const HIGH = 17.5;
/** Batching tower over the lane where the mixers are filled. inlet: height at which the belt comes in, from the left */
export function* tower(h, { w, d, inlet }) {
  const { far, near, seed, drop, block: solid } = h;
  const col = SKIN[seed % SKIN.length];
  const low = 4.6;
  for (const x of [-1, 1]) for (const z of [-1, 0, 1]) far.box(x * (w / 2 - .25), -drop, z * (d / 2 - .25), .4, drop + low, .4, FRAME);
  far.box(0, low, 0, w, 4.6, d, col, { bottom: true });          // mixer floor and the control room
  far.box(0, low + 4.6, 0, w - .8, 5.6, d - 1.2, tint(col, .9)); // bins for each kind of gravel
  far.box(0, low + 10.2, 0, w - 2.6, HIGH - low - 10.2, d - 3, tint(col, 1.06), { top: tint(col, .7) });
  far.bar([0, low - 1.3, 0], [0, low, 0], .4, .9, 8, STEEL);      // the chute over the drum
  yield;
  // the lift from the end of the belt to the top of the bins
  far.box(-w / 2 - .1, inlet - .8, 0, 1.3, max(1.5, low + 10.8 - inlet), 2.2, tint(col, .8), { bottom: true });
  panel(far, 0, d / 2 + .05, -1.2, low + 1.4, 4.2, 1.3, GLASS);
  panel(far, 2, d / 2 + .05, 0, low + 1.4, 3, 1.2, GLASS);
  h.text('레미콘', 0, d / 2 - .52, 2.3, low + 6.2, 1.7, [.95, .95, .92]);
  yield;
  for (const side of [0, 1, 2]) {
    const [reach, long] = side % 2 ? [w / 2, d] : [d / 2, w];
    for (let u = -long / 2 + .5; u < long / 2; u += .8) panel(near, side, reach + .04, u, low, .05, 1.2, tint(col, .82));
  }
  near.box(w / 2 + .5, low, 0, 1, .1, d, STEEL, { bottom: true });
  rail(near, [[w / 2 + .95, low + .1, -d / 2], [w / 2 + .95, low + .1, d / 2]], 2);
  for (let k = 0; k < 14; k++) near.box(w / 2 + .5, low * k / 14, d / 2 - .3 - k * .42, .9, .06, .3, STEEL, { bottom: true });
  ladder(near, 1.4, d / 2 - .5, low + 4.6, HIGH - .4);
  rail(near, [[-w / 2 + 1.4, HIGH, d / 2 - 1.6], [w / 2 - 1.4, HIGH, d / 2 - 1.6]], 2);
  far.mark(0, 1).box(w / 2 - 1.8, HIGH, 0, .3, .3, .3, [.9, .25, .16]).mark();
  near.mark(0, .8);
  for (const z of [-2.4, 2.4]) near.box(0, low - .14, z, 1.2, .1, .25, [1, .95, .82], { bottom: true });
  near.mark();
  yield;
  for (const x of [-1, 1]) solid(x * (w / 2 - .25), 0, .5, d, low);
}

/** Cement silos in a row with the filters on their roofs */
export function* silos({ far, near, seed, drop, block: solid }, { w, d, n }) {
  const r = Math.min(d / 2 - .4, w / n / 2 - .15);
  for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) / 2) * w / n;
    silo(far, near, x, 0, r, 5, 14.5, drop, k === n - 1 ? [.6, .66, .68] : [.86, .86, .83]);
    far.box(x, 14.5 + r * .3, 0, .9, 1.5, .9, tint(STEEL, 1.1));
    near.bar([x + r * .5, .6, r * .9], [x + r * .5, 15, r * .9], .06, .06, 5, STEEL, 1);
    yield;
  }
  const from = -(n - 1) / 2 * w / n;
  rail(near, [[from, 15, 0], [-from, 15, 0]], 1.8);
  near.box(0, 14.9, 0, w * (n - 1) / n, .06, .8, STEEL, { bottom: true });
  near.bar([from, 3.4, 0], [-from, 3.4, 0], .16, .16, 6, [.8, .62, .2], 2);
  solid(0, 0, w - .3, 2 * r, 14.5 + .2 * hash(seed, 1));
}

/** Bays for gravel and sand between walls of concrete, open to the front */
export function* bays({ far, near, seed, drop, block: solid }, { w, d, cells }) {
  const high = 2.8;
  const wide = w / cells;
  far.box(0, -drop, -d / 2 + .2, w, drop + high, .4, CONCRETE);
  for (let k = 0; k <= cells; k++) {
    const x = Math.min(w / 2 - .2, Math.max(-w / 2 + .2, (k - cells / 2) * wide));
    far.box(x, -drop, .2, .4, drop + high, d - .4, tint(CONCRETE, .95));
    solid(x, 0, .4, d, high);
  }
  yield;
  for (let k = 0; k < cells; k++) {
    const x = (k + .5 - cells / 2) * wide;
    const col = GRAVEL[(k + seed) % GRAVEL.length];
    const full = .7 + .3 * hash(seed, k, 3);
    heap(far, x, -d * .04, wide - .45, d * .86, 3.6 * full, col, seed + k, -.05);
    for (let j = 0; j < 9; j++) near.rock(x + (hash(seed, k, 20 + j) - .5) * wide * .8, 0, d * (.34 + .1 * hash(seed, k, 40 + j)), .13, .1, .12, tint(col, .9), { seed: j, sides: 5, rows: 1 });
    solid(x, -d * .1, wide - .4, d * .55, 1.6);
    yield;
  }
}

/** Belt on trestles from the hopper by the bays, on the left, up to the tower. rise: height of its upper end */
export function* conveyor(h, { w, rise }, env) {
  const { far, near, f, y } = h;
  const [a, b] = [-w / 2 + 1.2, w / 2];
  const at = x => .9 + (rise - .9) * (x - a) / (b - a);
  const ground = x => env.H(...f.at(x, 0)) - y;
  if (!env.free(...f.at(a, 0), 1.1)) return;
  // hopper the loader tips the gravel into
  far.box(a, ground(a) - .3, 0, 2.2, 2.3, 2.3, tint(FRAME, 1.15), { taper: 1.25, top: GRAVEL[0] });
  h.block(a, 0, 2.4, 2.4, 2);
  const side = (z, out) => {
    const P = [[a, at(a), z], [b, at(b), z], [b, at(b) + 1.5, z], [a, at(a) + 1.5, z]];
    far.quad(...(out > 0 ? P : P.reverse()), [.5, .6, .66]);
  };
  side(.75, 1);
  side(-.75, -1);
  far.quad([a, at(a) + 1.5, .75], [b, at(b) + 1.5, .75], [b, at(b) + 1.5, -.75], [a, at(a) + 1.5, -.75], [.62, .68, .7]);
  far.quad([a, at(a), -.75], [b, at(b), -.75], [b, at(b), .75], [a, at(a), .75], tint(FRAME, .7));
  yield;
  const n = max(1, Math.round(w / 9));
  for (let k = 0; k < n; k++) {
    const x = a + (b - a) * (k + .8) / n;
    if (x > b - 1 || at(x) < 2.6 || !env.free(...f.at(x, 0), 1)) continue;
    const g = ground(x);
    for (const e of [-1, 1]) far.bar([x, g - .4, e * 1.05], [x, at(x), e * .65], .11, .11, 4, FRAME);
    near.bar([x, g + .5, -1], [x, at(x) - .4, .7], .05, .05, 4, FRAME).bar([x, g + .5, 1], [x, at(x) - .4, -.7], .05, .05, 4, FRAME);
    h.block(x, 0, .4, 2.4, at(x));
  }
  // walkway beside the belt
  const m = [[a + 1.5, at(a + 1.5), 1.35], [b, at(b), 1.35]];
  near.quad([m[0][0], m[0][1], 1.7], [m[1][0], m[1][1], 1.7], [m[1][0], m[1][1], .75], [m[0][0], m[0][1], .75], STEEL).quad([m[0][0], m[0][1], .75], [m[1][0], m[1][1], .75], [m[1][0], m[1][1], 1.7], [m[0][0], m[0][1], 1.7], tint(STEEL, .6));
  rail(near, [[m[0][0], m[0][1], 1.7], [m[1][0], m[1][1], 1.7]], 2.4);
}

/** Pit where the drums are washed out: two basins of grey water behind a kerb, and the sludge dug out of them */
export function* pit({ far, near, seed, drop, block: solid }, { w, d }) {
  const grey = [.55, .56, .54];
  for (const [x, wide, y] of [[-w * .27, w * .42, .22], [w * .12, w * .32, .3]]) {
    far.box(x, -drop, d / 2 - .2, wide, drop + .55, .3, CONCRETE);
    far.box(x, -drop, -d / 2 + .2, wide, drop + .55, .3, CONCRETE);
    for (const e of [-1, 1]) far.box(x + e * (wide / 2 - .15), -drop, 0, .3, drop + .55, d - .1, CONCRETE);
    sheet(far, x, y, 0, wide - .5, d - .5, tint(grey, .8 + y));
    yield;
  }
  heap(far, w * .39, 0, w * .2, d * .8, .8, tint(grey, 1.12), seed);
  near.bar([-w * .06, 0, d / 2 - .5], [-w * .06, 1.3, d / 2 - .5], .04, .04, 5, [.2, .36, .6], 1);
  near.bar([-w * .06, 1.2, d / 2 - .5], [-w * .06 + .5, .1, d / 2 - .1], .04, .04, 5, [.2, .5, .35]);
  solid(-w * .1, 0, w * .76, d, .55);
}

/** Site office of two containers, one on the other, with a stair outside */
export function* office({ far, near, seed, drop, block: solid }, { w, d }) {
  const col = [[.86, .87, .85], [.74, .8, .84]][seed % 2];
  const long = w - 1;
  const deep = d - 1.3;
  const z = -.6;
  for (let k = 0; k < 2; k++) {
    const y = k * 2.65;
    far.box(.5, k ? y : -drop, z, long, k ? 2.6 : drop + 2.6, deep, tint(col, 1 - .06 * k));
    for (const u of [-1.4, 1]) far.box(.5 + u, y + 1, z + deep / 2 + .02, 1.3, 1, .06, GLASS, { bottom: true });
    near.box(.5 + long / 2 - .7, y + .1, z + deep / 2 + .03, .85, 2, .06, tint(col, .6));
    near.box(.5, y + 2.5, z, long + .1, .12, deep + .1, tint(col, .7));
    yield;
  }
  near.box(.5, 2.6, z + deep / 2 + .55, long, .07, 1.1, STEEL, { bottom: true });
  rail(near, [[.5 - long / 2, 2.65, z + deep / 2 + 1.05], [.5 + long / 2, 2.65, z + deep / 2 + 1.05]], 1.5);
  for (let k = 0; k < 9; k++) near.box(-w / 2 + .45, k * .29, d / 2 - .4 - (8 - k) * .3, .8, .05, .28, STEEL, { bottom: true });
  near.box(1.8, 5.25, z, .8, .6, .5, DARK);
  solid(.5, z, long, deep, 5.2);
}
