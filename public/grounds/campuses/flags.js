// Three poles beside the platform or the door: the national flag in the middle and highest, a school flag and that of the village movement beside it.
// The flag follows the drawing rule of 대한민국국기법 시행령: width to height 3 to 2, the disc half as wide as the height, red above and blue below on the diagonal, each group of bars half
//   a disc long and a third wide, a quarter of a disc away from it; three whole bars at the upper hoist, three broken ones at the lower fly. Poles white or silver, the bud golden.
// ESTIMATED: height of the poles, size of the cloth, that the other two flags are plain: no real emblem is shown.
import { tint } from '../../nature/kit.js';
import { blockRect, level } from '../stand.js';
import { GRANITE, STEEL, pick } from '../standing/colours.js';
import { POLES } from './format.js';

const RED = [.8, .18, .23];
const BLUE = [0, .28, .63];
const BLACK = [.06, .06, .07];
const CLOTH = [.94, .94, .92];
const GOLD = [.75, .58, .22];
const [HIGH, OTHER] = [9, 8.2];
const WIDE = 1.5;  // metres of cloth, 1 m high
const TILT = Math.atan2(2, 3);
/** The groups of bars by the corner they stand in, from the disc outwards: 1 whole, 0 broken */
export const BARS = [[-1, 1, [1, 1, 1]], [1, -1, [0, 0, 0]], [1, 1, [0, 1, 0]], [-1, -1, [1, 0, 1]]];

/** cloth(u, v, up): a place of a flag that hangs at the top of its pole and waves a little. u from the pole, v from the lower edge, both as shares of the height of the cloth */
const clothAt = (x, top) => (u, v, up) => [x + .06 + u, top - 1.12 + v - .05 * u, .07 * Math.sin(u * 3.4) * u + up];

/** A flat piece on both sides of the cloth. P: corners, counter clockwise from the front */
function sewn(S, at, P, up, colour) {
  for (let i = 1; i < P.length - 1; i++) {
    S.tri(at(...P[0], up), at(...P[i], up), at(...P[i + 1], up), colour);
    S.tri(at(...P[0], -up), at(...P[i + 1], -up), at(...P[i], -up), colour);
  }
}

function cloth(S, at, colour) {
  for (let i = 0; i < 3; i++) sewn(S, at, [[i / 3 * WIDE, 0], [(i + 1) / 3 * WIDE, 0], [(i + 1) / 3 * WIDE, 1], [i / 3 * WIDE, 1]], .001, colour);
}

const turned = (a, r, t = -TILT) => [WIDE / 2 + r * Math.cos(a + t), .5 + r * Math.sin(a + t)];
const arc = (from, to, r, n, [cx, cy] = [0, 0]) => Array.from({ length: n + 1 }, (_, i) => {
  const a = from + (to - from) * i / n;
  const [x, y] = [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  return turned(Math.atan2(y, x), Math.hypot(x, y));
});

/** Disc and bars. The axis of the disc runs from the upper hoist to the lower fly; red bulges below it at the hoist, blue above it at the fly */
function emblem(S, at) {
  const r = .25;
  sewn(S, at, arc(0, Math.PI, r, 10), .009, RED);
  sewn(S, at, arc(Math.PI, 2 * Math.PI, r, 10), .009, BLUE);
  sewn(S, at, arc(0, 2 * Math.PI, r / 2, 10, [-r / 2, 0]).slice(0, -1), .013, RED);
  sewn(S, at, arc(0, 2 * Math.PI, r / 2, 10, [r / 2, 0]).slice(0, -1), .013, BLUE);
  const d = 2 * r;
  for (const [sx, sy, bars] of BARS) {
    const [ux, uy] = [sx * Math.cos(TILT), sy * Math.sin(TILT)];
    bars.forEach((whole, i) => {
      const m = r + d / 4 + d / 24 + i * (d / 12 + d / 24);
      const pieces = whole ? [[-d / 4, d / 4]] : [[-d / 4, -d / 48], [d / 48, d / 4]];
      for (const [a, b] of pieces) {
        const Q = [[-1, a], [1, a], [1, b], [-1, b]].map(([k, t]) => [WIDE / 2 + ux * (m + k * d / 24) - uy * t, .5 + uy * (m + k * d / 24) + ux * t]);
        sewn(S, at, Q, .009, BLACK);
      }
    });
  }
}

export function* poles(site, f, out) {
  const at = level(f, out, POLES + .5, .6);
  const { far, near, drop } = at;
  far.box(0, -drop, 0, 2 * POLES + 1.1, drop + .35, 1.2, tint(GRANITE, .95), { top: tint(GRANITE, 1.1) });
  const up = site.version === 1;
  for (const i of [-1, 0, 1]) {
    const x = i * POLES;
    const top = i ? OTHER : HIGH;
    far.bar([x, .35, 0], [x, top, 0], .05, .032, 4, tint(STEEL, 1.45));
    near.rock(x, top + .02, 0, .07, .1, .07, GOLD, { rough: 0, sunk: 0, rows: 2, sides: 6, smooth: true });
    near.bar([x, .35, 0], [x, .6, 0], .1, .08, 6, STEEL, 1);
    if (!up) continue;
    const place = clothAt(x, top);
    const sway = p => Math.min(1, Math.max(0, (p[0] - x) / WIDE)) * .55;
    far.mark(0, 0, sway);
    near.mark(0, 0, sway);
    if (i) cloth(far, place, i < 0 ? pick([[.2, .32, .58], [.55, .2, .25], [.86, .84, .76]], site.look) : [.16, .45, .28]);
    else {
      cloth(far, place, CLOTH);
      sewn(far, place, arc(0, Math.PI, .235, 4), .005, RED);
      sewn(far, place, arc(Math.PI, 2 * Math.PI, .235, 4), .005, BLUE);
      yield;
      emblem(near, place);
    }
    far.mark();
    near.mark();
    yield;
  }
  blockRect(f, out, 0, 0, 2 * POLES + 1.1, 1.2, at.high + .35);
  for (const i of [-1, 0, 1]) f.solid(out, i * POLES, 0, .1, HIGH);
}
