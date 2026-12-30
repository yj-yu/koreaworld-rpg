// The way in: hut of the guard, barrier, height frame, a sign stone without a name, the strip of green, bicycles and the shelter for smokers.
//   MEASURED: nothing but where the road is. ESTIMATED: all sizes. The height frame lets 4.5 m through, half a metre more than the highest lorry (format.js).
import { hash, mix, tint } from '../../nature/kit.js';
import { rectangle } from '../drape.js';
import { panel } from '../../countryside/field/parts.js';
import { bikes as stand } from '../../countryside/workshops/gate.js';
import { CONCRETE, DARK, GLASS, LAMP, RED, STEEL, WHITE, YELLOW, pick } from './colours.js';

const HUTS = [[.7, .71, .68], [.52, .58, .6], [.62, .58, .5]];

export function* hut(h, { on }) {
  const { far, near, drop, seed } = h;
  const skin = pick(HUTS, seed, 1);
  const [w, d, high] = [3, 2.2, 2.6];
  far.box(0, -drop, 0, w, drop + high, d, skin);
  far.box(0, high, 0, w + .7, .16, d + .7, tint(skin, .6), { bottom: true });
  far.mark(0, on ? .5 : 0);
  panel(far, 0, d / 2 + .05, .35, 1, 1.9, 1.05, on ? [.62, .6, .48] : GLASS);
  for (const side of [1, 3]) panel(far, side, w / 2 + .05, 0, 1, 1.4, 1.05, on ? [.62, .6, .48] : GLASS);
  far.mark();
  yield;
  panel(near, 0, d / 2 + .05, -1.02, .05, .72, 2, tint(skin, .55));
  for (const u of [-.6, .35, 1.3]) panel(near, 0, d / 2 + .09, u, 1, .05, 1.05, WHITE);
  near.box(0, -drop, d / 2 + .3, w, drop + .1, .7, CONCRETE);
  near.box(-w / 2 - .2, 1.6, -.5, .3, .5, .7, WHITE, { bottom: true });
  near.box(w / 2 + .02, .5, d / 2 + .1, .3, .45, .2, RED, { bottom: true });
  h.block(0, 0, w, d, high);
}

/** Barrier across the drive: down, or standing open. Its post is at the left end */
export function* arm(h, { long, up }) {
  const { far, near, drop } = h;
  const x = -long / 2 - .3;
  far.box(x, -drop, 0, .36, drop + 1.05, .36, YELLOW);
  const n = 6;
  for (let k = 0; k < n; k++) {
    const [a, b] = [k / n * long, (k + 1) / n * long];
    const colour = k & 1 ? RED : WHITE;
    const lean = Math.min(1, 4.6 / long); // an arm that long folds, so that it stays below the lamps
    if (up) far.bar([x + a * .12, .95 + a * lean, .24], [x + b * .12, .95 + b * lean, .24], .05, .05, 4, colour);
    else far.bar([x + a, .95, .24], [x + b, .95, .24], .05, .05, 4, colour);
  }
  far.box(long / 2 + .3, -drop, .24, .1, drop + .9, .1, STEEL);
  near.box(x, 1.05, 0, .16, .14, .16, RED);
  h.solid(x, 0, .25, 1.1);
  if (!up) h.block(0, .24, long, .14, 1.05);
}

export function* portal(h, { long }) {
  const { far, near, drop } = h;
  for (const e of [-1, 1]) {
    far.box(e * long / 2, -drop, 0, .2, drop + 4.9, .2, YELLOW);
    near.box(e * long / 2, -drop, 0, .5, drop + .5, .5, CONCRETE);
    h.solid(e * long / 2, 0, .25, 4.9);
  }
  far.box(0, 4.5, 0, long, .3, .16, YELLOW, { bottom: true });
  for (let k = 0; k < 8; k += 2) for (const e of [0, 2]) panel(near, e, .12, (k + .5 - 4) / 8 * long, 4.5, long / 8, .3, DARK);
}

/** A stone on a low bed of shrubs. No plant of the game has a name */
export function* stone(h) {
  const { far, near, drop, seed } = h;
  const rock = pick([[.58, .57, .54], [.48, .48, .47], [.6, .55, .48]], seed, 2);
  far.box(0, -drop, 0, 3.6, drop + .22, 1.1, tint(rock, .8));
  far.rock(0, .2, 0, 1.35, .85, .34, rock, { seed, rough: .12, sunk: .1, sides: 9, rows: 3 });
  for (let k = 0; k < 6; k++) near.rock((k - 2.5) * .6, .2, .42, .32, .26, .22, mix([.24, .34, .18], [.34, .4, .2], hash(seed, k, 111)), { seed: seed + k, sides: 6, rows: 2, sunk: .3, smooth: true });
  h.block(0, 0, 2.8, .9, 1.7);
}

const GRASS = [[.35, .39, .24], [.39, .4, .25]];

/** Lawn behind a kerb with trees of the streets on it. Laid in the frame of the hill (countryside/hill/frame.js), it follows the ground */
export function* green(site, f, env, out) {
  const { long, wide, trees, seed } = site;
  rectangle(out.far, f, { long: long - .3, wide: wide - .3, lift: .08 }, pick(GRASS, seed, 3));
  yield;
  for (const e of [-1, 1]) {
    const n = Math.ceil(long / 6);
    for (let k = 0; k < n; k++) f.put(out.near, ((k + .5) / n - .5) * long, e * (wide / 2 - .08)).box(0, -.1, 0, long / n, .24, .15, CONCRETE);
  }
  for (let k = 0; k < trees; k++) {
    const u = ((k + .5) / trees - .5) * (long - 2);
    const [x, z] = f.world(u, 0);
    const high = 5 + 2.5 * hash(seed, k, 112);
    out.crown(site.look % 3 ? 'zelk' : 'pine', x, env.H(x, z), z, high, 1, 6 * hash(seed, k, 113), 0, 0);
    f.solid(out, u, 0, .2, 3);
    if (k) f.put(out.near, u - long / trees / 2, 0).rock(0, 0, 0, .55, .45, .5, [.25, .34, .19], { seed: seed + k, sides: 7, rows: 2, sunk: .3, smooth: true });
  }
}

export function* bikes(h, { n }) {
  stand(h, { n });
}

/** Three walls of clear sheet, a bench and a bin of sand */
export function* shelter(h, { on }) {
  const { far, near, drop } = h;
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) far.box(a * 1.45, -drop, b * .85, .08, drop + 2.3, .08, STEEL);
  far.box(0, 2.3, 0, 3.1, .1, 2, tint(STEEL, .8), { bottom: true });
  for (const y of [.35, 1.35]) near.box(0, y, -.85, 2.8, .85, .03, [.5, .57, .58], { bottom: true });
  for (const e of [-1, 1]) near.box(e * 1.45, .35, 0, .03, 1.85, 1.6, [.5, .57, .58], { bottom: true });
  yield;
  near.box(0, .42, -.5, 2.3, .06, .36, [.5, .4, .28], { bottom: true });
  for (const e of [-.9, .9]) near.box(e, -drop, -.5, .08, drop + .42, .3, DARK);
  near.bar([1, -drop, .3], [1, .75, .3], .14, .14, 8, STEEL, 1);
  near.mark(0, on ? .8 : 0);
  near.quad([-.4, 2.27, -.08], [.4, 2.27, -.08], [.4, 2.27, .08], [-.4, 2.27, .08], LAMP);
  near.mark();
  h.block(0, -.5, 2.9, .9, 2.3);
}
