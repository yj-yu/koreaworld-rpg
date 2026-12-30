// Sorting centre for apples: plastic crates by the hundred on pallets, red with fruit in autumn, empty and piled high in summer.
// ESTIMATED: the crate for 20 kg is 52 by 36 by 32 cm, six to a layer do not fit a pallet of 1.1 m, so five lie on it like bricks; colours; how full the yard is.
import { hash, tint } from '../../nature/kit.js';
import { LAYER, field, sideField } from '../town/forms.js';
import { deck } from './stacks.js';

const CRATES = [[.88, .7, .16], [.2, .42, .66], [.82, .36, .18]];
const APPLES = [[.7, .13, .12], [.76, .2, .14], [.66, .16, .16]];
const TALL = .32;

/** Four pallets with crates, high layers each. full: apples in the top layer show, and red through the slots of the sides */
export function crates(h, { full, high }) {
  const { far, near, seed } = h;
  const col = CRATES[seed % 7 < 4 ? 0 : seed % 7 < 6 ? 1 : 2];
  for (let i = 0; i < 4; i++) {
    const q = k => hash(seed + i, k, 77);
    const x = (i % 2 ? .62 : -.62) + (q(1) - .5) * .05;
    const z = (i < 2 ? -.62 : .62) + (q(2) - .5) * .05;
    const n = high - Math.floor(q(3) * 2);
    const c = tint(col, .92 + .14 * q(4));
    deck(h, x, z, [.2, .36, .56]);
    far.box(x, .15, z, 1.06, n * TALL, 1.06, c, { top: full ? APPLES[i % 3] : tint(c, .5) });
    const y = k => .15 + k * TALL;
    for (let k = 0; k < n; k++) {
      const slot = full ? tint(APPLES[(i + k) % 3], .8) : tint(c, .5);
      field(near, x, y(k) + .1, z + .53 + LAYER, .94, .11, slot);
      for (const e of [-1, 1]) sideField(near, x + e * (.53 + LAYER), y(k) + .1, z, .94, .11, slot);
    }
    for (const u of [-.18, .18]) field(near, x + u, .15, z + .53 + LAYER * 1.7, .04, n * TALL, tint(c, .8));
    if (full) for (let k = 0; k < 6; k++) near.rock(x - .34 + (k % 3) * .34, y(n), z + (k < 3 ? -.25 : .25), .17, .07, .24, APPLES[k % 3], { seed: seed + k, sides: 6, rows: 1, sunk: .45, rough: .2, smooth: true });
    h.solid(x, z, .56, n * TALL);
  }
}
