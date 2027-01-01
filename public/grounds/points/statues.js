// Figures on a base: a person in a long coat, a head and shoulders. No likeness of anybody: the same plain shapes with another stance and bearing by the place. ESTIMATED
import { hash, tint } from '../../nature/kit.js';
import { blockRect, level } from '../stand.js';
import { lathe } from '../masts/round.js';
import { GRANITE } from '../standing/colours.js';
import { castOf, plinth } from './art.js';

/** Head and neck on a body whose shoulders are at y. s: scale */
function head(S, y, s, colour) {
  S.bar([0, y - .02 * s, 0], [0, y + .1 * s, .01 * s], .06 * s, .055 * s, 6, colour);
  lathe(S, [[0, y + .06 * s], [.075 * s, y + .12 * s], [.095 * s, y + .21 * s], [.075 * s, y + .3 * s], [0, y + .335 * s]], 7, colour, { smooth: true });
}

export function* figure(site, f, out) {
  const { wide, high, look } = site;
  const at = level(f, out, wide / 2);
  const { far, near } = at;
  const base = Math.min(high * .4, 1.4);
  const foot = Math.min(wide, 1.15);
  plinth(at, foot, base, look);
  blockRect(f, out, 0, 0, foot, foot, at.high + high);
  yield;
  const s = (high - base) / 1.75; // of a person 1.75 m tall
  const colour = castOf(look, 1);
  const y = t => base + t * s;
  // coat, belt and shoulders
  lathe(far, [[.25 * s, y(0)], [.23 * s, y(.3)], [.165 * s, y(.92)], [.2 * s, y(1.2)], [.215 * s, y(1.33)], [.1 * s, y(1.44)], [0, y(1.45)]], 8, colour, { smooth: true });
  head(far, y(1.42), s, tint(colour, 1.04));
  yield;
  const stance = Math.floor(hash(look, 61) * 3);
  const arm = (e, elbow, hand) => {
    const S = [e * .21 * s, y(1.33), 0];
    far.bar(S, elbow, .058 * s, .05 * s, 5, colour).bar(elbow, hand, .05 * s, .038 * s, 5, colour, 1);
  };
  const p = (x, t, z) => [x * s, y(t), z * s];
  arm(1, p(.28, 1.07, .02), stance === 0 ? p(.27, .82, .1) : stance === 1 ? p(.42, 1.28, .22) : p(.1, 1, .24));
  arm(-1, p(-.28, 1.07, .02), stance === 2 ? p(-.1, 1, .24) : p(-.27, .82, .1));
  if (stance === 2) far.box(0, y(.96), .25 * s, .24 * s, .16 * s, .04 * s, tint(colour, 1.1), { bottom: true }); // a book
  // folds of the coat
  for (let i = 0; i < 7; i++) {
    const t = (i / 6 - .5) * 2.2;
    const [u, v] = [Math.sin(t), Math.cos(t)];
    near.bar([u * .252 * s, y(.02), v * .252 * s], [u * .17 * s, y(.9), v * .17 * s], .014 * s, .008 * s, 3, tint(colour, .8));
  }
}

export function* bust(site, f, out) {
  const { high, look } = site;
  const at = level(f, out, .4);
  const { far, near } = at;
  const s = 1.15;
  const base = high - .62 * s;
  far.box(0, -at.drop, 0, .7, at.drop + .15, .7, tint(GRANITE, .85));
  far.box(0, .15, 0, .48, base - .15, .44, GRANITE, { taper: .9 });
  blockRect(f, out, 0, 0, .6, .6, at.high + high);
  yield;
  const colour = castOf(look, 1);
  lathe(far, [[.1 * s, base], [.2 * s, base + .12 * s], [.23 * s, base + .22 * s], [.1 * s, base + .3 * s], [0, base + .31 * s]], 8, colour, { smooth: true });
  head(far, base + .28 * s, s, tint(colour, 1.05));
  near.box(0, base * .55, .235, .26, .16, .012, tint(colour, .9), { bottom: true });
}
