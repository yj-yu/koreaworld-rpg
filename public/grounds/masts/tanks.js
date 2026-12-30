// Storage tanks that the game does not draw as buildings already (public/props/tanks.js draws those of its tiles): small upright ones with a
// cone roof, those of bolted panels, and lying ones on saddles. The large ones are all buildings of the game. half: radius. MEASURED: the outline of most. ESTIMATED: heights, roofs, stairs, colours.
import { tint } from '../../nature/kit.js';
import { strip } from '../barriers/lay.js';
import { blockRect, blockRound, level } from '../stand.js';
import { CONCRETE, DARK, PANEL, RAIL, TANKS, WATER, WHITE, ZINC, pick } from './colours.js';
import { handrail, ladder, lathe, ring, sidesOf } from './round.js';

const UP = [0, 1, 0];

export function* cone({ mast }, f, out) {
  const { half: r, high, look } = mast;
  const { far, near, high: ground, drop } = level(f, out, r * .8);
  const colour = pick([...TANKS, ...WATER], look);
  const n = sidesOf(r);
  lathe(far, [[r + .25, -drop], [r + .25, .12], [r - .05, .12]], n, pick(CONCRETE, look));
  blockRound(f, out, 0, 0, r + .1, ground + high);
  // sheets of about 2.4 m: a slightly other tone each
  lathe(far, [[r, .1], [r, high * .5], [r, high]], n, i => tint(colour, i ? 1 : .96));
  lathe(far, [[r + .06, high], [r * .5, high + r * .09], [0, high + r * .17]], n, tint(colour, 1.06));
  yield;
  ladder(near, r + .08, .2, high, DARK);
  yield;
  for (let y = 2.4; y < high && y < 12; y += 2.4) lathe(near, [[r + .015, y], [r + .015, y + .06]], n, tint(colour, .8));
  if (r > 2) handrail(near, ring(r - .1, high, n), RAIL, { closed: true });
  near.bar([0, high + r * .15, 0], [0, high + r * .17 + .5, 0], .1, .1, 6, ZINC, 1); // vent
  near.bar([r + .35, .5, r * .3], [r - .3, .5, r * .3], .09, .09, 6, DARK, 1);
}

/** half, deep: half the long and the short side. Panels of 1 m, as those of glass fibre for drinking water */
export function* panel({ mast }, f, out) {
  const { half: a, deep: b, high, look } = mast;
  const { far, near, high: ground, drop } = level(f, out, a, b);
  const colour = tint(PANEL, .94 + .02 * (look % 5));
  far.box(0, -drop, 0, 2 * a + .3, drop + .3, 2 * b + .3, pick(CONCRETE, look));
  far.box(0, .3, 0, 2 * a, high - .3, 2 * b, colour, { top: tint(colour, 1.05) });
  blockRect(f, out, 0, 0, 2 * a + .2, 2 * b + .2, ground + high);
  yield;
  const line = (p, q, across) => strip(near, p, q, .018, across, tint(colour, .78));
  const step = Math.max(1, (a + b) / 8);
  for (const e of [-1, 1]) {
    for (let y = 1.3; y < high - .2; y++) {
      line([-a, y, e * (b + .03)], [a, y, e * (b + .03)], UP);
      line([e * (a + .03), y, -b], [e * (a + .03), y, b], UP);
    }
    for (let u = -a + step; u < a - .2; u += step) line([u, .3, e * (b + .03)], [u, high, e * (b + .03)], [1, 0, 0]);
    for (let v = -b + step; v < b - .2; v += step) line([e * (a + .03), .3, v], [e * (a + .03), high, v], [0, 0, 1]);
    yield;
  }
  ladder(near, b + .1, .1, high, ZINC, a * .5);
  near.box(a * .5, high, b * .4, .6, .15, .6, WHITE);
}

/** A lying tank on two saddles. half: half its length, deep: its radius */
export function* drum({ mast }, f, out) {
  const { half: a, deep: r, look } = mast;
  const { far, near, high: ground, drop } = level(f, out, a, r);
  const colour = pick(TANKS, look);
  const y = r + .5;
  for (const e of [-1, 1]) far.box(e * a * .6, -drop, 0, .35, drop + .5 + r * .3, r * 1.5, pick(CONCRETE, look));
  far.bar([-a + r * .3, y, 0], [a - r * .3, y, 0], r, r, 14, colour);
  for (const e of [-1, 1]) {
    far.bar([e * (a - r * .3), y, 0], [e * (a - r * .08), y, 0], r, r * .75, 14, tint(colour, .95));
    far.bar([e * (a - r * .08), y, 0], [e * a, y, 0], r * .75, r * .3, 14, tint(colour, .92), 1);
    yield;
  }
  blockRect(f, out, 0, 0, 2 * a, 2 * r, ground + y + r);
  near.bar([0, y + r - .05, 0], [0, y + r + .25, 0], .28, .28, 8, DARK, 1); // manhole
  ladder(near, r + .15, .1, y + r * .7, ZINC, a * .35);
}
