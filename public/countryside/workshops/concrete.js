// Ready-mixed concrete and cement goods: bays with sand and gravel, the small batching plant, mixer lorries; blocks, pavers and rings for shafts.
// ESTIMATED: all sizes. The usual cement block of 390 by 190 by 190 mm, a plant for one mixer at a time, a mixer lorry of 7 m.
import { hash, tint } from '../../nature/kit.js';
import { CONCRETE, DARK, GLASS, LAYER, STEEL, face, field, prism, rim, sideField, wheel } from '../town/forms.js';
import { lathe } from '../yard/parts.js';
import { cone } from './round.js';
import { deck } from './stacks.js';

const SAND = [.74, .64, .47];
const GRAVEL = [.55, .55, .54];
const SHEET = [.24, .42, .62];

/** Three bays between concrete walls, open at the front. frost: sheets over the heaps */
export function bunkers(h, { frost }) {
  const { far, near, seed } = h;
  const y = -h.drop - .1;
  const wall = tint(CONCRETE, .92);
  far.box(0, y, -2.05, 7.9, 2 - y, .24, wall);
  for (let i = 0; i < 4; i++) {
    const x = -3.83 + i * 2.553;
    far.box(x, y, -.3, .22, 2 - y, 3.3, wall);
    for (const z of [-1.4, -.2, .9]) h.solid(x, z, .2, 2);
  }
  for (let i = 0; i < 3; i++) {
    const x = -2.553 + i * 2.553;
    const col = frost ? SHEET : tint([SAND, GRAVEL, tint(GRAVEL, .8)][i], .95 + .1 * hash(seed, i, 61));
    const tall = 1.25 + .4 * hash(seed, i + 3, 61);
    cone(far, x, -h.drop, -.75, 1.13, tall + h.drop, col, { seed: seed + i, rough: frost ? .02 : .1 });
    near.box(x, 1.55, -1.92, .5, .28, .05, [.9, .9, .86], { bottom: true });
    h.text(['모래', '자갈', '쇄석'][i], x, -1.89 + LAYER, .22, 1.59, .19, [.1, .12, .14]);
    // old tyres hold the sheet down
    if (frost) for (const [a, b, up] of [[-.45, .45, .42], [.5, .35, .42], [0, 0, .97]]) near.bar([x + a, up * tall - .06, -.75 + b], [x + a, up * tall + .12, -.75 + b], .26, .26, 7, DARK, 2);
    for (const z of [-1.1, -.3]) h.solid(x, z, .85, tall * .8);
  }
}

/** Batching plant: cement silo on legs, mixer house over the bay for the lorry, belt that brings sand and gravel up */
export function batch(h) {
  const { far, near } = h;
  const white = [.84, .85, .83];
  const y = -h.drop - .1;
  lathe(far, 2.4, 0, -1.6, [[.22, 2.2], [1.15, 3.7], [1.15, 8.4], [0, 8.9]], 10, [tint(white, .85), white, tint(white, .92)]);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) far.bar([2.4 + a * .85, y, -1.6 + b * .85], [2.4 + a * .8, 4, -1.6 + b * .8], .09, .09, 4, STEEL);
  far.box(-.2, 3.7, -1.2, 2.6, 2.5, 2.6, [.36, .5, .58], { bottom: true, top: [.5, .56, .6] });
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    far.box(-.2 + a * 1.18, y, -1.2 + b * 1.18, .2, 3.7 - y, .2, STEEL);
    h.solid(-.2 + a * 1.18, -1.2 + b * 1.18, .2, 3.7);
  }
  near.bar([-.2, 3, -1.2], [-.2, 3.75, -1.2], .2, .55, 8, DARK, 1); // mouth over the drum of the lorry
  near.bar([2.4, 2.25, -1.6], [.9, 4.4, -1.4], .13, .13, 5, tint(white, .8), 2); // screw for the cement
  near.box(2.4, 8.85, -1.6, .6, .7, .6, [.6, .62, .62], { bottom: true }); // filter
  for (const e of [-1, 1]) near.bar([2.4 + e * .2, 2.5, -.38], [2.4 + e * .2, 8.5, -.42], .03, .03, 3, STEEL);
  for (let i = 0; i < 9; i++) near.box(2.4, 3 + i * .62, -.4, .4, .04, .04, STEEL, { bottom: true });
  field(near, -.2, 4.5, .1 + LAYER, 1.1, .7, GLASS);
  // the belt runs down to the front left, where the loader fills its hopper
  const [a, b] = [[-1.4, 5.7, -1.2], [-3.5, .9, 1.7]];
  far.bar(a, b, .28, .28, 4, [.62, .5, .2], 2);
  near.bar([-2.5, y, .3], [-2.5, 3, .3], .06, .06, 4, STEEL);
  lathe(far, -3.5, 0, 1.7, [[.35, .1 - h.drop], [.72, .95], [.6, .95], [0, .6]], 4, [.5, .42, .2]);
  h.solid(-3.5, 1.7, .6, 1);
  h.solid(-2.5, .3, .15, 3);
  h.solid(2.4, -1.6, 1, 8);
}

const DRUM = [[.35, -3.35, 2.75], [.86, -2.5, 2.3], [1.06, -1, 1.98], [.78, .5, 1.72], [.45, .75, 1.68]]; // radius, z, y of its axis

/** Mixer lorry, driving along +z */
export function mixer(h) {
  const { far, near, seed } = h;
  const col = [[.9, .9, .88], [.86, .66, .16], [.32, .5, .64]][seed % 3];
  prism(far, [[3.45, .5], [3.5, 1.4], [3.3, 2.6], [1.75, 2.65], [1.7, .5]], -1.15, 1.15, tint(col, 1.02));
  face(near, [[-1, 1.5, 3.49 + LAYER], [1, 1.5, 3.49 + LAYER], [.95, 2.4, 3.34 + LAYER], [-.95, 2.4, 3.34 + LAYER]], GLASS, [0, .2, 1]);
  for (const e of [-1, 1]) {
    sideField(near, e * (1.15 + LAYER), 1.5, 2.75, .8, .8, GLASS);
    near.box(e * .85, .75, 3.5, .34, .18, .08, [.94, .93, .84], { bottom: true });
    near.box(e * 1.3, 1.6, 3.4, .12, .5, .1, DARK, { bottom: true });
    for (const z of [2.6, -1.35, -2.5]) {
      wheel(far, e * .98, z, .48, .3, 8);
      rim(near, e * .98, z, .48, .3, .5, [.7, .71, .7]);
    }
    near.box(e * .95, .78, .7, .3, .5, 1, STEEL, { bottom: true });
  }
  far.box(0, .72, -.8, .9, .24, 5, DARK, { bottom: true });
  for (let i = 0; i + 1 < DRUM.length; i++) {
    const [[r0, z0, y0], [r1, z1, y1]] = [DRUM[i], DRUM[i + 1]];
    far.bar([0, y0, z0], [0, y1, z1], r0, r1, 9, i % 2 ? col : tint(col, .84));
  }
  far.bar([0, 1.68, .75], [0, 1.67, .82], .45, .45, 9, DARK, 1);
  near.bar([0, 2.75, -3.35], [0, 2.77, -3.4], .35, .33, 9, DARK, 1);
  // pillars under the drum, feed hopper and chute at the back
  far.box(0, .9, .95, 1.2, .8, .3, STEEL);
  for (const e of [-1, 1]) near.bar([e * .5, .9, -3], [e * .5, 2.35, -3], .07, .07, 4, STEEL);
  near.bar([0, 3.05, -3.3], [0, 3.45, -3.5], .3, .5, 6, tint(col, .8), 1);
  near.bar([0, 2.1, -3.35], [.35, 1.1, -3.7], .17, .15, 5, STEEL, 2);
  for (const z of [-2.7, -1, .8, 2.6]) h.solid(0, z, 1.05, 2.7);
}

/** Pallets of cement blocks or of pavers, one or two high */
export function blocks(h, { made, high }) {
  const { far, near, seed } = h;
  const paver = made === 'paver';
  const col = paver ? [[.62, .32, .26], [.5, .5, .5], [.68, .6, .42]][seed % 3] : [.62, .62, .6];
  const course = paver ? .16 : .19;
  const n = paver ? 5 : 4;
  deck(h, 0, 0);
  for (let k = 0; k < high; k++) {
    const y = .15 + k * (n * course + .14);
    if (k) near.box(0, y - .1, 0, 1.08, .08, 1.08, [.5, .4, .28], { bottom: true });
    far.box(0, y, 0, 1.02, n * course, 1.02, col, { top: tint(col, 1.12) });
    for (let i = 1; i < n; i++) {
      field(near, 0, y + i * course - .012, .51 + LAYER, 1.02, .025, tint(col, .6));
      for (const e of [-1, 1]) sideField(near, e * (.51 + LAYER), y + i * course - .012, 0, 1.02, .025, tint(col, .6));
    }
    for (const x of [-.17, .17]) field(near, x, y, .51 + LAYER * .9, .022, n * course, tint(col, .66));
  }
  h.solid(0, 0, .55, high * .95);
}

/** Rings of concrete for wells and shafts, piled up in threes and twos */
export function rings(h) {
  const { far, near, seed } = h;
  [[-1, -.4, 3], [.35, -.5, 2], [-.3, .85, 1], [1.2, .7, 2]].forEach(([x, z, n], k) => {
    const col = tint(CONCRETE, .94 + .14 * hash(seed, k, 62));
    const top = n * .6;
    lathe(far, x, 0, z, [[.6, -h.drop], [.6, top], [.49, top], [.49, top - .5], [0, top - .52]], 8, [col, tint(col, 1.1), tint(col, .6), tint(col, .35)]);
    for (let i = 1; i < n; i++) near.bar([x, i * .6 - .02, z], [x, i * .6 + .02, z], .63, .63, 8, tint(col, .6), 2);
    h.solid(x, z, .55, top);
  });
}
