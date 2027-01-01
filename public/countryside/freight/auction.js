// An auction hall: bays that stand open to the yard under a deep canopy, the sorting line, and the goods on pallets. How much there is follows the season of the
// goods, ./calendar.js. ESTIMATED: all sizes, colours of crates and how they are piled.
import { hash, tint } from '../../nature/kit.js';
import { layers } from '../town/goods.js';
import { deck } from '../workshops/stacks.js';
import { CONCRETE, DARK, STEEL, panel } from '../works/parts.js';
import { canopy } from './docks.js';

const GREEN = [.3, .46, .4];
/** The crate or box of each kind of goods and what shows in it */
const GOODS = {
  citrus: { crate: [.88, .7, .18], top: [.92, .52, .1] },
  melon: { crate: [.72, .58, .4], top: [.92, .78, .16] },
  garlic: { crate: [.84, .72, .56], top: [.86, .8, .72] },
  fish: { crate: [.9, .92, .93], top: [.6, .68, .72] },
  mixed: { crate: [.24, .44, .62], top: [.36, .54, .22] },
};
const MIXED = [[.36, .54, .22], [.74, .2, .14], [.86, .5, .16], [.8, .82, .66]]; // greens, apples, carrots, radishes
const topOf = (goods, q) => (goods === 'mixed' ? MIXED[Math.floor(q * MIXED.length)] : GOODS[goods].top);

/** The open bays. By day one looks into a dim hall, during the auction its lamps are lit */
export function* stalls(h, piece) {
  const { far, near, drop } = h;
  const { w, d, n, first, up, open } = piece;
  const wall = -d / 2;
  const tall = up - .5;
  canopy(h, piece, GREEN);
  far.box(0, -drop, 0, w, drop + .04, d, CONCRETE);
  for (let k = 0; k < n; k++) {
    const u = ((k + .5) / n - .5) * w;
    const wide = w / n - .7;
    far.mark(0, open ? .28 : 0);
    panel(far, 0, wall + .06, u, .05, wide, tall, open ? [.44, .42, .36] : [.16, .17, .17]);
    far.mark();
    // the far side of the hall: posts and piles in the dim light
    for (let q = 0; q < 4; q++) panel(near, 0, wall + .1, u + (q / 3 - .5) * (wide - .5), .05, .12 + .5 * hash(h.seed, k * 4 + q, 92), .5 + 1.5 * hash(h.seed, k * 4 + q, 93), tint(open ? [.34, .32, .26] : [.12, .13, .13], .8 + .3 * hash(h.seed, q, 94)));
    panel(near, 0, wall + .14, u, tall - .3, wide, .35, tint(STEEL, .9)); // the shutter, rolled up
    near.box(u, up - .28, .4, 1.3, .1, .14, open ? [1, .97, .88] : STEEL, { bottom: true });
    h.text(String(first + k + 1), u - wide / 2 + .35, d / 2 + .06, .3, up + .01, .26, [.94, .94, .9]);
    yield;
  }
  for (let k = 0; k <= n; k++) {
    const u = (k / n - .5) * (w - .3);
    far.box(u, -drop, d / 2 - .35, .2, drop + up, .2, STEEL);
    near.box(u, .05, d / 2 - .35, .32, .9, .32, [.88, .7, .14]);
    h.block(u, d / 2 - .35, .3, .3, up);
  }
}

/** Rollers in a steel frame, crates on them while there is something to sort, and the bins at the side the sizes fall into */
export function* line({ far, near, drop, seed, block }, { w, goods, full, open }) {
  const { crate } = GOODS[goods];
  far.box(0, .62, -.3, w, .14, .7, [.3, .48, .42], { bottom: true });
  const legs = Math.ceil(w / 2);
  for (let k = 0; k <= legs; k++) for (const z of [-.6, 0]) far.bar([(k / legs - .5) * (w - .2), -drop, z], [(k / legs - .5) * (w - .2), .65, z], .04, .04, 4, STEEL);
  for (let k = 0; k < w * 3; k++) near.bar([-w / 2 + (k + .5) / 3, .78, -.6], [-w / 2 + (k + .5) / 3, .78, 0], .035, .035, 4, tint(STEEL, 1.2));
  yield;
  const n = Math.floor(w / 1.3);
  for (let k = 0; k < n; k++) {
    const u = ((k + .5) / n - .5) * w;
    const q = hash(seed, k, 95);
    far.box(u, .3, .5, 1, .32, .7, tint(STEEL, .9), { bottom: true, top: full && q < full * .33 ? topOf(goods, q) : DARK });
    if (open && full && q < .7) near.box(u, .82, -.3, .5, .28, .36, crate, { bottom: true, top: topOf(goods, q) });
  }
  far.box(-w / 2 + .5, .76, -.3, .8, .9, .8, [.3, .48, .42]); // the machine that weighs
  near.box(-w / 2 + .5, 1.66, -.1, .4, .3, .06, DARK, { bottom: true });
  block(0, 0, w, 1.7, 1);
}

/** Pallets with crates or sacks. In the slack season the crates are empty and piled up */
export function* boxes(h, { w, d, goods, full }) {
  const { far, near, seed } = h;
  const { crate } = GOODS[goods];
  const nu = Math.floor(w / 1.25);
  const nv = Math.floor(d / 1.25);
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const q = hash(seed, i * 4 + j, 96);
      if (q > .4 + full * .2) continue;
      const [x, z] = [((i + .5) / nu - .5) * w, ((j + .5) / nv - .5) * d];
      if (goods === 'garlic' && full) {
        deck(h, x, z);
        layers(h, x, .15, z, 1.05, 1, 'garlic', 3 + Math.floor(q * 5));
        h.solid(x, z, .55, 1.4);
        yield;
        continue;
      }
      const rows = full ? 3 + Math.floor(q * 5) : 6;
      const col = tint(crate, .9 + .2 * q);
      const high = rows * .28;
      deck(h, x, z);
      far.box(x, .15, z, 1.05, high, 1.05, col, { top: full ? topOf(goods, hash(seed, i * 4 + j, 97)) : tint(col, .45) });
      for (let k = 1; k < rows; k++) for (const side of [0, 1]) {
        const y = .13 + k * .28;
        if (side) near.quad([x + .565, y, z + .5], [x + .565, y, z - .5], [x + .565, y + .05, z - .5], [x + .565, y + .05, z + .5], tint(col, .55));
        else near.quad([x - .5, y, z + .565], [x + .5, y, z + .565], [x + .5, y + .05, z + .565], [x - .5, y + .05, z + .565], tint(col, .55));
      }
      h.solid(x, z, .55, .15 + high);
      yield;
    }
  }
}
