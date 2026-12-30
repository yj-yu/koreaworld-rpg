// Fruit, garlic and onions, red peppers, grain. The fruit is laid out as at the stands by the road (public/countryside/roadside/goods.js), in the order of the seasons.
// ESTIMATED: what is under which awning, all numbers.
import { hash } from '../../nature/kit.js';
import { CROPS, onSale } from '../../countryside/roadside/crops.js';
import { braids, lay, onGround } from '../../countryside/roadside/goods.js';
import { CARD, WOOD, counter, pick, sack, sheet, tag, varied, heap } from './parts.js';

const EVERYWHERE = [
  ['apple', 'tangerine', 'strawberry'], ['apple', 'tangerine', 'strawberry'], ['apple', 'strawberry', 'tangerine'], ['strawberry', 'chamoe', 'apple'], ['chamoe', 'strawberry', 'chamoe'],
  ['chamoe', 'watermelon', 'plum'], ['peach', 'watermelon', 'corn'], ['grape', 'peach', 'watermelon'], ['apple', 'grape', 'pear'], ['apple', 'persimmon', 'pear'],
  ['persimmon', 'apple', 'tangerine'], ['tangerine', 'apple', 'pear'],
];
const FRUIT = new Set(['chamoe', 'watermelon', 'melon', 'corn', 'strawberry', 'grape', 'peach', 'plum', 'pear', 'apple', 'persimmon', 'jujube', 'tangerine', 'yuja']);

export function fruit(h, { month, day, region, goods }) {
  const { far, near, seed } = h;
  const own = onSale(region, day, hash(seed, 1, 51));
  const list = [...EVERYWHERE[month - 1]];
  if (own && FRUIT.has(own)) list[0] = own; // the county's own first
  const top = counter(h, [.24, .5, .34]);
  const spots = [[-.82, .12], [0, .12], [.82, .12]];
  spots.forEach(([x, z], i) => {
    const crop = list[(i + (i ? seed : 0)) % list.length];
    lay(far, near, CROPS[crop].form === 'floor' ? 'chamoe' : crop, [[x, top, z]], seed + i);
    if (goods === 2 && x) near.box(x, 0, -.75, .6, .3, .4, varied(CARD, seed, i), { yaw: (hash(seed, i, 52) - .5) * .2 });
  });
  if (list.some(c => CROPS[c].form === 'floor')) onGround(near, near, 'watermelon', 0, 0, .95, seed);
  tag(h, CROPS[list[0]].name, 0, top + .34, .5);
}

export function garlic(h, { goods }) {
  const { far, near, seed, solid } = h;
  sheet(h, [.24, .42, .62], 2.4, 1.3, .2);
  const n = goods === 2 ? 4 : 2;
  for (let i = 0; i < n; i++) lay(far, near, i % 2 ? 'onion' : 'garlic', [[(i - (n - 1) / 2) * .62, .02, .1]], seed + i);
  for (const x of [-1.15, 1.15]) near.bar([x, 0, -.35], [x, 1.62, -.35], .03, .03, 4, WOOD);
  near.bar([-1.2, 1.6, -.35], [1.2, 1.6, -.35], .025, .025, 4, WOOD);
  braids(near, 'garlic', -1.05, 1.05, 1.58, -.33, seed);
  far.box(0, .95, -.36, 2, .5, .08, [.78, .74, .64], { bottom: true });
  tag(h, '햇마늘', 0, .72, .62);
  solid(0, .1, .5, .7);
}

export function pepper(h, { goods }) {
  const { far, near, seed, solid } = h;
  sheet(h, [.86, .85, .78], 2.4, 1.2, .2);
  const RED = [.68, .08, .05];
  const n = goods === 2 ? 4 : 2;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * .58;
    far.box(x, 0, .1, .46, .72, .4, [.88, .86, .8], { taper: .94, top: RED });
    heap(near, x, .72, .1, .23, .12, RED, seed + i);
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + i;
      near.bar([x + Math.cos(a) * .06, .8, .1 + Math.sin(a) * .06], [x + Math.cos(a) * .19, .76, .1 + Math.sin(a) * .17], .018, .006, 4, varied(RED, seed + i, k));
    }
  }
  near.box(1, 0, .55, .4, .1, .3, [.8, .8, .76], { top: [.72, .16, .08] }); // powder in a tray
  tag(h, '태양초', -.9, .66, .62);
  solid(0, .1, .7, .8);
}

const GRAINS = [[.93, .9, .8], [.16, .14, .16], [.78, .62, .36], [.7, .2, .16], [.88, .8, .56], [.44, .5, .3]];
export function grain(h, { goods }) {
  const { near, far, seed, solid } = h;
  for (let i = 0; i < 8; i++) {
    if (goods < 2 && i > 5) continue;
    const [x, z] = [(i % 4 - 1.5) * .55, i < 4 ? .45 : -.05];
    sack({ ...h, seed: seed + i }, x, z, GRAINS[(seed + i) % GRAINS.length]);
    near.box(x + .06, .44, z + .02, .13, .07, .13, pick([WOOD, [.8, .3, .24]], i)); // the measure
  }
  far.box(-.9, 0, -.7, .4, .3, .3, [.3, .44, .6]); // scales
  tag(h, '햇곡식', .3, .78, .7);
  solid(-.5, .2, .55, .5);
  solid(.5, .2, .55, .5);
}
