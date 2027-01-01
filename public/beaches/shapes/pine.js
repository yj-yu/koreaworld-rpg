// The windbreak behind the sand: black pines that lean inland, a deck between them with a bench.
// Sources of the woods: data/beaches/README.md (`pine`).
// ESTIMATED: number and height of the trees (7 to 12 m), their lean, decks of 3.6 by 2.4 m, one every 80 m.
import { hash, tint } from '../../nature/kit.js';
import { deck } from '../../countryside/stream/parts.js';
import { DARK, WOOD } from './colours.js';

/** Trees of the streamer's own pool round the place: free(dx, dz) says where one may stand. Their crowns lean away from the sea wind */
export function grove(h, { seed, n = 5, free }) {
  for (let i = 0; i < n; i++) {
    const [x, z] = [(i + .2 + .6 * hash(seed, i, 1)) * 38 / n - 19, -hash(seed, i, 2) * 13];
    if (!free(x, z)) continue;
    const high = 7 + 5 * hash(seed, i, 3);
    h.crown('pine', x, z, high, high * (.42 + .16 * hash(seed, i, 4)), hash(seed, i, 5) * 6.28, 0, 0);
  }
}

export function bench(h, x = 0, y = 0, z = 0) {
  const { far, near } = h;
  far.box(x, y + .4, z, 1.7, .05, .42, WOOD, { bottom: true });
  far.quad([x - .85, y + .55, z - .22], [x + .85, y + .55, z - .22], [x + .85, y + .85, z - .3], [x - .85, y + .85, z - .3], WOOD);
  far.quad([x + .85, y + .55, z - .23], [x - .85, y + .55, z - .23], [x - .85, y + .85, z - .31], [x + .85, y + .85, z - .31], tint(WOOD, .75));
  for (const e of [-.65, .65]) near.box(x + e, y, z - .05, .06, .42, .4, DARK).bar([x + e, y + .4, z - .2], [x + e, y + .85, z - .29], .02, .02, 3, DARK);
}

export function resting(h) {
  deck(h.far, h.near, 3.6, 2.4, .42, WOOD, h.ground);
  bench(h, 0, .42, -.5);
  h.path(0, 0, .42, [[-1.8, 0], [1.8, 0]], 1.2, 0);
}
