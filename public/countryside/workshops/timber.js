// Saw mill: piles of logs, sawn boards laid up to dry, the band saw under its roof and the heap of sawdust.
// ESTIMATED: sizes. Domestic logs, larch and pine, are cut to 3.6 m; boards dry with laths between the layers.
import { hash, tint } from '../../nature/kit.js';
import { DARK, STEEL, prism } from '../town/forms.js';
import { cone, cutEnd } from './round.js';

const BARK = [[.42, .31, .24], [.5, .34, .24], [.36, .29, .24]];
const CUT = [.84, .7, .48];
const BOARD = [.8, .66, .45];
const LATH = [.45, .36, .25];

/** Logs along z, layers of them between two stakes at each side */
export function logs(h, { layers }) {
  const { far, near, seed } = h;
  const r = .21;
  const base = 6;
  for (const z of [-1.2, 1.2]) near.box(0, -h.drop, z, 2.7, .08 + h.drop, .14, LATH);
  for (let row = 0, k = 0; row < layers; row++) {
    for (let i = 0; i < base - row; i++, k++) {
      const q = j => hash(seed + k, j, 63);
      const x = (i - (base - 1 - row) / 2) * r * 2.02;
      const y = .08 + r + row * r * 1.75;
      const l = 1.75 + q(1) * .12;
      const thick = r * (.9 + .1 * q(2));
      const c = tint(BARK[Math.floor(q(3) * 3)], .85 + .3 * q(4));
      far.bar([x, y, -l], [x, y, l], thick, thick * .94, 5, c);
      cutEnd(far, x, y, l, 'z', 1, thick * .94, 5, CUT);
      cutEnd(near, x, y, -l, 'z', -1, thick, 5, CUT);
    }
  }
  for (const e of [-1, 1]) for (const z of [-1.1, 1.1]) near.bar([e * 1.38, -h.drop - .2, z], [e * 1.42, 1.25, z], .05, .05, 4, LATH, 1);
  for (const z of [-1.2, 0, 1.2]) h.solid(0, z, 1.1, 1.2);
}

/** Boards with laths between the layers and a sheet of iron on top */
export function planks(h, { n }) {
  const { far, near, seed } = h;
  for (const z of [-1.1, 0, 1.1]) far.box(0, -h.drop, z, 1.2, .16 + h.drop, .14, tint(LATH, .8));
  for (let i = 0; i < n; i++) {
    const c = tint(BOARD, .88 + .24 * hash(seed, i, 64));
    const y = .16 + i * .17;
    far.box(0, y, 0, 1.16, .11, 2.8 + .1 * hash(seed, i, 65), c, { bottom: true });
    for (const z of [-1.1, 0, 1.1]) near.box(0, y + .11, z, 1.18, .06, .07, LATH);
    for (const e of [-1, 1]) near.box(-.2 * (i % 2) * e, y + .005, e * 1.425, .02, .1, .02, DARK);
  }
  near.box(0, .18 + n * .17, 0, 1.4, .04, 3, [.5, .53, .54], { bottom: true });
  for (const z of [-.9, 0, .9]) h.solid(0, z, .62, n * .17 + .2);
}

/** Band saw with the carriage on rails, under a roof on six posts */
export function bandsaw(h) {
  const { far, near, seed } = h;
  const y = -h.drop - .1;
  for (const x of [-2.5, 0, 2.5]) for (const z of [-1.5, 1.4]) far.bar([x, y, z], [x, z > 0 ? 3.1 : 2.6, z], .07, .07, 4, STEEL);
  prism(far, [[-1.9, 2.55], [1.8, 3.12], [1.8, 3.2], [-1.9, 2.63]], -2.8, 2.8, [.36, .46, .52]);
  // machine: two wheels in a housing, one over the other
  far.box(.3, y, -.75, .95, .85 - y, .6, [.24, .42, .36]);
  far.box(.3, .8, -.95, .9, 1.5, .22, [.26, .46, .4], { bottom: true });
  for (const up of [.98, 1.78]) near.bar([.3, up, -.86], [.3, up, -.72], .36, .36, 10, [.56, .58, .58], 1);
  // carriage with a log on it
  for (const z of [.05, .65]) near.box(0, y, z, 5, .16 - y, .08, STEEL);
  far.box(-.5, .2, .35, 2.4, .26, .8, [.4, .42, .42], { bottom: true });
  far.bar([-1.7, .68, .35], [.75, .68, .35], .23, .22, 6, BARK[seed % 3]);
  cutEnd(far, .75, .68, .35, 'x', 1, .22, 6, CUT);
  cutEnd(far, -1.7, .68, .35, 'x', -1, .23, 6, CUT);
  h.solid(.3, -.8, .5, 2.3);
  for (const x of [-1.3, -.2]) h.solid(x, .35, .5, .9);
  for (const x of [-2.5, 0, 2.5]) for (const z of [-1.5, 1.4]) h.solid(x, z, .1, 2.7);
}

/** Sawdust under the mouth of the blower's pipe */
export function sawdust(h) {
  const { far, near, seed } = h;
  cone(far, 0, -h.drop, 0, 1.15, .95 + h.drop, [.86, .73, .49], { seed });
  near.bar([0, 1.75, 0], [0, 2.3, 0], .16, .16, 6, STEEL, 2);
  near.bar([0, 2.25, .05], [0, 2.25, -1.25], .16, .16, 6, STEEL, 2);
  for (const e of [-1, 1]) near.bar([e * .5, -h.drop - .1, -1.15], [0, 2.2, -1.1], .04, .04, 3, STEEL);
  h.solid(0, 0, .8, .7);
}
