// Freight containers (ISO 668, sizes in format.js), one or in stacks. No lettering, no owner. ESTIMATED: colours, how they are stacked.
import { hash, tint } from '../../nature/kit.js';
import { DARK, pick } from './colours.js';
import { ISO } from './format.js';

const PAINT = [[.46, .2, .16], [.22, .33, .47], [.27, .42, .33], [.55, .35, .18], [.5, .51, .5], [.68, .68, .65], [.2, .4, .42], [.36, .23, .2]];

/** One container, its length along x, or along z if turned. Its doors look along +x, or to -z where it is turned: the rear of the lorry. show: which long sides are seen near by */
export function container({ far, near, seed }, x, y, z, feet, n, { turned = false, show = [-1, 1], doors = true } = {}) {
  const [long, wide, high] = [ISO[feet], ISO.wide, ISO.high];
  const colour = pick(PAINT, seed, 20 + n);
  const box = (S, u, up, v, w, h, d, col) => (turned ? S.box(x + v, y + up, z + u, d, h, w, col, { bottom: true }) : S.box(x + u, y + up, z + v, w, h, d, col, { bottom: true }));
  if (turned) far.box(x, y, z, wide, high, long, colour, { top: tint(colour, 1.08) });
  else far.box(x, y, z, long, high, wide, colour, { top: tint(colour, 1.08) });
  // folds of the long sides, seen as darker stripes
  const folds = feet === 40 ? 9 : 5;
  for (const e of show) {
    for (let k = 0; k < folds; k++) {
      const u = ((k + .5) / folds - .5) * (long - .4);
      const [a, b, o, lo, hi] = [u - .16, u + .16, e * (wide / 2 + .03), .16, high - .14];
      const at = (p, q) => (turned ? [x + o, y + q, z + p] : [x + p, y + q, z + o]);
      const flip = turned ? e < 0 : e > 0;
      near.quad(...(flip ? [at(a, lo), at(b, lo), at(b, hi), at(a, hi)] : [at(b, lo), at(a, lo), at(a, hi), at(b, hi)]), tint(colour, .82));
    }
  }
  if (!doors) return;
  const end = (turned ? -1 : 1) * long / 2;
  for (const v of [-.75, -.3, .3, .75]) box(near, end + Math.sign(end) * .02, .12, v, .05, high - .24, .04, tint(DARK, 2.2));
  box(near, end + Math.sign(end) * .01, .1, 0, .04, high - .2, .03, DARK);
}

/** Rows side by side, up to `tiers` high, the front ones lower where it falls so */
export function* boxes(h, { feet, rows, tiers }) {
  const pitch = ISO.wide + .16;
  let n = 0;
  for (let i = 0; i < rows; i++) {
    const z = (i - (rows - 1) / 2) * pitch;
    const high = Math.max(1, tiers - (hash(h.seed, i, 76) < .35 ? 1 : 0));
    for (let j = 0; j < high; j++) {
      container(h, (hash(h.seed, n, 77) - .5) * .12, j * ISO.high, z, feet, n++, { show: i === 0 && rows > 1 ? [-1] : i === rows - 1 ? (rows > 1 ? [1] : [-1, 1]) : [], doors: rows * tiers < 13 });
    }
    if (h.drop > .25) for (const e of [-1, 1]) h.near.box(e * (ISO[feet] / 2 - .3), -h.drop, z, .5, h.drop, 2.2, tint(DARK, 2));
    h.block(0, z, ISO[feet], ISO.wide, high * ISO.high);
    yield;
  }
}
