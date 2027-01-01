// Shiitake on logs: oak logs lean from both sides against a rail between forked posts, under the trees.
// Source: Korea Forest Service handbook on forest products: logs 10 to 14 cm thick and 1.0 to 1.2 m long, grown in the shade of the forest.
// ESTIMATED: three rows of seven pairs, the rail at 0.8 m, how many mushrooms show.
import { hash, mix, tint } from '../../nature/kit.js';
import { frame } from './frame.js';
import { fruiting } from './seasons.js';

const BARK = [.35, .31, .26];
const CUT = [.66, .54, .38];
const CAP = [.42, .27, .16];
const RAIL = .8;
const PAIRS = 7;
const GAP = .5;

export function* build(site, env, out) {
  const f = frame(site, env);
  const { far, near } = out;
  const season = fruiting(env.day);
  for (const row of [-3, 0, 3]) {
    const half = PAIRS * GAP / 2;
    if (!f.free(0, row, .8) || !f.free(-half, row, .8) || !f.free(half, row, .8)) continue;
    // the rail follows the ground between its posts
    const y0 = f.ground(-half, row) + RAIL;
    const y1 = f.ground(half, row) + RAIL;
    f.zero(far).bar([-half - .15, y0, row], [half + .15, y1, row], .05, .045, 5, tint(BARK, 1.15), 2);
    for (const u of [-half, half]) {
      f.put(near, u, row).bar([-.28, -.1, 0], [.06, RAIL + .12, 0], .04, .035, 4, BARK, 1).bar([.28, -.1, 0], [-.06, RAIL + .12, 0], .04, .035, 4, BARK, 1);
    }
    f.zero(far);
    for (let k = 0; k < PAIRS * 2; k++) {
      const side = k % 2 ? 1 : -1;
      const u = -half + (k + .5) * GAP / 2;
      const rnd = n => hash(site.seed + k, row, n);
      const thick = .05 + .02 * rnd(1);
      const long = 1 + .2 * rnd(2);
      const top = [u, y0 + (y1 - y0) * (u + half) / (2 * half) + .16, row - side * .1];
      const ground = f.ground(u, row + side * .62);
      // the foot stands where a log of this length reaches the ground
      const drop = top[1] - ground;
      const reach = Math.sqrt(Math.max(.05, long * long - drop * drop));
      const foot = [u + .06 * (rnd(3) - .5), ground - .02, top[2] + side * reach];
      const old = rnd(4);
      far.bar(foot, top, thick, thick * .95, 4, mix(BARK, [.4, .42, .33], old * .6));
      f.zero(near).bar(top, top.map((v, e) => v + (v - foot[e]) * .035), thick * 1.04, thick * 1.04, 4, CUT, 1);
      if (season && rnd(5) > .5) {
        // a mushroom out of the upper side of the log
        const t = .25 + .6 * rnd(6);
        const at = [0, 1, 2].map(e => foot[e] + (top[e] - foot[e]) * t);
        const size = .045 + .035 * rnd(7);
        near.bar([at[0], at[1] + thick * .6, at[2] + side * thick * .8], [at[0], at[1] + thick * .6 + .05, at[2] + side * (thick + .05)], size, size * .35, 4, CAP, 1);
      }
      if (k % 6 === 5) yield;
    }
    for (let u = -half + .5; u < half; u += 1) f.solid(out, u, row, .5, 1);
    yield;
  }
}
