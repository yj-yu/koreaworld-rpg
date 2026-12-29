// What serves the halls: transformer behind its fence, cooling towers, dust filters, a small flue, lamps, hose box.
//   Rules: a fence round outdoor switchgear of up to 35 kV is 2 m high at least, and its height and the distance to live parts make 5 m together (Korea
//     Electro-technical Code KEC 351.1). An outdoor hydrant has its hose box within 5 m (NFTC 109).
// ESTIMATED: all sizes and colours.
import { tint } from '../../nature/kit.js';
import { panel } from '../../countryside/field/parts.js';
import { transformer } from '../../countryside/substation/transformer.js';
import { ladder, rail } from '../../countryside/works/parts.js';
import { CONCRETE, DARK, LAMP, PANELS, RED, STEEL, WHITE, YELLOW, ZINC, pick } from './colours.js';
import { BAG, CELL } from './format.js';

/** Transformer and its switch cabinet on a slab, behind a fence with a warning on it */
export function* pen(h) {
  const { far, near, drop } = h;
  const [w, d] = [6, 4.6];
  far.box(0, -drop, 0, w, drop + .1, d, CONCRETE);
  transformer({ box: (x, y, z, ...a) => far.box(x - .8, y, z - .2, ...a) }, .36, 0, 0);
  far.box(1.8, .1, -.4, 1.2, 1.9, 1, [.55, .58, .54]);
  yield;
  const posts = [];
  for (let k = 0; k <= 3; k++) for (const e of [-1, 1]) posts.push([(k / 3 - .5) * w, e * d / 2]);
  for (const e of [-1, 1]) posts.push([e * w / 2, 0]);
  for (const [x, z] of posts) far.box(x, -drop, z, .06, drop + 2, .06, ZINC);
  for (const y of [.15, 1.95]) {
    for (const e of [-1, 1]) far.box(0, y, e * d / 2, w, .05, .04, ZINC, { bottom: true }).box(e * w / 2, y, 0, .04, .05, d, ZINC, { bottom: true });
  }
  yield;
  for (const side of [0, 2]) for (let k = 0; k < 20; k++) for (const o of [0, 1]) panel(near, (side + 2 * o) % 4, (o ? -1 : 1) * (d / 2), (o ? -1 : 1) * ((k + .5) / 20 - .5) * w, .2, .025, 1.75, ZINC);
  for (const side of [1, 3]) for (let k = 0; k < 14; k++) for (const o of [0, 1]) panel(near, (side + 2 * o) % 4, (o ? -1 : 1) * (w / 2), (o ? -1 : 1) * ((k + .5) / 14 - .5) * d, .2, .025, 1.75, ZINC);
  panel(near, 0, d / 2 + .05, -1.4, 1.2, .5, .4, YELLOW);
  h.text('고압위험', -1.4, d / 2 + .09, .22, 1.32, .13, [.5, .1, .08]);
  h.block(0, 0, w, d, 2);
}

/** Lamp mast of a yard, two heads that look to the front */
export function* lamp(h, { on }) {
  const { far, near, drop } = h;
  const high = 9;
  far.bar([0, -drop, 0], [0, high, 0], .11, .07, 5, STEEL);
  far.box(0, high - .1, .1, 1.7, .1, .1, STEEL, { bottom: true });
  for (const e of [-1, 1]) {
    far.box(e * .6, high - .3, .32, .5, .16, .5, DARK, { bottom: true });
    far.mark(0, on ? 1 : 0);
    const [x, y] = [e * .6, high - .33];
    far.quad([x - .21, y, .1], [x + .21, y, .1], [x + .21, y, .54], [x - .21, y, .54], on ? LAMP : tint(LAMP, .55));
    far.mark();
  }
  near.box(0, -drop, 0, .6, drop + .3, .6, CONCRETE);
  near.box(0, .9, .14, .2, .4, .12, WHITE, { bottom: true });
  h.solid(0, 0, .3, high);
}

/** Red box with the hoses and the hydrant beside it */
export function* hose(h) {
  const { far, near, drop } = h;
  far.box(-.25, -drop, 0, .9, drop + 1.15, .4, RED, { top: tint(RED, .8) });
  near.box(-.25, .35, .22, .74, .62, .03, tint(RED, 1.15), { bottom: true });
  h.text('소화전', -.25, .26, .3, .62, .15, WHITE);
  far.bar([.6, -drop, 0], [.6, .72, 0], .1, .1, 7, RED, 1);
  near.bar([.42, .5, 0], [.78, .5, 0], .06, .06, 6, ZINC, 2).bar([.6, .72, 0], [.6, .84, 0], .13, .06, 7, RED, 1);
  h.block(0, 0, 1.6, .5, 1.15);
}

/** Filter against dust: chambers on legs with a hopper under each, the duct to the hall behind and a fan with its stack */
export function* filter(h, { n, high }) {
  const { far, near, drop, seed } = h;
  const skin = pick(PANELS, seed, 4);
  const [long, deep, foot] = [n * BAG, 2.6, 3.2];
  const x = -1.4;
  far.box(x, foot, 0, long, high - foot, deep, skin, { bottom: true, top: tint(skin, .85) });
  for (let k = 0; k < n; k++) {
    const u = x + (k - (n - 1) / 2) * BAG;
    const [a, b, y] = [BAG / 2 - .1, deep / 2 - .1, foot - 1.7];
    const [P, Q] = [[a, b, foot], [.2, .2, y]].map(([p, q, up]) => [[u - p, up, q], [u + p, up, q], [u + p, up, -q], [u - p, up, -q]]);
    for (let i = 0; i < 4; i++) far.quad(Q[i], Q[(i + 1) % 4], P[(i + 1) % 4], P[i], tint(skin, .8));
    far.box(u, .9, 0, .5, .7, .5, DARK, { bottom: true });
    for (const side of [0, 2]) panel(near, side, deep / 2 + .05, side ? -u : u, foot + .2, .07, high - foot - .4, tint(skin, .75));
    yield;
  }
  for (let k = 0; k <= n; k++) for (const e of [-1, 1]) far.box(x + (k - n / 2) * BAG, -drop, e * (deep / 2 - .1), .18, drop + foot, .18, STEEL);
  const at = x + long / 2 + 1.5;
  far.box(at, -drop, 0, 1.6, drop + 1.5, 1.8, tint(skin, .7));
  far.bar([at, 1.5, 0], [at, high + 3, 0], .42, .42, 9, ZINC, 1);
  far.bar([x + long / 2, foot + .9, 0], [at, foot + .9, 0], .36, .36, 7, ZINC);
  far.bar([x, high - .7, -deep / 2], [x, high - .7, -deep / 2 - 1.1], .45, .45, 7, ZINC, 1);
  yield;
  rail(near, [[x - long / 2, high, deep / 2], [x + long / 2, high, deep / 2], [x + long / 2, high, -deep / 2]], 2.4, YELLOW);
  ladder(near, x - long / 2 + .4, deep / 2 + .16, 0, high);
  h.block(-.2, 0, long + 3, deep, high);
}

/** Cooling towers of plastic, side by side: louvres below, a fan in its ring on top */
export function* cooler(h, { n }) {
  const { far, near, drop, seed } = h;
  const skin = pick([[.6, .65, .66], [.68, .67, .6], [.5, .58, .6]], seed, 5);
  const high = 4.6;
  far.box(0, -drop, 0, n * CELL + .3, drop + .7, CELL + .3, CONCRETE);
  for (let k = 0; k < n; k++) {
    const u = (k - (n - 1) / 2) * CELL;
    far.box(u, .7, 0, CELL - .12, high - .7, CELL - .1, skin, { top: tint(skin, .8) });
    far.bar([u, high, 0], [u, high + .8, 0], 1.25, 1.35, 10, tint(skin, .92));
    far.bar([u, high + .5, 0], [u, high + .55, 0], 1.28, 1.28, 10, DARK, 1);
    for (const side of [0, 2]) for (let q = 0; q < 6; q++) panel(near, side, CELL / 2 + .02, side ? -u : u, 1 + q * .38, CELL - .5, .2, tint(skin, .6));
    yield;
  }
  far.bar([-n * CELL / 2 - .02, 1, 1], [-n * CELL / 2 - .02, high - .3, 1], .14, .14, 6, STEEL);
  h.block(0, 0, n * CELL, CELL, high);
}

/** Steel flue of a boiler. Only at small plants: the game guesses a high one of concrete beside large halls (public/props/industry.js) */
export function* flue(h, { high }) {
  const { far, near, drop } = h;
  far.box(0, -drop, 0, 1.8, drop + .4, 1.8, CONCRETE);
  far.bar([0, .4, 0], [0, high, 0], .42, .32, 9, ZINC, 1);
  for (const y of [high * .35, high * .65, high - .5]) near.bar([0, y, 0], [0, y + .1, 0], .48, .48, 9, STEEL);
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * 2 * Math.PI + .5;
    far.bar([.95 * Math.cos(a), -drop, .95 * Math.sin(a)], [.34 * Math.cos(a), high * .55, .34 * Math.sin(a)], .06, .05, 4, STEEL);
  }
  ladder(near, 0, .5, .6, high - .6);
  h.solid(0, 0, .8, high);
}
