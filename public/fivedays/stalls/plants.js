// Seedlings on the ground in black trays, from peppers in April to cabbages in August, and pots of flowers; roots and barks for the kettle.
// ESTIMATED: which trays stand beside each other, what the herb seller has.
import { hash, tint } from '../../nature/kit.js';
import { WOOD, bundle, counter, heap, pick, sack, tag, tuft, varied } from './parts.js';

const TRAY = [.12, .12, .13];
/** leaf, height of the plants, a flower or none */
const YOUNG = {
  pepper: { leaf: [.26, .48, .18], tall: .2 }, tomato: { leaf: [.3, .46, .26], tall: .22 }, lettuce: { leaf: [.52, .66, .3], tall: .09 }, red: { leaf: [.46, .2, .2], tall: .09 },
  cabbage: { leaf: [.44, .6, .34], tall: .1 }, onion: { leaf: [.32, .54, .3], tall: .17 }, pansy: { leaf: [.28, .44, .2], tall: .1, flower: [[.5, .24, .6], [.94, .8, .2], [.9, .9, .88]] },
  mum: { leaf: [.3, .42, .22], tall: .18, flower: [[.94, .76, .2], [.8, .3, .4], [.93, .92, .88]] }, evergreen: { leaf: [.2, .36, .2], tall: .3 },
};
const MONTHS = [
  ['evergreen'], ['evergreen', 'pansy'], ['pansy', 'lettuce', 'red'], ['pepper', 'lettuce', 'pansy', 'tomato'], ['pepper', 'tomato', 'pepper', 'red'], ['tomato', 'lettuce', 'red'],
  ['lettuce', 'red'], ['cabbage', 'lettuce', 'cabbage'], ['cabbage', 'onion', 'mum'], ['mum', 'onion', 'lettuce'], ['mum', 'onion'], ['evergreen'],
];
const NAME = { pepper: '고추 모종', tomato: '토마토 모종', lettuce: '상추 모종', red: '적상추 모종', cabbage: '배추 모종', onion: '양파 모종', pansy: '팬지', mum: '국화', evergreen: '묘목' };

export function seedlings(h, { month, goods }) {
  const { far, near, seed, drop, solid } = h;
  const list = MONTHS[month - 1];
  const n = goods === 2 ? 10 : 6;
  for (let i = 0; i < n; i++) {
    const [x, z] = [(i % 5 - 2) * .56, i < 5 ? .5 : -.1];
    const kind = list[Math.floor(i / 2 + seed) % list.length];
    const { leaf, tall, flower } = YOUNG[kind];
    far.box(x, -drop, z, .52, .07 + drop, .54, TRAY, { top: tint(leaf, .7) });
    near.box(x, .07, z, .46, tall * .45, .48, tint(leaf, .75), { taper: .92 });
    for (let k = 0; k < 9; k++) {
      const [a, b] = [x + (k % 3 - 1) * .16, z + (Math.floor(k / 3) - 1) * .17];
      tuft(near, a, .07 + tall * .35, b, tall * .75, tall * .7, varied(leaf, seed + i, k), seed + k, 2);
      if (flower) near.box(a, .07 + tall * .95, b, .06, .035, .06, flower[(seed + i + k) % 3]);
    }
  }
  tag(h, NAME[list[Math.floor(seed) % list.length]], -.6, .52, .8);
  solid(-.6, .2, .5, .3);
  solid(.6, .2, .5, .3);
}

const DRY = [[.62, .46, .28], [.44, .3, .18], [.72, .6, .38], [.36, .4, .26], [.7, .3, .18]];
export function herbs(h, { goods }) {
  const { far, near, seed } = h;
  const top = counter(h, [.5, .2, .18], { d: .7 });
  for (let i = 0; i < 6; i++) {
    const [x, z] = [(i % 3 - 1) * .78, i < 3 ? .3 : -.02];
    const col = DRY[(seed + i) % DRY.length];
    far.box(x, top, z, .7, .06, .28, WOOD, { top: col });
    if (goods < 2 && hash(seed, i, 55) < .4) continue;
    if (i % 2) heap(near, x, top + .06, z, .2, .12, col, seed + i);
    else for (let k = 0; k < 4; k++) bundle(near, x + (k - 1.5) * .15, top + .06, z, .3, .035, col, tint(col, 1.2), seed + k);
  }
  for (const [i, x] of [-1, -.5, .5, 1].entries()) sack({ ...h, seed: seed + i }, x, .85, DRY[(seed + i) % DRY.length], { r: .19, high: .34 });
  tag(h, pick(['황기', '도라지', '칡즙', '오가피'], seed), 0, top + .36, .42);
}
