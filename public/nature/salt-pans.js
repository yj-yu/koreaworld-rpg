// Salt pans of the south west coast (Jeungdo, Sinuido, Dochodo, Bigeumdo, Yeomsan): the layout of a block and the salt year, no three.js. farmland.js draws them among
// its other farms, so they cost no draw of their own.
//   Which blocks: public/data/nature/salt-pans.json (scripts/bake-salt-pans.mjs), as many hectares as each township has. Every pan and store is ESTIMATED.
//   A strip of pans runs from the wide evaporation pans down to the dark tiled ones where the salt falls out, a wooden store beside them.
import { hash } from './kit.js';

export const PAN = 9;
export const STORE = 10;
export const STRIP = 27; // metres from strip to strip
export const WIDTH = 23.4;

/** Salt is made from April to October. In winter the pans lie under a little water. Day of the year, 0 to 365 */
export const making = day => day > 88 && day < 303;

/** Blocks of the baked list as a set of "i,j" */
export const saltBlocks = data => {
  const out = new Set();
  for (let k = 0; k < data.at.length; k += 2) out.add(data.at[k] + ',' + data.at[k + 1]);
  return out;
};

/** Pieces of a block. reach(v): stretch of the line v inside the block, add(kind, u, v, l, w, h, show): the helpers of layBlock() */
export function layPans(i, j, reach, add) {
  const half = Math.floor(170 / STRIP);
  for (let k = -half; k <= half; k++) {
    const v = k * STRIP;
    const a = reach(v - WIDTH / 2);
    const b = reach(v + WIDTH / 2);
    if (!a || !b) continue;
    const from = Math.max(a[0], b[0]);
    const to = Math.min(a[1], b[1]);
    if (to - from < 70) continue;
    // every third strip gives up its last metres to the store of the three
    const store = k % 3 === 0;
    const end = to - (store ? 26 : 0);
    add(PAN, (from + end) / 2, v, end - from, WIDTH, .3, { far: 1300, salt: true });
    if (store) add(STORE, to - 12, v, 19 + 3 * hash(i, j, 72), 7.4, 4.9, { far: 1300, salt: true });
  }
}
