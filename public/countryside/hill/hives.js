// Hives of the native honey bee (tojongbeol): hollow logs or stacked square boxes, each on a flat stone and under a roof slate, against a rock.
// ESTIMATED: sizes (a log 0.65 to 0.8 m high and 0.36 m thick, four or five boxes of 0.3 m), numbers, distances. Straw hats keep them warm in winter.
import { hash, tint } from '../../nature/kit.js';
import { frame } from './frame.js';
import { strawHats } from './seasons.js';

const LOG = [.45, .35, .25];
const BOX = [.68, .54, .36];
const SLATE = [.38, .39, .4];
const ROCK = [.55, .54, .5];
const STRAW = [.74, .63, .38];
const DARK = [.1, .08, .06];

export function* build(site, env, out) {
  const f = frame(site, env);
  const { far, near } = out;
  const boxes = hash(site.seed, 1) < .45;
  const winter = strawHats(env.day);
  const n = 4 + Math.floor(4 * hash(site.seed, 2));
  if (f.free(.5, -2.6, 1.8)) {
    f.put(far, .5, -2.6).rock(0, -.3, 0, 2.3, 1.25, 1.1, ROCK, { seed: site.seed % 71, sides: 8, rows: 3, sunk: .28, rough: .3, top: tint(ROCK, 1.08) });
    f.solid(out, .5, -2.6, 1.2, 1.2);
  }
  yield;
  for (let k = 0; k < n; k++) {
    const rnd = q => hash(site.seed + k, q, 872);
    // two loose rows along the slope
    const u = (k - (n - 1) / 2) * 1.25 + .4 * (rnd(1) - .5);
    const v = (k % 2 ? 1.5 : -.2) + .5 * rnd(2);
    if (!f.free(u, v, .4)) continue;
    const turn = .5 * (rnd(3) - .5);
    const base = .16;
    let tall;
    f.put(far, u, v, turn).box(0, -.2, 0, .72, .2 + base, .62, tint(ROCK, .85 + .2 * rnd(4)), { taper: .92, yaw: rnd(5) });
    if (boxes) {
      const floors = 3 + Math.floor(3 * rnd(6));
      tall = floors * .15;
      far.box(0, base, 0, .3, tall, .3, tint(BOX, .9 + .2 * rnd(7)));
      f.put(near, u, v, turn);
      for (let q = 1; q < floors; q++) near.box(0, base + q * .15 - .012, 0, .34, .024, .34, tint(BOX, .55), { bottom: true });
    } else {
      tall = .65 + .15 * rnd(6);
      far.bar([0, base, 0], [.03 * (rnd(7) - .5), base + tall, 0], .19, .17, winter ? 5 : 7, tint(LOG, .9 + .25 * rnd(8)), winter ? 0 : 1);
    }
    const front = boxes ? .16 : .185;
    f.put(near, u, v, turn).box(0, base + .01, front, .11, .04, .06, DARK);
    if (winter) {
      // a cape of straw tied under its tip
      const top = base + tall;
      f.put(far, u, v, turn).bar([0, base + tall * .35, 0], [0, top + .1, 0], .34, .2, 6, STRAW).bar([0, top + .1, 0], [0, top + .42, 0], .2, .03, 6, tint(STRAW, .92), 1);
      f.put(near, u, v, turn).bar([0, top + .19, 0], [0, top + .23, 0], .19, .18, 6, tint(STRAW, .6), 2);
    } else {
      f.put(far, u, v, turn).box(0, base + tall, 0, .52, .045, .5, SLATE, { bottom: true, yaw: .3 * rnd(9) });
      near.rock(.04, base + tall + .04, 0, .13, .09, .11, ROCK, { seed: k + 3, sides: 5, rows: 2, sunk: .15 });
    }
    f.solid(out, u, v, .25, .9);
    yield;
  }
}
