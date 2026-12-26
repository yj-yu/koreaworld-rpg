// Things at the dry fields and below the woods: beehives, the electric fence against wild boar, manure and fertiliser, melon beds.
// Fence: wires at 20, 40 and 60 cm with posts 3 to 4 m apart are the advice against boar in the guides of Tottori and Toyama
// prefectures in Japan. ESTIMATED: that Korean fences are alike; hives with the outside of a Langstroth body for ten frames, 51 by 42 by 24 cm; colours,
// numbers and all other sizes.
import { hash, mix, tint } from '../../nature/kit.js';
import { CONCRETE, DARK, LEAF, STEEL, WOOD, gable, panel } from './parts.js';

const HIVES = [[.78, .7, .5], [.36, .56, .66], [.84, .82, .74], [.76, .63, .24], [.5, .63, .48]];

/** Hive on two bricks, flight hole to the front. supers: bodies on top of the first; wrapped: under its winter cover */
export function hive(far, near, seed, supers, wrapped) {
  const c = tint(HIVES[Math.floor(hash(seed, 1, 21) * HIVES.length)], .92 + .16 * hash(seed, 2, 21));
  const h = .25 * (1 + supers);
  if (wrapped) {
    far.box(0, 0, 0, .58, h + .24, .66, [.21, .22, .24], { taper: .93, top: [.58, .6, .62] });
    panel(near, 0, .36, 0, .1, .2, .06, DARK);
    near.box(.05, h + .24, 0, .22, .09, .17, tint(CONCRETE, .9));
    return;
  }
  far.box(0, .12, 0, .42, h, .51, c, { bottom: true });
  far.box(0, .12 + h, 0, .47, .06, .56, [.66, .68, .69], { bottom: true });
  near.box(0, -.1, 0, .32, .22, .4, tint(CONCRETE, .85));
  near.box(0, .11, .31, .34, .02, .12, tint(c, .8));
  panel(near, 0, .285, 0, .135, .24, .025, DARK);
  if (supers) panel(near, 0, .285, 0, .12 + .245, .42, .012, tint(c, .55));
  near.box(.06, .18 + h, -.05, .2, .08, .16, tint(CONCRETE, .85)); // a stone keeps the lid on
}

/** Ridge tent where a beekeeper sleeps beside the hives while the acacia flowers, open at the front */
export function keeperTent(far, near) {
  const c = [.2, .36, .5];
  gable(far, 0, .02, 0, 2.3, 3.2, 1.75, .02, c, tint(c, .55));
  far.tri([1.15, 0, -1.6], [-1.15, 0, -1.6], [0, 1.75, -1.6], tint(c, .85));
  near.box(.2, 0, -.5, .8, .2, 1.8, [.55, .5, .42]);
  near.box(1.75, 0, 1.6, .5, .42, .36, [.75, .3, .18]); // cool box
  near.bar([-1.6, 0, 1.4], [-1.6, .62, 1.4], .3, .3, 8, STEEL, 1); // honey drum
}

export const WIRES = [.2, .4, .6];
export const POST = 3.5;
const HIGH = .95;

export function fencePost(far, near) {
  far.bar([0, -.3, 0], [0, HIGH, 0], .022, .018, 4, [.85, .83, .3], 1);
  for (const y of WIRES) panel(near, 0, .035, 0, y - .03, .05, .07, DARK);
}
/** The wires from one post to the next, b: its place in the frame of the first */
export function fenceWires(near, b) {
  for (const y of WIRES) near.bar([0, y, .05], [b[0], b[1] + y, b[2] + .05], .007, .007, 3, y === WIRES[1] ? [.9, .45, .12] : [.86, .86, .84]);
}
/** Energiser in a box on a post under its solar panel */
export function energiser(far, near) {
  far.bar([0, -.35, 0], [0, 1.7, 0], .035, .035, 5, STEEL, 1);
  far.box(0, .8, .12, .36, .46, .2, [.82, .83, .8], { bottom: true });
  // the panel looks up to the south
  far.quad([-.36, 1.55, .3], [.36, 1.55, .3], [.36, 1.95, -.16], [-.36, 1.95, -.16], [.1, .13, .24]);
  far.quad([.36, 1.52, .3], [-.36, 1.52, .3], [-.36, 1.92, -.16], [.36, 1.92, -.16], [.6, .61, .6]);
  near.box(.24, -.2, .1, .02, .7, .02, [.6, .42, .24]); // earth rod
  near.bar([.24, .48, .1], [.1, .82, .12], .01, .01, 3, DARK);
}
/** Yellow board, face at z = .03 */
export const warning = S => S.box(0, 0, 0, .44, .28, .05, [.93, .76, .1], { bottom: true });

const SACKS = [[.86, .85, .8], [.36, .56, .34], [.85, .72, .3], [.3, .44, .62]];

/** Pallet of 20 kg sacks, five to a layer. layers: 4 to 10 */
export function sackPallet(far, near, seed, layers) {
  const c = SACKS[Math.floor(hash(seed, 1, 23) * SACKS.length)];
  const h = .12 * layers;
  far.box(0, 0, 0, 1.12, .13, 1.12, WOOD);
  far.box(0, .13, 0, 1.06, h, 1.06, c, { taper: .96, top: tint(c, 1.05) });
  for (let k = 1; k < layers; k++) for (const side of [0, 1, 2, 3]) panel(near, side, .56 - .02 * k / layers, 0, .12 + k * .12, 1.03, .02, tint(c, .6));
  for (let k = 0; k < 2; k++) near.box((k - .5) * .5, .13 + h, .1 * (hash(seed, k, 24) - .5), .42, .1, .8, tint(c, .95), { yaw: .2 * (hash(seed, k, 25) - .5), taper: .9 });
}

/** Heap of farmyard manure, half under a sheet held down by tyres */
export function heap(far, near, seed) {
  const c = [.24, .17, .11];
  far.rock(0, 0, 0, 2.0, 1.15, 1.6, c, { seed, rough: .14, sunk: .32, sides: 9, rows: 3, top: tint(c, 1.15) });
  far.rock(-.22, .05, 0, 1.75, 1.2, 1.66, [.17, .31, .5], { seed, rough: .1, sunk: .33, sides: 9, rows: 2 });
  for (const [x, z] of [[-.9, .8], [-.2, -.9]]) near.bar([x, .62, z], [x + .02, .74, z + .02], .3, .3, 9, DARK, 2);
}

/** Clump of leaves over a melon bed */
export function vine(S, seed) {
  const c = mix(LEAF, [.42, .52, .22], hash(seed, 1, 26) * .6);
  S.rock(0, .06, 0, .62, .2, .55, c, { seed, rough: .35, sunk: .3, sides: 6, rows: 1, top: tint(c, 1.15) });
}
/** Watermelon with dark stripes, or a yellow melon */
export function melon(S, seed, yellow) {
  const r = yellow ? .085 : .13 + .03 * hash(seed, 1, 27);
  if (yellow) {
    S.rock(0, 0, 0, r * 1.35, r, r, [.88, .72, .12], { seed, rough: .03, sunk: .05, sides: 6, rows: 2, smooth: true });
    return;
  }
  S.rock(0, 0, 0, r * 1.08, r, r, [.14, .26, .1], { seed, rough: .03, sunk: .05, sides: 7, rows: 2, smooth: true, top: [.3, .44, .18] });
}
