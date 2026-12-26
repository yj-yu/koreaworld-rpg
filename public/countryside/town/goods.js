// What is bought and sold on the open ground of a town: rice for the state in large and small sacks, nets of onions and garlic, compost and fertiliser on pallets,
// cabbages and radishes for kimchi, trays of seedlings.
// Sources: rice comes in bags of 800 kg and in sacks of 40 kg, is weighed and its quality is checked on the spot (kbmaeil.com, November 2026; NAQS on korea.kr).
// ESTIMATED: sizes (large bag 1 by 1 by 1.05 m, small sack .8 by .5 m, pallet 1.1 m), colours of sacks and nets, form of the fork lift truck.
import { hash, tint } from '../../nature/kit.js';
import { DARK, INK, LAYER, STEEL, board, face, field, prism, wheel } from './forms.js';

const WOOD = [.62, .5, .35];
const PLASTIC = [.2, .34, .52];
const IVORY = [.88, .88, .84];
/** Sacks by goods: colour, height of a layer */
const SACKS = {
  rice: { col: [.86, .84, .74], thick: .17 },
  onion: { col: [.78, .3, .16], thick: .19 },
  garlic: { col: [.84, .72, .56], thick: .2 },
  radish: { col: [.82, .86, .74], thick: .2 },
  compost: { col: [.3, .46, .3], thick: .15 },
  fertiliser: { col: [.9, .9, .86], thick: .13 },
};
const PRINT = { compost: [.92, .86, .3], fertiliser: [.24, .5, .7], rice: [.2, .42, .3] };

function palletAt(h, x, z) {
  const { near, drop } = h;
  const col = h.seed % 2 ? WOOD : PLASTIC;
  near.box(x, .09, z, 1.1, .06, 1.1, col, { bottom: true });
  near.box(x, -drop, z, .8, .09 + drop, .9, tint(col, .5));
}

/** Layers of sacks, l across and d deep, laid crosswise: every layer a little out of line. From afar they are one block */
export function layers(h, x, y, z, l, d, goods, n) {
  const { far, near, seed } = h;
  const { col, thick } = SACKS[goods];
  far.box(x, y, z, l * .88, n * thick - .03, d * .88, tint(col, .86));
  for (let i = 0; i < n; i++) {
    const q = k => hash(seed + i, k, 71) - .5;
    const top = i === n - 1;
    const [dx, dz] = [q(1) * .05, q(2) * .05];
    near.box(x + dx, y + i * thick, z + dz, l * (.95 + .06 * q(3)), thick - .012, d * (.95 + .06 * q(4)), tint(col, .84 + .1 * (i % 2) + .12 * q(5)));
    // the ends of the sacks show in the front and at the sides
    if (i % 2) field(near, x + dx - .2 * l, y + i * thick, z + dz + d * .5 + LAYER, .035, thick - .02, tint(col, .5));
    if (PRINT[goods] && i % 2) field(near, x + dx, y + i * thick + thick * .25, z + dz + d * .5 + LAYER, l * .3, thick * .4, PRINT[goods]);
    if (top) for (let k = 0; k < 3; k++) near.box(x + (k - 1) * l / 3.1, y + n * thick - .02, z + q(6 + k) * .06, l / 3.5, thick * .55, d * .86, tint(col, 1 + .16 * q(9 + k)), { taper: .8, yaw: q(12 + k) * .12 });
  }
}

export function pallet(h, { goods, layers: n }) {
  palletAt(h, 0, 0);
  layers(h, 0, .15, 0, 1.05, 1.02, goods, n);
  h.solid(0, 0, .58, 1.2);
}

/** Large bags on pallets, two in front and the rest behind */
export function bags(h, { n }) {
  const { far, near, seed } = h;
  for (let i = 0; i < n; i++) {
    const x = i < 2 ? (i - .5) * 1.18 : -.55 + .2 * hash(seed, i, 76);
    const z = (i < 2 ? .5 : -.5) * 1.2;
    const q = hash(seed, i, 72);
    palletAt(h, x, z);
    far.box(x, .15, z, 1, .92, .98, tint(IVORY, .92 + .1 * q), { taper: 1.02, yaw: (q - .5) * .08 });
    near.box(x, 1.07, z, .94, .16, .92, tint(IVORY, .97), { taper: .5 });
    for (const a of [-1, 1]) near.bar([x + a * .44, .98, z + a * .42], [x + a * .1, 1.42, z + a * .08], .025, .025, 3, [.24, .42, .66]);
    field(near, x, .45, z + .5 + LAYER, .5, .34, [.93, .93, .9]);
    field(near, x, .66, z + .5 + LAYER * 2, .5, .08, PRINT.rice);
    h.solid(x, z, .55, 1.2);
  }
  h.text('공공비축벼', -.59, .6 + .5 + LAYER * 2, .22, .5, .09, INK);
}

/** Small fork lift truck, its forks to +z */
export function forklift(h) {
  const { far, near } = h;
  const col = [.9, .62, .1];
  prism(far, [[.7, .16], [.7, .62], [.1, .7], [-.55, .95], [-1.05, .9], [-1.05, .2]], -.52, .52, col);
  far.box(0, .15, -1.12, .98, .72, .2, DARK, { bottom: true }); // counterweight
  for (const x of [-.46, .46]) {
    wheel(far, x, .5, .27, .2, 8);
    wheel(near, x, -.75, .22, .18, 6);
    near.bar([x, .85, -.8], [x * .92, 2, -.6], .03, .03, 3, DARK).bar([x, .62, .62], [x * .92, 2, .3], .03, .03, 3, DARK);
    far.bar([x * .55, .08, .82], [x * .55, 2.05, .82], .045, .045, 4, DARK, 1);
    far.box(x * .55, .06, 1.35, .1, .04, 1, STEEL, { bottom: true });
  }
  far.box(0, 2, -.15, .92, .05, 1, DARK, { bottom: true });
  for (const y of [.3, 1.1, 1.95]) near.box(0, y, .82, .56, .08, .07, DARK, { bottom: true });
  near.box(0, .74, -.32, .44, .12, .42, DARK).box(0, .84, -.52, .42, .42, .08, DARK);
  near.bar([0, .66, .3], [0, 1, .16], .025, .025, 4, DARK).bar([0, 1, .16], [0, 1.03, .14], .15, .15, 8, DARK, 2);
  for (const z of [-.6, .2]) h.solid(0, z, .55, 2);
}

/** Where the inspector works: a platform scale with a sack on it and a table with sample trays under a parasol */
export function inspection(h) {
  const { far, near, drop } = h;
  far.box(-.5, -drop, .1, .62, .12 + drop, .8, STEEL);
  far.bar([-.5, .12, -.26], [-.5, 1.05, -.26], .035, .035, 4, STEEL);
  near.box(-.5, 1.05, -.24, .3, .22, .12, DARK, { bottom: true });
  near.mark(0, .4);
  field(near, -.5, 1.1, -.18 + LAYER, .2, .09, [.8, .2, .14]);
  near.mark();
  far.box(-.5, .12, .14, .46, .62, .3, SACKS.rice.col, { taper: .86 });
  far.box(.5, .7, 0, .9, .04, .6, [.9, .9, .88], { bottom: true });
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) near.bar([.5 + a * .4, -drop, b * .25], [.5 + a * .4, .7, b * .25], .02, .02, 3, STEEL);
  for (let i = 0; i < 3; i++) near.box(.22 + i * .28, .74, .05, .22, .03, .32, [.12, .14, .16], { top: [.86, .74, .42] });
  h.solid(-.5, 0, .35, 1.1);
  h.solid(.5, 0, .4, .8);
}

/** Cabbages poured out on a sheet */
export function heap(h) {
  const { far, near, seed } = h;
  far.rock(0, 0, 0, 1.15, .62, .95, [.56, .68, .38], { seed, sides: 9, rows: 2, sunk: .32, rough: .18, top: [.68, .78, .5] });
  for (let i = 0; i < 20; i++) {
    const a = i * 2.4;
    const up = i < 12 ? .15 : .75;
    near.rock(Math.cos(a) * Math.cos(up) * .97, .2 + .56 * Math.sin(up), Math.sin(a) * Math.cos(up) * .8, .22, .15, .2, tint([.6, .74, .4], .85 + .3 * hash(seed, i, 73)), { seed: seed + i, sides: 6, rows: 1, sunk: .4, rough: .15, smooth: true, top: [.8, .87, .62] });
  }
  h.solid(0, 0, .95, .6);
}

/** Three nets standing beside each other, tied at the top */
export function netting(h, { goods }) {
  const { far, near, seed } = h;
  const { col } = SACKS[goods];
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * .52;
    const z = (hash(seed, i, 74) - .5) * .3;
    far.box(x, 0, z, .42, .62, .36, tint(col, .9 + .1 * i), { taper: .78 });
    near.box(x, .62, z, .2, .14, .16, tint(col, .8), { taper: .4 });
    for (const y of [.15, .36]) field(near, x, y, z + .18 + LAYER, .3, .05, tint(col, .66));
    h.solid(x, z, .22, .7);
  }
}

const CROPS = [{ leaf: [.24, .46, .18], h: .2 }, { leaf: [.34, .5, .3], h: .24 }, { leaf: [.42, .58, .24], h: .15 }];

/** Black trays with seedlings, four by two, on the ground */
export function trays(h, { crop }) {
  const { far, near, seed } = h;
  const { leaf, h: tall } = CROPS[crop];
  far.box(0, -h.drop, 0, 2.66, .05 + h.drop, 1.28, [.12, .12, .13]);
  far.box(0, .05, 0, 2.56, tall * .4, 1.18, tint(leaf, .6), { taper: .97 });
  for (let i = 0; i < 8; i++) {
    const x = (i % 4 - 1.5) * .7;
    const z = i < 4 ? .32 : -.32;
    const c = tint(leaf, .86 + .28 * hash(seed, i, 75));
    near.box(x, .06, z, .56, tall * .55, .54, tint(c, .8), { taper: .94 });
    for (let k = 0; k < 9; k++) near.blade(x + (k % 3 - 1) * .18, .07 + tall * .4, z + (Math.floor(k / 3) - 1) * .18, tall * .8, .13, k * 2.1 + i, .06, tint(c, 1.15));
  }
}

/** A piece of cardboard on a stick with what is for sale */
export function price(h, { words }) {
  const { far, near } = h;
  near.bar([0, -h.drop - .1, -.03], [0, .6, -.03], .025, .025, 4, WOOD);
  board(far, 0, .55, 0, .86, .56, .04, [.78, .66, .46]);
  words.forEach((w, i) => h.text(w, 0, .02 + LAYER, .38, .87 - i * .24, .17, i ? [.12, .16, .4] : [.72, .1, .08]));
  face(near, [[-.43, 1.11, .02], [.43, 1.11, .02], [.43, 1.11, -.02], [-.43, 1.11, -.02]], tint(WOOD, 1.1), [0, 1, 0]);
  h.solid(0, 0, .2, 1.1);
}
