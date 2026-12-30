// Churches and temples in their seasons: the bell tower of a church, the crib before Christmas, the paper lanterns before the birthday of the Buddha. ESTIMATED: sizes and forms.
import { hash, tint } from '../../nature/kit.js';
import { strip } from '../barriers/lay.js';
import { blockRect, level } from '../stand.js';
import { CONCRETE, DARK, STEEL, WHITE, WOOD, pick } from '../standing/colours.js';

const TALL = 6.4;
const APART = 26; // metres to a cross of the game beside which the tower carries none

/** Whether the game has a cross on a roof near by: public/props/church-lights.js lists them */
export function crossNear(x, z, list = globalThis.__game?.scene?.userData?.churches) {
  return (list || []).some(c => Math.hypot(c[0] - x, c[1] - z) < APART);
}

/** Four legs of steel that lean together, a bell under a small roof, and a cross if the church has none */
export function* tower(site, f, out) {
  const at = level(f, out, 1.1);
  const { far, near, drop } = at;
  const colour = pick([WHITE, tint(STEEL, 1.1), [.34, .37, .4]], site.look);
  const [a, b] = [.95, .5];
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    far.box(x * a, -drop, z * a, .4, drop + .25, .4, CONCRETE);
    far.bar([x * a, .2, z * a], [x * b, TALL, z * b], .07, .06, 4, colour);
  }
  const roof = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [x * .85, TALL, z * .85]);
  roof.forEach((p, i) => far.tri(roof[(i + 1) % 4], p, [0, TALL + .9, 0], tint(colour, .8)));
  far.quad(roof[0], roof[1], roof[2], roof[3], tint(colour, .5));
  yield;
  far.bar([0, 5.15, 0], [0, 5.55, 0], .38, .22, 8, [.42, .36, .22]);
  far.bar([0, 5.55, 0], [0, 5.8, 0], .22, .05, 8, [.42, .36, .22]);
  near.bar([0, 5.8, 0], [0, TALL, 0], .03, .03, 4, DARK).bar([0, 5, 0], [0, 5.4, 0], .05, .02, 5, DARK, 2);
  if (site.cross && !crossNear(site.x, site.z)) {
    far.box(0, TALL + .8, 0, .12, 1.5, .12, WHITE).box(0, TALL + 1.65, 0, .85, .12, .12, WHITE, { bottom: true });
  }
  yield;
  for (const y of [1.9, 3.6, 5]) {
    const r = a + (b - a) * (y - .2) / (TALL - .2);
    for (const [p, q, side] of [[[-r, -r], [r, -r], [0, 1, 0]], [[r, -r], [r, r], [0, 1, 0]], [[r, r], [-r, r], [0, 1, 0]], [[-r, r], [-r, -r], [0, 1, 0]]]) strip(far, [p[0], y, p[1]], [q[0], y, q[1]], .045, side, colour);
  }
  near.bar([.1, 5.3, 0], [.35, 1.2, .3], .008, .008, 3, [.7, .65, .5]); // the rope
  blockRect(f, out, 0, 0, 2.2, 2.2, at.high + 3);
}

const COATS = [[.32, .42, .62], [.5, .36, .24], [.62, .52, .4], [.55, .26, .24], [.42, .48, .36]];

/** A stable of boards with straw, figures in plain coats round a manger, a star and small lights */
export function* crib(site, f, out) {
  if (!site.version) return;
  const lit = site.version === 2;
  const at = level(f, out, 1.5, 1.1);
  const { far, near, drop } = at;
  far.box(0, -drop, -.1, 3, drop + .12, 2.2, [.68, .58, .36]);
  for (const x of [-1.35, 1.35]) for (const [z, h] of [[-1, 1.7], [.7, 2]]) far.box(x, .1, z, .11, h, .11, WOOD);
  far.box(0, .1, -1.05, 2.8, 1.7, .05, tint(WOOD, .75));
  const Q = [[-1.65, 2.14, .95], [1.65, 2.14, .95], [1.65, 1.78, -1.2], [-1.65, 1.78, -1.2]];
  far.quad(...Q, [.62, .52, .3]).quad(...[...Q].reverse().map(([x, y, z]) => [x, y - .05, z]), tint(WOOD, .6));
  yield;
  const place = [[-.42, -.3, 1], [.42, -.35, .95], [-1, .25, .85], [1, .3, .9], [1.05, -.5, .6]];
  place.forEach(([x, z, h], i) => {
    far.bar([x, .12, z], [x, .12 + h * .8, z], .2, .1, 6, COATS[(i + site.look) % COATS.length]);
    far.rock(x, .12 + h * .8, z, .09, .11, .09, [.8, .66, .55], { rough: 0, sunk: 0, rows: 1, sides: 6, smooth: true });
  });
  far.box(0, .12, .15, .5, .24, .32, WOOD, { taper: 1.25, top: [.82, .74, .48] });
  yield;
  near.box(0, .37, .15, .28, .08, .13, WHITE, { bottom: true });
  far.mark(0, lit ? 1 : .15);
  for (const [t, k] of [[0, 1], [Math.PI / 4, .6], [Math.PI / 2, 1], [-Math.PI / 4, .6]]) {
    const [c, s] = [Math.cos(t) * .3 * k, Math.sin(t) * .3 * k];
    strip(far, [-c, 2.45 - s, .96], [c, 2.45 + s, .96], .035, [-Math.sin(t), Math.cos(t), 0], [.95, .82, .4]);
  }
  far.mark();
  near.mark(0, lit ? 1 : .1);
  for (let i = 0; i < 16; i++) {
    const u = i / 15 * 2 - 1;
    near.box(u * 1.6, 2.02 + .08 * Math.cos(i * 1.3), .98, .05, .06, .05, [[.95, .8, .4], [.85, .25, .2], [.3, .6, .4]][i % 3], { bottom: true });
  }
  near.mark();
  blockRect(f, out, 0, -.1, 3.1, 2.1, at.high + 2.1);
}

const PAPER = [[.86, .3, .42], [.9, .55, .2], [.92, .8, .3], [.42, .66, .4], [.42, .56, .8], [.9, .62, .72]];

/** Lines of paper lanterns over the court, high enough to walk under. Only the posts stop anybody */
export function* strings(site, f, out) {
  if (!site.version) return;
  const lit = site.version === 2;
  const { long, wide, seed } = site;
  const at = level(f, out, long / 2, wide / 2);
  const { far, near } = at;
  const high = 3.1;
  const rows = Math.max(3, Math.round(wide / 2.8));
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const foot = f.ground(x * (long / 2 - .1), z * (wide / 2 - .1)) - at.high - .2;
    far.bar([x * (long / 2 - .1), foot, z * (wide / 2 - .1)], [x * (long / 2 - .1), high + .3, z * (wide / 2 - .1)], .045, .04, 4, STEEL);
    f.solid(out, x * (long / 2 - .1), z * (wide / 2 - .1), .08, high);
  }
  for (const x of [-1, 1]) near.bar([x * (long / 2 - .1), high + .2, -wide / 2 + .1], [x * (long / 2 - .1), high + .2, wide / 2 - .1], .015, .015, 3, DARK);
  yield;
  const n = Math.round((long - 1) / 1.35);
  for (let j = 0; j < rows; j++) {
    const z = (j / (rows - 1) - .5) * (wide - .5);
    near.bar([-long / 2 + .1, high + .2, z], [long / 2 - .1, high + .2, z], .012, .012, 3, DARK);
    for (let i = 0; i <= n; i++) {
      const [x, y] = [(i / n - .5) * (long - 1), high - .28 - .08 * hash(seed, i, j)];
      const c = PAPER[(i + 2 * j) % PAPER.length];
      // an eight sided body is far too much for so many: four sides that swell in the middle
      const R = (r, h) => [[-r, h, z - r], [r, h, z - r], [r, h, z + r], [-r, h, z + r]].map(([a, b, d]) => [x + a, b, d]);
      far.mark(0, lit ? .85 : .06, 0);
      far.box(x, y, z, .3, .32, .3, tint(c, .95 + .1 * hash(seed, i, j + 7)), { top: tint(c, .8) });
      far.mark();
      if (i % 2 === 0) {
        const [p, q] = [R(.1, y - .12), R(.15, y)];
        for (let k = 0; k < 4; k++) near.quad(q[k], q[(k + 1) % 4], p[(k + 1) % 4], p[k], [.36, .52, .3]);
      }
    }
    yield;
  }
}
