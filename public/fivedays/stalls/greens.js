// What old women bring from their own fields and from the hills: small heaps in baskets and on newspaper, laid out on a sheet on the ground, by season.
//   Spring: naengi, dallae, mugwort, shoots of the angelica tree. Summer: young radish, courgettes, perilla, stalks of the sweet potato. Autumn and winter: leeks, radishes,
//   cabbages, dried radish leaves.
// ESTIMATED: how many heaps there are and what lies in them.
import { hash, tint } from '../../nature/kit.js';
import { WOOD, bundle, face, heap, pick, sheet, tub, tuft, varied } from './parts.js';

const PAPER = [.86, .85, .8];
const LEAF = [.3, .5, .2];
const PALE = [.86, .88, .74];
const SHEETS = [[.2, .38, .62], [.62, .16, .2], [.8, .78, .7], [.26, .46, .34]];

/** One heap at x, z with its foot at y */
const HEAPS = {
  herbs(S, x, y, z, seed) { heap(S, x, y, z, .17, .09, [.34, .46, .24], seed); tuft(S, x, y + .05, z, .12, .05, LEAF, seed); },
  dallae(S, x, y, z, seed) { for (let i = 0; i < 2; i++) bundle(S, x + (i - .5) * .14, y, z, .36, .035, [.36, .56, .26], [.94, .93, .88], seed + i); },
  shoots(S, x, y, z, seed) { for (let i = 0; i < 4; i++) bundle(S, x + (i - 1.5) * .08, y, z, .22, .03, [.42, .58, .26], [.48, .3, .2], seed + i); },
  leaves(S, x, y, z, seed) { for (let i = 0; i < 2; i++) bundle(S, x + (i - .5) * .2, y, z, .46, .075, LEAF, PALE, seed + i); },
  courgette(S, x, y, z, seed) { for (let i = 0; i < 4; i++) S.bar([x + (i - 1.5) * .09, y + .04, z - .12], [x + (i - 1.5) * .09, y + .04, z + .12], .038, .042, 5, varied([.5, .68, .32], seed, i), 2); },
  perilla(S, x, y, z, seed) { for (let i = 0; i < 6; i++) S.box(x + (i % 3 - 1) * .12, y, z + (i < 3 ? -.07 : .07), .1, .05, .12, varied([.22, .42, .2], seed, i), { yaw: hash(seed, i, 26) }); },
  leek(S, x, y, z, seed) { for (let i = 0; i < 3; i++) bundle(S, x + (i - 1) * .12, y, z, .62, .05, [.3, .52, .3], [.95, .95, .9], seed + i); },
  radish(S, x, y, z, seed) {
    for (let i = 0; i < 3; i++) {
      const px = x + (i - 1) * .15;
      S.bar([px, y + .06, z + .14], [px, y + .06, z - .1], .045, .062, 6, varied([.93, .94, .88], seed, i), 1);
      S.bar([px, y + .06, z - .1], [px, y + .07, z - .15], .062, .03, 6, [.56, .7, .36], 1);
      tuft(S, px, y + .08, z - .15, .12, .06, LEAF, seed + i, 2);
    }
  },
  cabbage(S, x, y, z, seed) { for (let i = 0; i < 2; i++) S.rock(x + (i - .5) * .26, y, z, .13, .12, .17, varied([.56, .7, .36], seed, i), { seed: seed + i, sides: 6, rows: 2, sunk: .1, rough: .12, smooth: true, top: [.88, .9, .72] }); },
  dried(S, x, y, z, seed) { for (let i = 0; i < 2; i++) bundle(S, x + (i - .5) * .18, y, z, .5, .08, [.46, .46, .28], [.62, .56, .36], seed + i); },
  roots(S, x, y, z, seed) { heap(S, x, y, z, .17, .1, [.62, .42, .28], seed); for (let i = 0; i < 4; i++) S.bar([x - .1 + i * .06, y + .08, z - .08], [x - .06 + i * .05, y + .06, z + .12], .02, .012, 4, varied([.7, .5, .34], seed, i)); },
};
const MONTHS = [
  ['radish', 'dried', 'leek', 'roots'], ['herbs', 'dallae', 'dried', 'leek'], ['herbs', 'dallae', 'leek', 'herbs'], ['herbs', 'shoots', 'dallae', 'leek'], ['shoots', 'leaves', 'herbs', 'leek'],
  ['courgette', 'leaves', 'perilla', 'leaves'], ['courgette', 'perilla', 'leaves', 'courgette'], ['perilla', 'courgette', 'leaves', 'roots'], ['leaves', 'roots', 'perilla', 'leek'],
  ['radish', 'leek', 'roots', 'cabbage'], ['cabbage', 'radish', 'leek', 'dried'], ['radish', 'cabbage', 'dried', 'leek'],
];
const HEAP_COLOUR = { herbs: LEAF, dallae: LEAF, shoots: [.44, .54, .26], leaves: LEAF, courgette: [.5, .68, .32], perilla: [.22, .42, .2], leek: [.6, .72, .5], radish: [.9, .92, .84], cabbage: [.62, .74, .42], dried: [.5, .46, .28], roots: [.6, .42, .28] };

export function greens(h, { month, goods }) {
  const { far, near, seed, solid } = h;
  sheet(h, pick(SHEETS, seed), 2.3, 1.2, .25);
  const list = MONTHS[month - 1];
  for (let i = 0; i < 8; i++) {
    if (goods < 2 && hash(seed, i, 27) < .45) continue; // sold
    const x = (i % 4 - 1.5) * .54;
    const z = i < 4 ? .5 : .02;
    const kind = list[(seed + i * 3) % list.length];
    const inTub = hash(seed, i, 28) < .4;
    if (inTub) tub(near, x, .02, z, .2, .1, pick([[.8, .24, .2], [.9, .88, .82], WOOD], seed + i), tint(HEAP_COLOUR[kind], .8), 7);
    else near.quad([x - .22, .035, z + .18], [x + .22, .035, z + .18], [x + .22, .035, z - .18], [x - .22, .035, z - .18], PAPER);
    far.box(x, .03, z, .3, inTub ? .1 : .07, .26, tint(HEAP_COLOUR[kind], .85), { taper: .8 });
    HEAPS[kind](near, x, inTub ? .11 : .05, z, seed + i * 7);
  }
  // the low stool, the bag she brought it in, a pair of scales
  near.box(0, 0, -.62, .3, .24, .24, [.78, .3, .22]);
  near.rock(.75, 0, -.55, .24, .22, .18, [.5, .3, .34], { seed, sides: 7, rows: 2, sunk: .1 });
  near.box(-.8, 0, -.4, .24, .08, .22, [.24, .42, .6], { top: [.8, .82, .82] });
  face(near, [[-.92, .09, -.31], [-.68, .09, -.31], [-.68, .2, -.36], [-.92, .2, -.36]], [.92, .92, .88], [0, 0, 1]);
  solid(0, .25, .6, .3);
}
