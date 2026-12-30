// Masts of steel angles: a square one that stands by itself and a slender one of three legs that is held by ropes. Built in sections, each a site of its own, so that
// the lower ones, which are nearer, are drawn first.
// ESTIMATED: spacing of the braces, the taper, and heights the map does not give (scripts/lib/grounds/masts/decide.mjs).
import { strip } from '../barriers/lay.js';
import { blockRect, blockRound, level } from '../stand.js';
import { paintAt } from './aviation.js';
import { CONCRETE, ZINC } from './colours.js';
import { GUYS } from './format.js';
import { ladder } from './round.js';

export const PANELS = 5; // of a section
const UP = [0, 1, 0];

/** Panels of a mast from foot to top: about as high as the mast is wide, a multiple of the seven bands where it is painted */
export function panelsOf({ kind, high }) {
  const n = Math.max(4, Math.round(high / (kind === 'guyed' ? 5 : 5.5)));
  return high < 60 ? n : Math.ceil(n / 7) * 7;
}

export const sectionsOf = mast => Math.ceil(panelsOf(mast) / PANELS);

/** Half the width of a mast at a height */
export const halfAt = ({ kind, half, high }, y) => (kind === 'guyed' ? half : half + (Math.max(.45, half * .28) - half) * Math.min(1, y / high));

const cornersOf = (kind, w) => (kind === 'guyed'
  ? [0, 1, 2].map(i => [w * Math.sin(i * 2 * Math.PI / 3), w * Math.cos(i * 2 * Math.PI / 3)])
  : [[-w, w], [w, w], [w, -w], [-w, -w]]);

export function* section({ mast, part }, f, out) {
  const { kind, high, half } = mast;
  const { far, near, high: ground, drop } = level(f, out, half);
  const n = panelsOf(mast);
  const legs = cornersOf(kind, 1).length;
  for (let i = part * PANELS; i < Math.min(n, (part + 1) * PANELS); i++) {
    const [y0, y1] = [high * i / n, high * (i + 1) / n];
    const colour = paintAt((y0 + y1) / 2, high, ZINC);
    const [A, B] = [y0, y1].map(y => cornersOf(kind, halfAt(mast, y)).map(([x, z]) => [x, y, z]));
    const thick = kind === 'guyed' ? .045 : .05 + high / 900;
    for (let j = 0; j < legs; j++) {
      const k = (j + 1) % legs;
      const foot = i ? A[j] : [A[j][0], -drop, A[j][2]];
      far.bar(foot, B[j], thick, thick, 3, colour);
      if (kind === 'guyed') strip(far, i % 2 ? A[k] : A[j], i % 2 ? B[j] : B[k], .03, UP, colour);
      else {
        strip(far, A[j], B[k], .045, UP, colour);
        strip(far, A[k], B[j], .045, UP, colour);
      }
      strip(near, B[j], B[k], .035, UP, colour);
    }
    yield;
  }
  if (part) return;
  for (const [x, z] of cornersOf(kind, half)) far.box(x, -drop, z, .7, drop + .3, .7, CONCRETE[0]);
  ladder(near, kind === 'guyed' ? .1 : halfAt(mast, 4) * .5, .3, Math.min(high, 14), ZINC);
  if (kind === 'guyed') blockRound(f, out, 0, 0, half + .2, ground + high);
  else blockRect(f, out, 0, 0, 2 * half + .3, 2 * half + .3, ground + high);
}

/** The ropes of a guyed mast from three heights to anchors in three directions */
export function* guys({ mast }, f, out) {
  const { high, half } = mast;
  const { far, high: ground } = level(f, out, half);
  for (const i of [0, 1, 2]) {
    const t = i * 2 * Math.PI / 3;
    for (const [k, share] of [.95, .62, .32].entries()) {
      const reach = high * GUYS * (k === 2 ? .55 : 1);
      const [x, z] = [Math.sin(t) * reach, Math.cos(t) * reach];
      const y = f.ground(x, z) - ground;
      strip(far, [Math.sin(t) * half, high * share, Math.cos(t) * half], [x, y + .5, z], .025, [Math.cos(t), 0, -Math.sin(t)], ZINC);
      if (k === 1) continue;
      far.box(x, y - .5, z, .9, 1.1, .9, CONCRETE[1], { yaw: t, taper: .7 });
      f.solid(out, x, z, .5, .6);
    }
    yield;
  }
}
