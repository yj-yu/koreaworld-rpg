// Goods of any workshop: wrapped pallet loads, piles of empty pallets, a steel rack.
// ESTIMATED: all sizes, the usual pallet of 1.1 by 1.1 m, heights, colours, what stands on the rack.
import { hash, tint } from '../../nature/kit.js';
import { DARK, LAYER, WHITE, field, sideField } from '../town/forms.js';

const WOOD = [.64, .52, .36];
const PLASTIC = [.2, .36, .56];
const CARTON = [.68, .54, .37];
const FILM = [.8, .83, .85];
const SIDE = 1.1;
export const DECK = .15; // height of a pallet

/** A loaded pallet's foot: the deck and the dark gap under it, down to the lowest ground */
export function deck(h, x, z, col = WOOD) {
  h.near.box(x, .1, z, SIDE, .05, SIDE, col, { bottom: true });
  h.near.box(x, -h.drop, z, SIDE * .86, .1 + h.drop, SIDE * .86, tint(col, .45));
}

/** Cartons or parts under stretch film, one or two pallets high */
export function wrapped(h, { packed, high }) {
  const { far, near, seed } = h;
  const film = packed === 'film';
  const col = tint(film ? FILM : CARTON, .92 + .16 * hash(seed, 1, 51));
  for (let i = 0; i < high; i++) {
    const y = i * 1.35;
    const tall = 1 + .15 * hash(seed, 2 + i, 51);
    if (i) near.box(0, y + .02, 0, SIDE, .05, SIDE, WOOD, { bottom: true });
    else deck(h, 0, 0);
    far.box(0, y + DECK, 0, 1.04, i < high - 1 ? 1.2 : tall, 1.04, col, { top: tint(col, 1.12) });
    if (film) for (const at of [.3, .72]) for (const e of [-1, 1]) {
      field(near, 0, y + DECK + at, .52 + LAYER, 1, .1, tint(col, 1.14));
      sideField(near, e * (.52 + LAYER), y + DECK + at, 0, 1, .1, tint(col, 1.14));
    }
    // the joints between the cartons
    else for (const at of [.36, .7]) {
      field(near, 0, y + DECK + at, .52 + LAYER, 1.02, .025, tint(col, .55));
      for (const e of [-1, 1]) sideField(near, e * (.52 + LAYER), y + DECK + at, 0, 1.02, .025, tint(col, .55));
    }
    field(near, .22, y + DECK + .5, .52 + LAYER * 1.6, .22, .16, WHITE);
  }
  h.solid(0, 0, .56, high * 1.3);
}

/** Empty pallets on top of each other, some a little out of line */
export function empties(h, { n, plastic }) {
  const { far, near, seed } = h;
  const col = plastic ? PLASTIC : WOOD;
  far.box(0, -h.drop, 0, .98, n * DECK + h.drop - .03, .98, tint(col, .42));
  for (let i = 0; i < n; i++) {
    const q = k => hash(seed + i, k, 52) - .5;
    near.box(q(1) * .06, i * DECK + .1, q(2) * .06, SIDE, .045, SIDE, tint(col, 1 + q(3) * .3), { bottom: true, yaw: q(4) * .06 });
  }
  far.box(0, n * DECK - .05, 0, 1.06, .04, 1.06, col);
  h.solid(0, 0, .56, n * DECK);
}

/** Steel rack with two shelves of boxes and drums of wire */
export function rack(h) {
  const { far, near, seed } = h;
  const blue = [.2, .32, .52];
  const orange = [.86, .42, .12];
  for (const x of [-1.35, 0, 1.35]) for (const z of [-.45, .45]) far.bar([x, -h.drop, z], [x, 2.7, z], .04, .04, 4, blue, 1);
  for (const y of [1.1, 2.2]) for (const z of [-.45, .45]) near.box(0, y, z, 2.7, .1, .05, orange, { bottom: true });
  for (let i = 0; i < 6; i++) {
    const x = i % 2 ? .68 : -.68;
    const y = [0, 1.2, 2.3][Math.floor(i / 2)];
    const q = hash(seed, i, 53);
    if (q < .22) continue;
    if (i < 2) near.box(x, -h.drop, 0, 1.06, .1 + h.drop, .84, DARK);
    else near.box(x, y - .05, 0, 1.2, .05, .94, WOOD, { bottom: true });
    if (q < .6) far.box(x, y + .1 * (i < 2), 0, 1, .4 + q * .5, .82, tint(CARTON, .8 + q * .5));
    else far.bar([x - .3, y + .45, 0], [x + .3, y + .45, 0], .4, .4, 8, tint([.45, .47, .5], .7 + q * .5), 2);
  }
  for (const x of [-.8, .8]) h.solid(x, 0, .6, 2.6);
}
