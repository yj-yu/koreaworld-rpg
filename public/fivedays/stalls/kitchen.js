// What is eaten hot at the market: rice soup from the cauldron at a table with stools, hotteok and twisted doughnuts from the pan, bean curd and acorn jelly, rice cakes,
// pastes and oil. The steam itself is drawn by steam.js, at the places that steamOf() names.
// ESTIMATED: how a stall is set out.
import { broth } from '../meals.js';
import { offers } from '../shop.js';
import { hash, tint } from '../../nature/kit.js';
import { STEEL, WOOD, counter, gas, pick, tag, varied } from './parts.js';

const TIN = [.74, .75, .77];

/** Where steam rises at a stall, in its own frame: [x, y, z, strength], strength 1 for a cauldron */
const STEAM = { soup: [-.85, 1.05, -.2, 1], sweets: [-.35, .95, .1, .45], tofu: [.7, .95, 0, .5], cakes: [.75, 1.12, 0, .7], popper: [0, .75, .45, .25] };
export const steamOf = kind => STEAM[kind] || null;

export function soup(h, { region, month }) {
  const { far, near, seed, solid } = h;
  const menu = offers({ kind: 'soup', seed }, region, month);
  const first = menu[0];
  // cauldron on its burner, a shelf of bowls behind
  far.bar([-.85, 0, -.2], [-.85, .5, -.2], .32, .36, 8, [.26, .26, .27]);
  far.bar([-.85, .5, -.2], [-.85, .92, -.2], .4, .42, 10, tint(TIN, .8));
  near.bar([-.85, .9, -.2], [-.85, .905, -.2], .38, .38, 10, broth(first.name), 1);
  near.bar([-.62, .95, -.1], [-.3, 1.2, .05], .012, .012, 3, TIN);
  solid(-.85, -.2, .42, 1);
  gas(h, -1.2, -.75);
  const top = counter(h, [.84, .3, .22], { w: 1.5, d: .7, x: .45, z: .25, high: .7 });
  for (let i = 0; i < 3; i++) {
    const x = .05 + i * .42;
    const colour = broth(menu[i].name);
    near.bar([x, top, .3], [x, top + .07, .3], .06, .1, 8, [.92, .91, .87]).bar([x, top + .055, .3], [x, top + .056, .3], .09, .09, 8, colour, 1);
    near.box(x + .14, top, .32, .025, .012, .2, TIN);
    near.bar([x, 0, .95], [x, .42, .95], .13, .13, 7, pick([[.8, .24, .2], [.22, .42, .7]], seed), 1); // stools
    solid(x, .95, .14, .45);
  }
  for (let i = 0; i < 3; i++) near.bar([.2 + i * .34, .5, -.75], [.2 + i * .34, .62 + .1 * hash(seed, i, 64), -.75], .1, .11, 8, [.9, .89, .85], 1); // piles of bowls
  far.box(.55, 0, -.75, 1.2, .5, .4, [.8, .8, .78]);
  tag(h, first.name, .45, top + .4, .56);
}

export function sweets(h, { goods }) {
  const { far, near, seed } = h;
  const top = counter(h, [.9, .74, .24], { high: .76 });
  const GOLD = [.8, .52, .22];
  far.box(-.35, top, .08, 1, .1, .62, [.3, .3, .31], { top: [.4, .36, .3] }); // the hot plate
  for (let i = 0; i < 6; i++) near.bar([-.7 + (i % 3) * .35, top + .1, -.06 + Math.floor(i / 3) * .28], [-.7 + (i % 3) * .35, top + .125, -.06 + Math.floor(i / 3) * .28], .1, .095, 8, varied(GOLD, seed, i, .4), 1);
  const n = goods === 2 ? 12 : 5;
  far.box(.72, top, .1, .8, .05, .6, TIN, { top: GOLD });
  for (let i = 0; i < n; i++) {
    const [x, z] = [.5 + (i % 4) * .15, -.06 + Math.floor(i / 4) * .16];
    if (i % 2) near.bar([x, top + .09, z - .07], [x, top + .09, z + .07], .032, .028, 5, varied(GOLD, seed, i), 2); // twisted ones
    else near.rock(x, top + .06, z, .05, .045, .05, varied(GOLD, seed, i), { seed: seed + i, sides: 6, rows: 1, sunk: 0, rough: .05, smooth: true });
  }
  near.box(1.12, top, -.2, .14, .16, .14, [.93, .93, .9]); // paper cups
  gas(h, -1.15, -.7);
  tag(h, pick(['호떡', '찹쌀도넛', '꽈배기'], seed), .2, top + .36, .5);
}

export function tofu(h, { goods }) {
  const { far, near, seed } = h;
  const top = counter(h, [.92, .92, .9]);
  for (let i = 0; i < 2; i++) {
    const x = -.7 + i * .72;
    const col = i ? [.42, .28, .2] : [.94, .92, .84];
    far.box(x, top, .1, .6, .06, .5, WOOD).box(x, top + .06, .1, .54, goods === 2 ? .1 : .05, .44, col);
    for (let k = 1; k < 4; k++) near.box(x - .27 + k * .135, top + .06, .1, .008, .103, .444, tint(col, .7)); // where it is cut
  }
  near.bar([.75, top, 0], [.75, top + .2, 0], .2, .22, 9, TIN, 1);
  for (let i = 0; i < 6; i++) near.rock(.5 + (i % 3) * .1, top + .03, .36 + Math.floor(i / 3) * .08, .035, .045, .035, [.86, .66, .5], { seed: i, sides: 6, rows: 1, sunk: 0, rough: 0, smooth: true }); // eggs
  tag(h, pick(['손두부', '도토리묵'], seed), -.3, top + .32, .46);
}

const CAKES = [[.93, .91, .86], [.76, .6, .34], [.62, .24, .24], [.42, .54, .34], [.88, .6, .66]];
export function cakes(h, { goods }) {
  const { far, near, seed } = h;
  const top = counter(h, [.86, .5, .56]);
  for (let i = 0; i < 8; i++) {
    if (goods < 2 && hash(seed, i, 65) < .4) continue;
    const [x, z] = [-.98 + (i % 4) * .44, i < 4 ? .3 : -.02];
    const col = CAKES[(seed + i) % CAKES.length];
    near.box(x, top, z, .34, .02, .22, [.94, .94, .94]);
    for (let k = 0; k < 6; k++) near.box(x + (k % 3 - 1) * .1, top + .02, z + (k < 3 ? -.05 : .05), .085, .05, .085, varied(col, seed + i, k), { taper: .92 });
  }
  far.box(-.35, top, .14, 1.7, .06, .54, [.9, .84, .8]);
  // the steamer, boxes of steamed cake one over the other
  for (let i = 0; i < 3; i++) far.box(.78, top + i * .11, .02, .5, .1, .5, tint([.72, .56, .36], .9 + .1 * i));
  tag(h, pick(['인절미', '시루떡', '가래떡'], seed), -.4, top + .34, .48);
}

const JARS = [[.5, .1, .06], [.4, .26, .12], [.72, .5, .16]];
export function sauce(h, { goods }) {
  const { far, near, seed } = h;
  const top = counter(h, [.36, .18, .14]);
  far.box(0, top, .06, 2.2, .16, .5, JARS[0], { top: [.8, .2, .16] });
  for (let i = 0; i < 12; i++) {
    if (goods < 2 && hash(seed, i, 66) < .35) continue;
    const [x, z] = [(i % 6 - 2.5) * .38, i < 6 ? .32 : .02];
    if (i % 3 === 2) near.bar([x, top, z], [x, top + .24, z], .045, .04, 6, [.34, .4, .16]).bar([x, top + .24, z], [x, top + .33, z], .035, .018, 5, [.76, .66, .2], 1);
    else near.bar([x, top, z], [x, top + .19, z], .12, .13, 8, JARS[i % 3]).bar([x, top + .19, z], [x, top + .22, z], .135, .13, 8, [.78, .16, .14], 1);
  }
  tag(h, pick(['고추장', '참기름', '된장'], seed), 0, top + .42, .46);
}
