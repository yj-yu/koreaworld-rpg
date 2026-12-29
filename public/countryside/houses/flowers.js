// The outside of a flower farm: beds of potted flowers of the season, the canopy where bunches are packed in long boxes, trolleys.
// ESTIMATED: sizes and arrangement; the dates of the flowers are in calendar.js.
import { hash, tint } from '../../nature/kit.js';
import { DARK, LAYER, STEEL, pane } from './parts.js';

export const COLOURS = {
  chrysanthemum: [[.9, .74, .16], [.92, .9, .84], [.66, .22, .42]],
  tulip: [[.82, .16, .16], [.92, .76, .2], [.88, .5, .62]],
  lily: [[.93, .91, .86], [.9, .56, .66], [.92, .62, .2]],
  carnation: [[.82, .14, .2], [.9, .52, .62], [.8, .16, .24]],
  petunia: [[.58, .24, .6], [.86, .3, .5], [.92, .9, .92]],
};
const LEAF = [.3, .47, .22];
const MAT = [.16, .17, .17];

export function* potBeds(h, [kind]) {
  const { far, near, floor, seed } = h;
  const [w, d] = [1.7, 7.4];
  for (let b = 0; b < 3; b++) {
    const x = (b - 1) * 2.15;
    // weed mat that follows the ground
    const at = (u, v) => [x + u * w / 2, floor(x + u * w / 2, v * d / 2) + .03, v * d / 2];
    far.mark(1).quad(at(-1, 1), at(1, 1), at(1, -1), at(-1, -1), MAT).mark();
    if (!kind) { // trays wait upside down for the spring
      if (b === 1) for (let i = 0; i < 4; i++) near.box(x, floor(x, 0) + .03 + i * .09, -.6 + .02 * i, .6, .07, 1.1, tint(DARK, 1.2 + .1 * (i % 2)), { bottom: true });
      continue;
    }
    const col = COLOURS[kind]?.[(b + seed) % 3];
    const y = (floor(x, -d / 2) + floor(x, d / 2)) / 2;
    far.box(x, y, 0, w - .2, .3, d - .3, LEAF, { taper: .95 });
    if (!col) continue;
    far.quad([x - .7, y + .32, d / 2 - .3], [x + .7, y + .32, d / 2 - .3], [x + .7, y + .32, -d / 2 + .3], [x - .7, y + .32, -d / 2 + .3], tint(col, .8));
    for (let i = 0; i < 44; i++) {
      const u = x + ((i % 4) / 3 - .5) * 1.3;
      const v = (Math.floor(i / 4) / 10 - .5) * (d - .8);
      near.blade(u, y + .28, v, .2 + .06 * hash(seed, i, b), .3, hash(i, b, seed) * 6, .02, tint(col, .9 + .25 * hash(seed + i, b, 2)));
    }
    yield;
  }
}

export function* packing(h, [morning, kind]) {
  const { far, near, drop, seed } = h;
  const [w, d] = [4.8, 3.6];
  for (const x of [-1, 1]) for (const z of [-1, 1]) far.bar([x * w / 2, -drop, z * d / 2], [x * w / 2, z > 0 ? 2.7 : 2.3, z * d / 2], .04, .04, 4, STEEL);
  const roof = [[-w / 2 - .2, 2.74, d / 2 + .2], [w / 2 + .2, 2.74, d / 2 + .2], [w / 2 + .2, 2.28, -d / 2 - .2], [-w / 2 - .2, 2.28, -d / 2 - .2]];
  far.quad(...roof, [.62, .7, .74]);
  far.quad(...[...roof].reverse(), [.45, .5, .53]);
  near.box(0, .8, .5, 3, .06, 1, [.8, .8, .76], { bottom: true });
  for (const x of [-1.3, 1.3]) for (const z of [.1, .9]) near.box(x, -drop, z, .06, .8 + drop, .06, STEEL);
  h.block(0, .5, 3, 1, .85);
  yield;
  // flat boxes a metre long, as cut flowers travel
  const card = [.72, .58, .4];
  const n = morning ? 6 : 3;
  for (const x of [-1.4, -.2]) {
    far.box(x, .02, -1.1, 1.05, n * .17, .4, card, { bottom: true });
    for (let i = 1; i < n; i++) pane(near, x, .02 + i * .17, -.9 + LAYER, 1.05, .025, tint(card, .65));
  }
  h.block(-.8, -1.1, 2.3, .45, n * .17);
  for (let i = 0; i < 4; i++) {
    const x = .9 + (i % 2) * .5;
    const z = -1.3 + (i >> 1) * .5;
    near.bar([x, 0, z], [x, .4, z], .14, .18, 7, [.2, .32, .5], 1);
    if (!morning) continue;
    const col = COLOURS[kind]?.[(i + seed) % 3] || COLOURS.lily[i % 3]; // from the heated houses when nothing flowers outside
    near.bar([x, .38, z], [x, .68, z], .1, .17, 6, LEAF);
    near.rock(x, .68, z, .2, .1, .2, col, { seed: seed + i, rough: .2, sunk: .4, sides: 6, rows: 1 });
  }
}

/** Two trolleys with shelves for pots */
export function* trolleys(h) {
  const { near, far, seed } = h;
  for (const e of [-1, 1]) {
    const x = e * .95;
    for (const y of [.18, .72, 1.26]) far.box(x, y, 0, 1.3, .05, .56, [.7, .72, .72], { bottom: true });
    for (const a of [-.62, .62]) for (const b of [-.25, .25]) {
      near.bar([x + a, .12, b], [x + a, 1.75, b], .02, .02, 3, STEEL, 1);
      near.bar([x + a, .07, b - .025], [x + a, .07, b + .025], .07, .07, 6, DARK, 2);
    }
    if (hash(seed, e, 6) < .6) for (let i = 0; i < 5; i++) near.bar([x - .48 + i * .24, .77, 0], [x - .48 + i * .24, .93, 0], .07, .1, 6, [.62, .36, .25], 1);
    yield;
  }
  h.block(0, 0, 3.3, .6, 1.7);
}
