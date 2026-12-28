// What stands round a tent: tarp, table and chairs, cooler, lamp on a stand, fire bowl or grill, and in the cold months the stove with its flue through the cloth.
// ESTIMATED: sizes and colours, plain forms without a make.
import { hash, tint } from '../../nature/kit.js';
import { chair, coolBox, lantern } from '../../countryside/stream/parts.js';
import { CLOTH } from './tent.js';

const { PI, cos, sin } = Math;
const POLE = [.22, .22, .23];
const WOOD = [.62, .47, .32];
const IRON = [.13, .13, .14];
const PIPE = [.66, .67, .68];
const ROPE = [.86, .8, .58];

/** Six-cornered tarp on two poles, ridge along x */
export function tarp(far, near, seed, y = 0) {
  const colour = CLOTH[Math.floor(hash(seed, 9, 412) * CLOTH.length)];
  const tips = [[-2.3, 2.35, 0], [2.3, 2.35, 0]];
  for (const z of [-1, 1]) {
    const edge = [[-1.5, 1.55, z * 2], [1.5, 1.55, z * 2]];
    const mid = [0, 2.18, 0]; // the ridge sags between its poles
    const tris = [[tips[0], edge[0], mid], [mid, edge[0], edge[1]], [mid, edge[1], tips[1]]];
    for (const [a, b, c] of tris) {
      const [p, q] = z > 0 ? [b, c] : [c, b];
      far.tri(a, p, q, colour).tri(a, q, p, tint(colour, .66));
    }
    for (const [x, h, w] of edge) near.bar([x, h, w], [x * 1.45, y, w * 1.5], .008, .008, 3, ROPE);
  }
  for (const [x, h] of tips) {
    far.bar([x, y, 0], [x, h + .05, 0], .02, .02, 5, POLE);
    near.bar([x, h, 0], [x * 1.6, y, .5], .008, .008, 3, ROPE);
    near.bar([x, h, 0], [x * 1.6, y, -.5], .008, .008, 3, ROPE);
  }
}

/** Folding table with what is on it, two or three chairs round it, cooler beside it */
export function table(far, near, seed, { chairs = 2, meal = false, lamp = false } = {}) {
  far.box(0, .42, 0, 1.2, .04, .62, WOOD, { bottom: true });
  for (const x of [-.5, .5]) {
    near.bar([x, 0, -.26], [x, .42, .24], .014, .014, 4, POLE);
    near.bar([x, 0, .26], [x, .42, -.24], .014, .014, 4, POLE);
  }
  const cloth = CLOTH[Math.floor(hash(seed, 10, 412) * CLOTH.length)];
  for (let i = 0; i < chairs; i++) chair(far, near, (i - (chairs - 1) / 2) * .75, -.78, 0, cloth);
  coolBox(near, 1.05, .05, 0, tint(cloth, 1.1));
  if (meal) {
    near.bar([-.2, .46, .05], [-.2, .57, .05], .13, .13, 9, PIPE, 1);
    near.box(.15, .46, -.08, .24, .03, .18, [.9, .9, .88]).box(.42, .46, .1, .1, .12, .1, [.3, .45, .3]);
  }
  if (lamp) lantern(near, -.45, -.12, .46);
}

/** Steel fire bowl on legs with a grate or logs in it. burning: flames, which flicker as grass sways */
export function fireBowl(far, near, seed, burning) {
  const n = 6;
  const at = (k, y) => i => [cos(i / n * 2 * PI) * k, y, sin(i / n * 2 * PI) * k];
  const [low, high] = [at(.13, .22), at(.29, .4)];
  for (let i = 0; i < n; i++) {
    far.quad(low(i + 1), low(i), high(i), high(i + 1), IRON).quad(high(i + 1), high(i), low(i), low(i + 1), tint(IRON, 1.5));
    if (i % 2) near.bar(at(.26, 0)(i), low(i), .015, .015, 3, IRON);
  }
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + seed;
    near.bar([cos(a) * .2, .3, sin(a) * .2], [-cos(a) * .16, .4, -sin(a) * .16], .035, .03, 5, burning ? [.3, .13, .07] : WOOD, 2);
  }
  if (!burning) return;
  near.mark(0, 1).box(0, .28, 0, .22, .03, .22, [1, .35, .08]).mark();
}

/** The flue of a tent stove: up through the roof and under a small hood, its mouth 1.25 m over the cloth */
export function flue(far, [x, y, z]) {
  far.bar([x, y - .25, z], [x, y + 1.15, z], .055, .055, 7, PIPE);
  far.bar([x, y + 1.2, z], [x, y + 1.3, z], .11, .02, 7, tint(PIPE, .8), 2);
}

/** Split logs in a net or stacked */
export function firewood(near, seed) {
  for (let i = 0; i < 7; i++) {
    const row = i < 4 ? 0 : 1;
    const x = (i - (row ? 5 : 1.5)) * .13;
    near.bar([x, .07 + row * .12, -.2], [x, .07 + row * .12, .2], .062, .058, 5, tint(WOOD, .75 + .4 * hash(seed, i, 413)), 2);
  }
}
