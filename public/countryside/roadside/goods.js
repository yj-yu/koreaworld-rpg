// Fruit and vegetables of a stand, laid out as each is sold: heaped in crates, in boxes, on the ground, in net sacks, hung up in braids, boiled in a pot.
// Far shapes are the crates and heaps in the colour of the crop, near ones single fruits on top of them. All are drawn in the frame the caller has set.
// ESTIMATED: sizes, a little over life size, and numbers.
import { hash, mix, tint } from '../../nature/kit.js';
import { CROPS } from './crops.js';

const CARTON = [.75, .6, .42];
const PLASTIC = [.85, .87, .86];
const LEAF = [.32, .5, .2];
const POT = [.74, .75, .77];
export const CRATE = { w: .8, d: .5, h: .16 };

const ball = (S, x, y, z, r, col, sides = 5, rows = 1) => S.rock(x, y, z, r, r, r, col, { rough: 0, sunk: 0, sides, rows, smooth: true });
/** The upper half of a fruit, for those that lie side by side in a tray */
function knob(S, x, y, z, r, col) {
  const ring = Array.from({ length: 5 }, (_, i) => [Math.cos(i * Math.PI * .4), Math.sin(i * Math.PI * .4)]);
  ring.forEach(([a, b], i) => {
    const [c, d] = ring[(i + 1) % 5];
    S.tri([x + c * r, y, z + d * r], [x + a * r, y, z + b * r], [x, y + r, z], col, [[c * .9, .43, d * .9], [a * .9, .43, b * .9], [0, 1, 0]]);
  });
}

const varied = (col, a, b) => tint(col, .88 + .2 * hash(a, b, 17));

/** Rows of single fruits over a tray w by d, at most `most` of them */
function rows(S, x, y, z, w, d, crop, seed, most) {
  const { skin, size } = crop;
  let r = size;
  let nx = Math.floor(w / (2 * r));
  let nz = Math.floor(d / (2 * r));
  while (nx * nz > most) { // fewer, larger ones read the same from the road
    r *= 1.1;
    nx = Math.floor(w / (2 * r));
    nz = Math.floor(d / (2 * r));
  }
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) knob(S, x + (i - (nx - 1) / 2) * w / nx, y, z + (j - (nz - 1) / 2) * d / nz, r, varied(skin, seed + i, j));
  }
}

const FORMS = {
  heap(far, near, [x, y, z], crop, seed) {
    far.box(x, y, z, CRATE.w, CRATE.h, CRATE.d, PLASTIC, { top: tint(crop.skin, .8) });
    far.box(x, y + CRATE.h, z, .5, .07, .28, tint(crop.skin, .85), { taper: .8 });
    rows(near, x, y + CRATE.h, z, CRATE.w - .06, CRATE.d - .06, crop, seed, 15);
    rows(near, x, y + CRATE.h + .07, z, .42, .24, crop, seed + 5, 6);
  },
  boxes(far, near, [x, y, z], crop, seed) {
    far.box(x, y, z, CRATE.w, CRATE.h, CRATE.d, CARTON, { top: tint(crop.skin, .75) });
    rows(near, x, y + CRATE.h, z, CRATE.w - .1, CRATE.d - .1, crop, seed, 22);
  },
  punnets(far, near, [x, y, z], crop, seed) {
    far.box(x, y, z, CRATE.w, .06, CRATE.d, CARTON);
    far.box(x, y + .06, z, .74, .06, .44, PLASTIC, { top: tint(crop.skin, .85) });
    for (let i = 0; i < 6; i++) {
      const px = x + (i % 3 - 1) * .26;
      const pz = z + (i < 3 ? -.12 : .12);
      near.rock(px, y + .09, pz, .1, .07, .09, varied(crop.skin, seed, i), { seed: seed + i, rough: .3, sunk: 0, sides: 6, rows: 1 });
    }
  },
  bunches(far, near, [x, y, z], crop, seed) {
    far.box(x, y, z, CRATE.w, CRATE.h, CRATE.d, CARTON, { top: tint(crop.skin, 1.2) });
    for (let i = 0; i < 4; i++) {
      const px = x + (i - 1.5) * .19;
      const col = varied(crop.skin, seed, i);
      near.rock(px, y + CRATE.h - .05, z - .08, .09, .07, .11, col, { seed: seed + i, rough: .2, sunk: 0, sides: 6, rows: 1 });
      near.rock(px, y + CRATE.h - .05, z + .1, .06, .05, .1, col, { seed: seed + i + 9, rough: .2, sunk: 0, sides: 5, rows: 1 });
      near.bar([px, y + CRATE.h + .04, z - .16], [px, y + CRATE.h + .1, z - .2], .012, .012, 3, LEAF, 1);
    }
  },
  ears(far, near, [x, y, z], crop, seed) {
    far.box(x, y, z, CRATE.w, CRATE.h, CRATE.d, PLASTIC, { top: mix(crop.skin, LEAF, .3) });
    for (let i = 0; i < 5; i++) {
      const px = x + (i - 2) * .145;
      const top = y + CRATE.h + .035;
      near.bar([px, top, z - .03], [px, top, z + .22], crop.size * 1.6, crop.size * .8, 4, varied(crop.skin, seed, i), 1);
      near.bar([px, top, z - .22], [px, top, z - .02], .02, crop.size * 1.8, 3, varied(LEAF, seed, i)); // the husk, drawn back
    }
  },
  sacks(far, near, [x, y, z], crop, seed) {
    for (const [i, dx] of [-.21, .21].entries()) {
      const col = varied(crop.skin, seed, i);
      far.bar([x + dx, y, z], [x + dx, y + .4, z], .17, .14, 6, col, 1);
      near.bar([x + dx, y + .4, z], [x + dx, y + .52, z], .13, .03, 6, col);
      near.bar([x + dx, y + .52, z], [x + dx, y + .6, z], .03, .07, 5, tint(col, 1.15), 1);
    }
  },
};

/** One tray or its like for every spot [x, y, z] of a shelf */
export function lay(far, near, name, spots, seed) {
  const crop = CROPS[name];
  spots.forEach((spot, i) => (FORMS[crop.form] || FORMS.boxes)(far, near, spot, crop, seed + i * 13));
}

/** Water melons on straw in front of the stand, y: height of the ground there */
export function onGround(far, near, crop, x, y, z, seed) {
  const { skin, size } = CROPS[crop];
  far.box(x, y - .1, z, 1.9, .16, .7, [.72, .62, .38]);
  for (let i = 0; i < 9; i++) {
    const back = i > 4;
    const col = varied(skin, seed, i);
    ball(back ? near : far, x + (back ? i - 6.5 : i - 2) * .33, y + (back ? size * 2 : .05), z + (back ? 0 : (i % 2 - .5) * .2), size, mix(col, LEAF, .25 * (i % 2)), 6, 2);
  }
}

/** Braids of garlic that hang from a pole at height y */
export function braids(near, crop, x0, x1, y, z, seed) {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const x = x0 + (x1 - x0) * (i + .5) / n;
    near.bar([x, y, z], [x, y - .62, z], .02, .035, 3, [.7, .64, .46], 1);
    for (let j = 0; j < 4; j++) ball(near, x + (j % 2 - .5) * .09, y - .3 - j * .1, z + .03, CROPS[crop].size * 1.15, varied(CROPS[crop].skin, seed + i, j));
  }
}

/** The pot in which corn is boiled, with its lid beside a gas bottle */
export function pot(far, near, x, y, z) {
  far.bar([x, y, z], [x, y + .3, z], .24, .24, 8, [.25, .25, .26]); // burner stand
  far.bar([x, y + .3, z], [x, y + .72, z], .3, .3, 10, POT, 1);
  near.bar([x, y + .72, z], [x, y + .78, z], .31, .12, 10, tint(POT, 1.08), 1);
  near.bar([x, y + .78, z], [x, y + .84, z], .04, .03, 5, [.15, .15, .15], 1);
  near.bar([x + .55, y, z - .1], [x + .55, y + .42, z - .1], .15, .15, 7, [.5, .54, .56], 1);
  near.bar([x + .55, y + .42, z - .1], [x + .55, y + .52, z - .1], .05, .05, 5, [.6, .3, .1], 1);
}
