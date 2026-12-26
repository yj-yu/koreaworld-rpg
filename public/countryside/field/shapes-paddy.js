// Small things at the paddies: seedling mats, scarecrows and what else keeps the sparrows off, sheaves, bags of grain. ESTIMATED sizes but for the seedling
// tray, which everywhere is 58 by 28 by 3 cm so that its mat fits the transplanter.
import { hash, mix, tint } from '../../nature/kit.js';
import { DARK, STRAW, WOOD, ribbon } from './parts.js';

export const TRAY = [.58, .28, .03];
const YOUNG = [.42, .62, .2];

/** Mats of seedlings laid out in n by m trays along x, one box, its edge dark with roots */
export function mats(far, near, n, m, seed) {
  const [l, w] = TRAY;
  far.box(0, -.16, 0, n * l, .23, m * w, tint(DARK, 1.2), { top: YOUNG });
  // blades stand over the edge; the ones inside make one green
  for (let k = 0; k < n * 3; k++) {
    const x = ((k + hash(k, seed, 1)) / (n * 3) - .5) * n * l;
    const z = (hash(k, seed, 2) - .5) * m * w;
    near.blade(x, .06, z, .1 + .05 * hash(k, seed, 3), .09, hash(k, seed, 4) * 6, .02, tint(YOUNG, .85 + .35 * hash(k, seed, 5)));
  }
}

/** Empty trays piled up */
export function emptyTrays(S, count, col) {
  const h = count * TRAY[2] * .6; // they sit in each other
  S.box(0, 0, 0, TRAY[0], h, TRAY[1], col, { top: tint(col, .6) });
}

const SHIRTS = [[.63, .2, .17], [.2, .32, .55], [.75, .7, .6], [.32, .44, .3], [.72, .55, .2], [.55, .3, .48]];

export function scarecrow(far, near, seed) {
  const h = k => hash(seed, k, 7);
  const shirt = SHIRTS[Math.floor(h(1) * SHIRTS.length)];
  const cloth = [.86, .8, .68];
  const reach = .72 + .12 * h(2);
  far.bar([0, -.3, 0], [0, 1.5, 0], .03, .025, 4, WOOD);
  far.bar([-reach, 1.28, 0], [reach, 1.28 + .1 * (h(3) - .5), 0], .022, .022, 4, WOOD, 2);
  far.box(0, .72, 0, .52, .62, .2, shirt, { taper: .84, bottom: true });
  for (const e of [-1, 1]) far.box(e * .42, 1.17, 0, .44, .2, .16, tint(shirt, .93), { bottom: true });
  far.rock(0, 1.36, 0, .13, .17, .13, cloth, { seed, rough: .06, sunk: 0, sides: 6, rows: 2, smooth: true });
  if (h(4) < .65) { // straw hat, else a cap
    far.bar([0, 1.58, 0], [0, 1.78, 0], .33, .04, 8, STRAW, 1);
    far.bar([0, 1.585, 0], [0, 1.58, 0], .33, .33, 8, tint(STRAW, .75), 1);
  } else {
    far.box(0, 1.6, 0, .25, .12, .25, tint(shirt, .6), { taper: .8 });
    near.box(0, 1.6, .18, .2, .02, .14, tint(shirt, .5), { bottom: true });
  }
  if (h(5) < .5) far.box(0, .28, 0, .4, .46, .17, [.27, .3, .37], { taper: 1.15 });
  for (const e of [-1, 1]) {
    near.blade(e * reach, 1.2, 0, .12, .14, e, .05, STRAW); // straw for hands
    near.box(e * .045, 1.5, .115, .025, .025, .02, DARK);
  }
  near.box(0, 1.43, .115, .07, .015, .02, [.5, .16, .13]);
  near.box(0, .96, .1, .012, .3, .02, tint(shirt, .6));
}

/** Red and silver tape that hums and flashes between two canes of height h. b: the second cane as [x, y, z] */
export function birdTape(near, b, h) {
  const n = 7;
  const at = k => {
    const t = k / n;
    return [b[0] * t, b[1] * t + h - .28 * Math.sin(Math.PI * t), b[2] * t];
  };
  near.mark(0, 0, h * 1.6); // it moves in the wind
  for (let k = 0; k < n; k++) ribbon(near, at(k), at(k + 1), .05, k % 2 ? [.78, .12, .12] : [.86, .87, .88], k % 2 ? [.86, .87, .88] : [.78, .12, .12]);
  near.mark();
}

export const cane = (S, h) => S.bar([0, -.25, 0], [0, h, 0], .02, .014, 4, [.62, .58, .4], 1);

/** Kite in the form of a hawk on a long rod: it circles over ripe rice in place of a scarecrow */
export function hawk(S, h) {
  S.bar([0, -.3, 0], [.5, h, 0], .025, .01, 4, [.35, .35, .36]);
  S.mark(0, 0, h * 1.3);
  const c = [.2, .16, .13];
  const [x, y] = [.55, h - .5];
  const both = (a, b, d, col) => S.tri(a, b, d, col).tri(b, a, d, col);
  S.bar([x, h, 0], [x, y, 0], .006, .006, 3, DARK);
  for (const e of [-1, 1]) {
    both([x, y, .22], [x, y, -.2], [x + e * .42, y + .12, .1], c);
    both([x + e * .42, y + .12, .1], [x, y, -.2], [x + e * .85, y + .02, -.16], tint(c, 1.25));
  }
  both([x - .14, y, -.5], [x + .14, y, -.5], [x, y, -.1], mix(c, [.8, .75, .65], .35));
  S.mark();
}

/** Four sheaves leant together with the ears up, as rice cut by hand dries in the field */
export function stook(far, near, seed) {
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + hash(seed, k, 11) * .4;
    const p = r => [Math.cos(a) * r, Math.sin(a) * r];
    const [fx, fz] = p(.34);
    const [bx, bz] = p(.14);
    const [ex, ez] = p(.04);
    const c = tint(STRAW, .88 + .22 * hash(seed, k, 12));
    far.bar([fx, -.05, fz], [bx, .62, bz], .17, .075, 4, c);
    far.bar([bx, .62, bz], [ex, .98, ez], .075, .17, 4, mix(c, [.8, .62, .22], .5), 1);
    near.bar([bx * 1.04, .6, bz * 1.04], [bx, .65, bz], .09, .09, 4, tint(STRAW, .65)); // the straw band
  }
}

/** Round stack of sheaves with a cap of straw against the rain */
export function rick(far, near, seed) {
  const r = 1.05 + .2 * hash(seed, 1, 13);
  far.bar([0, -.15, 0], [0, 1.5, 0], r, r * 1.06, 10, tint(STRAW, .92));
  far.bar([0, 1.48, 0], [0, 2.45, 0], r * 1.22, .06, 10, tint(STRAW, .74), 1);
  far.bar([0, 1.5, 0], [0, 1.47, 0], r * 1.22, r * 1.22, 10, tint(STRAW, .5), 1);
  for (let k = 0; k < 3; k++) near.bar([0, .3 + k * .4, 0], [0, .34 + k * .4, 0], r * (1.02 + k * .016), r * (1.02 + k * .016), 10, tint(STRAW, .68));
  near.bar([0, 2.3, 0], [0, 2.62, 0], .1, .05, 5, tint(STRAW, .6), 1);
}

/** Bulk bag for a tonne, or for 800 kg of rice, with four loops */
export function bulkBag(far, near, full) {
  const h = full ? 1.05 : .55;
  const c = [.88, .88, .84];
  far.box(0, 0, 0, 1.02, h * .5, 1.02, tint(c, .93), { taper: 1.06 });
  far.box(0, h * .5, 0, 1.08, h * .5, 1.08, c, { taper: .9 });
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) near.bar([x * .42, h - .02, z * .42], [x * .25, h + .2, z * .25], .025, .025, 4, [.2, .34, .56]);
  if (full) near.bar([0, h - .02, 0], [0, h + .16, 0], .12, .2, 6, c, 1);
}
