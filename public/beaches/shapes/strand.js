// Between the water and the dry sand: the line of weed and shells that the last high water left, and the ripples of the foreshore.
// ESTIMATED: how much weed lies there (most after winter storms and in early summer), size of the shells, ripples 2.5 cm high and 14 cm apart.
import { hash, tint } from '../../nature/kit.js';
import { oneOf } from './colours.js';

const { sin } = Math;
const WEED = [[.16, .17, .07], [.24, .19, .08], [.2, .26, .1], [.3, .17, .12]];
const SHELL = [[.9, .87, .8], [.82, .72, .6], [.7, .58, .5], [.93, .9, .88], [.45, .42, .42]];

/** Weed in a wandering line, long metres wide. much: 0 to 1 */
export function wrack(h, { seed, much, long = 36 }) {
  const { far, near } = h;
  const n = Math.round(8 + 16 * much);
  for (let i = 0; i < n; i++) {
    const x = (i + hash(seed, i, 1)) / n * long - long / 2;
    const z = .8 * sin(x * .23 + seed) + .4 * sin(x * .71) + (hash(seed, i, 2) - .5) * .5;
    const y = h.ground(x, z);
    const r = .16 + .3 * hash(seed, i, 3);
    (i % 2 ? near : far).rock(x, y + .005, z, r, .035, r * .45, oneOf(WEED, seed, i), { seed: seed + i, sides: 6, rows: 1, rough: .5, sunk: .3 });
    for (let k = 0; k < 2; k++) {
      const a = hash(seed, i, 4 + k) * 6.28;
      near.blade(x + .1 * k, y + .015, z, .012, .06, a, .35 + .3 * hash(seed, i, 6 + k), tint(oneOf(WEED, seed, i + 40), 1.2));
    }
  }
}

/** Clam shells, some with their inside up, a whelk or two */
export function shells(h, { seed, n = 14 }) {
  for (let i = 0; i < n; i++) {
    const [x, z] = [(hash(seed, i, 1) - .5) * 34, (hash(seed, i, 2) - .5) * 2.4];
    const y = h.ground(x, z);
    const r = .022 + .03 * hash(seed, i, 3);
    const col = oneOf(SHELL, seed, i);
    if (hash(seed, i, 4) < .85) h.near.rock(x, y + .002, z, r, r * .45, r * .8, col, { sides: 6, rows: 1, rough: .12, sunk: .1, smooth: true, top: tint(col, 1.12) });
    else h.near.bar([x, y + .02, z], [x + r * 2.6, y + .03, z + r], r * .8, .004, 5, tint(col, .85), 2);
  }
}

/** Low ridges along the shore where the water has just left. rows: ridges */
export function ripples(h, { seed, rows = 13, long = 7 }) {
  const S = h.near;
  const cols = 5;
  const wet = [.52, .45, .34];
  for (let j = 0; j < rows; j++) {
    const at = (i, e) => {
      const x = (i / cols - .5) * long;
      const edge = Math.min(1, 1.2 - Math.abs(i / cols - .5) * 2, (j + .5) / 3, (rows - j - .5) / 3);
      const z = (j - rows / 2) * .14 + .06 * sin(x * 1.7 + j * .9 + seed) + .03 * sin(x * 4.1 + j) + e * .055;
      return [x, h.ground(x, z) + .004 + (e ? 0 : .025 * edge), z];
    };
    for (let i = 0; i < cols; i++) {
      S.quad(at(i, 1), at(i + 1, 1), at(i + 1, 0), at(i, 0), tint(wet, .92));
      S.quad(at(i, 0), at(i + 1, 0), at(i + 1, -1), at(i, -1), tint(wet, 1.12));
    }
  }
}
