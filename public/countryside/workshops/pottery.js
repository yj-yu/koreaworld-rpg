// Pottery yard: fired jars in close rows, small ones on boards, and pots that dry before they go into the kiln.
// Source: Oegosan in Onyang-eup, Ulju, is the largest potters' village of the country, begun in 1957; it made half of the large jars (kukinews.com kuk200902010031).
// The outlines of the jars by region are those of public/countryside/yard/regions.js. ESTIMATED: numbers and the way they stand.
import { hash, tint } from '../../nature/kit.js';
import { jar } from '../yard/jars.js';
import { lathe } from '../yard/parts.js';
import { JARS } from '../yard/regions.js';

const BOARD = [.6, .49, .34];
const CLAY = [.62, .5, .42];

/** What is seen of a jar from afar: foot, belly and mouth, inside the outline of the near one */
function plain(S, x, z, tall, style) {
  const { line, glaze } = JARS[style];
  const belly = Math.max(...line.map(p => p[0]));
  const mouth = line[line.length - 1][0];
  lathe(S, x, .02, z, [[line[0][0] * tall * .84, 0], [belly * tall * .86, tall * .55], [mouth * tall * .9, tall * .95], [0, tall * .99]], 5, [tint(glaze, .9), tint(glaze, 1.1), tint(glaze, 1.25)]);
}

/** Large jars, three rows of three or four, as wide as their region makes them */
export function potrows(h, { style }) {
  const { far, near, seed } = h;
  const { line, tall } = JARS[style];
  const wide = Math.max(...line.map(p => p[0])) * 2 * tall;
  const step = wide + .07;
  const n = Math.min(4, Math.floor(2.9 / step));
  for (let i = 0; i < n * 3; i++) {
    const q = k => hash(seed + i, k, 68);
    const x = (i % n - (n - 1) / 2) * step;
    const z = (Math.floor(i / n) - 1) * step;
    const height = tall * (.88 + .12 * q(1));
    plain(far, x, z, height, style);
    jar(near, x, -h.drop * .5, z, height, style, { sides: 6, shade: .85 + .35 * q(2) });
    h.solid(x, z, wide * .42, height);
  }
}

/** Small jars and bowls on two boards on blocks */
export function smallpots(h, { style }) {
  const { far, near, seed } = h;
  for (const [z, y] of [[-.4, .55], [.3, .2]]) {
    far.box(0, y, z, 2.8, .05, .5, BOARD, { bottom: true });
    for (const x of [-1.1, 0, 1.1]) near.box(x, -h.drop, z, .2, y + h.drop, .3, [.6, .6, .58]);
    for (let i = 0; i < 6; i++) {
      const tall = .26 + .12 * hash(seed + i, z > 0 ? 1 : 2, 69);
      const x = -1.15 + i * .46;
      if (i % 3 === 2) lathe(near, x, y + .05, z, [[.09, 0], [.19, .15], [.16, .15], [0, .05]], 7, tint(JARS[style].glaze, 1.2));
      else jar(near, x, y + .05, z, tall, style, { sides: 6, shade: 1.1 });
    }
  }
  for (const x of [-1, 0, 1]) h.solid(x, -.1, .5, .8);
}

/** Pots of raw clay on low boards, grey where they are still wet */
export function greenware(h, { style }) {
  const { far, near, seed } = h;
  const { line } = JARS[style];
  for (const z of [-.75, .35]) {
    far.box(0, .08, z, 3.1, .05, .9, BOARD, { bottom: true });
    for (const x of [-1.2, 1.2]) near.box(x, -h.drop, z, .14, .08 + h.drop, .9, tint(BOARD, .7));
    for (let i = 0; i < 4; i++) {
      const tall = .62 + .12 * hash(seed + i, z > 0 ? 3 : 4, 70);
      const c = tint(CLAY, .72 + .4 * hash(seed + i, z > 0 ? 5 : 6, 70));
      const top = line[line.length - 1];
      // open at the top: the dark inside goes down again
      lathe(far, -1.15 + i * .77, .13, z, [...line.map(([r, up]) => [r * tall, up * tall]), [0, tall * .6]], 6,
        [c, c, tint(c, 1.06), tint(c, .5)]);
      h.solid(-1.15 + i * .77, z, .28, tall);
    }
  }
}
