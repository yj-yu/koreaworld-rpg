// Things on posts at a road: the arm of a car park with its box and booth, the frame that keeps high vehicles out, and bollards.
import { tint } from '../../nature/kit.js';
import { strip } from '../barriers/lay.js';
import { give, moves } from '../motion/claims.js';
import { blockRect, level } from '../stand.js';
import { CONCRETE, DARK, GLASS, GRANITE, INK, RED, STEEL, WHITE, WOOD, YELLOW, pick } from './colours.js';
import { NOTE } from './format.js';

export const RAISED = 1.4; // radians
const STRIPES = 7;

export const hingeOf = ({ high }) => [-.1, high, .2];

/** The arm of a car park, lying or raised, and the leg that it rests on */
export function beam(far, near, { wide, high }, t = 0) {
  const long = wide + .15;
  const [x, y, z] = hingeOf({ high });
  const point = s => [x - s * Math.cos(t), y + s * Math.sin(t), z];
  for (let i = 0; i < STRIPES; i++) {
    const [a, b] = [i, i + 1].map(k => point(long * k / STRIPES));
    const across = [Math.sin(t), Math.cos(t), 0];
    strip(far, a, b, .05, across, i % 2 ? WHITE : RED);
    strip(near, a, b, .03, [0, 0, 1], i % 2 ? WHITE : RED);
  }
  if (!t) near.bar([-long, .02, .2], [-long, high - .05, .2], .02, .02, 4, DARK);
}

/** site.up: the arm stands up, always on a road of the game, else while somebody comes near (theme.js). One that public/grounds/motion opens is left out */
export function* arm(site, f, out) {
  const { wide, high, look, notes } = site;
  const x = wide / 2 + .35;
  const { far, near, high: ground, drop } = level(f, out, .25, .25, x, 0);
  const body = pick([YELLOW, WHITE, [.35, .4, .45], [.78, .45, .2]], look);
  far.box(0, -drop, 0, .5, drop + .1, .5, CONCRETE);
  far.box(0, .1, 0, .32, high - .02, .3, body, { top: DARK });
  near.box(0, .55, .16, .2, .28, .015, DARK, { bottom: true });
  f.solid(out, x, 0, .22, high + .1);
  yield;
  if (moves(site)) {
    const [px, pz] = f.world(x, 0);
    yield* give(site, out, { x: px, y: ground, z: pz, yaw: site.yaw });
  } else beam(far, near, site, site.up ? RAISED : 0);
  if (!(notes & NOTE.booth)) return;
  yield;
  const [u, v] = [x + 1.9, -.9];
  const b = level(f, out, .7, .9, u, v);
  b.far.box(0, -b.drop, 0, 1.5, b.drop + .15, 1.9, CONCRETE);
  b.far.box(0, .15, 0, 1.3, .9, 1.7, WHITE);
  b.far.mark(0, .2).box(0, 1.05, 0, 1.26, 1, 1.66, GLASS).mark();
  b.far.box(0, 2.05, 0, 1.6, .22, 2, pick([STEEL, DARK, tint(WHITE, .9)], look), { bottom: true });
  for (const i of [-1, 1]) for (const j of [-1, 1]) b.near.box(i * .62, 1.05, j * .82, .06, 1, .06, WHITE);
  blockRect(f, out, u, v, 1.3, 1.7, b.high + 2.2);
}

export function* limit(site, f, out) {
  const { wide, high } = site;
  const { far, near, high: ground, drop } = level(f, out, wide / 2, .2);
  const half = wide / 2 + .1;
  const top = high + .22;
  for (const e of [-1, 1]) {
    far.bar([e * half, -drop, 0], [e * half, top, 0], .09, .09, 6, YELLOW);
    for (const y of [.4, 1, 1.6]) near.bar([e * half, y, 0], [e * half, y + .3, 0], .095, .095, 6, INK);
    f.solid(out, e * half, 0, .14, top);
  }
  yield;
  const n = Math.max(5, Math.round(wide / .7)) | 1;
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map(k => (k / n * 2 - 1) * half);
    far.bar([a, high + .11, 0], [b, high + .11, 0], .11, .11, 6, i % 2 ? INK : YELLOW);
  }
  yield;
  const words = `높이제한 ${high.toFixed(1)}m`;
  far.box(0, high + .24, 0, 2, .42, .05, WHITE, { bottom: true });
  for (const e of [-1, 1]) {
    const [x, z] = f.world(0, e * .04);
    out.text(words, x, z, e * Math.sin(site.yaw), e * Math.cos(site.yaw), .92, ground + high + .31, .27, RED);
  }
}

const APART = 1.5;

/** look: material (bollards.mjs of the bake) and shade */
export function* bollards(site, f, out) {
  const { wide, high, look } = site;
  const n = Math.max(1, Math.round(wide / APART) + 1);
  const [kind, shade] = [look % 5, .92 + .08 * Math.floor(look / 5)];
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? (i / (n - 1) - .5) * wide : 0;
    f.put(out.far, u, 0);
    f.put(out.near, u, 0);
    const { far, near } = out;
    if (kind === 1) { // soft plastic posts with reflecting bands
      far.bar([0, -.1, 0], [0, high, 0], .045, .04, 6, [.82, .36, .14], 1);
      for (const h of [.5, .75]) near.bar([0, high * h, 0], [0, high * h + .09, 0], .05, .05, 6, WHITE);
    } else if (kind === 2) {
      far.bar([0, -.1, 0], [0, high * .94, 0], .13, .12, 8, tint(GRANITE, shade), 1);
      near.bar([0, high * .94, 0], [0, high, 0], .12, .05, 8, tint(GRANITE, shade * 1.05), 1);
    } else {
      const colour = tint(kind === 3 ? WOOD : kind === 4 ? [.7, .72, .73] : pick([DARK, STEEL, [.35, .27, .2]], Math.floor(look / 5)), shade);
      far.bar([0, -.1, 0], [0, high, 0], .06, .06, 8, colour, 1);
      near.bar([0, high * .8, 0], [0, high * .8 + .07, 0], .064, .064, 8, kind === 3 ? WHITE : YELLOW);
      near.bar([0, 0, 0], [0, .03, 0], .1, .1, 8, colour, 1);
    }
    f.solid(out, u, 0, .12, high);
    if (i % 6 === 5) yield;
  }
}
