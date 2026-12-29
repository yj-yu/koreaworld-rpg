// Places to sit under the shade tree: the wooden platform (평상) and a low stone ring round the trunk, on Jeju of basalt, with what lies on them in summer and autumn.
// ESTIMATED: all sizes. A platform is about 1.8 by 2.4 m and .42 m high, a ring .45 m high.
import { hash, tint } from '../../nature/kit.js';
import { TURN, face, groundRange } from './forms.js';

const { cos, sin } = Math;
const WOOD = [.58, .43, .28];
const VINYL = [.78, .66, .38];
const STEEL = [.45, .47, .48];
const GRANITE = [.62, .6, .57];
const BASALT = [.3, .3, .31];
const STRAW = [.78, .69, .45];
const PEPPER = [.68, .1, .06];

/** p.drying: peppers may be spread here, what: { mats, peppers } of the season */
export function platform(env, out, p, what) {
  const w = 2.4;
  const d = 1.8;
  const h = .42;
  const { low, high } = groundRange(env.H, p.x, p.z, 1.45);
  const F = out.far.at(p.x, high, p.z, p.yaw);
  const N = out.near.at(p.x, high, p.z, p.yaw);
  const covered = p.seed < .45; // floor vinyl from a house, nailed over the boards
  const col = covered ? VINYL : tint(WOOD, .8 + .35 * hash(Math.round(p.seed * 1e4), 1));
  F.box(0, h - .1, 0, w, .1, d, tint(WOOD, .7), { top: col, bottom: true });
  const foot = low - high - .1;
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    N.box(u * (w / 2 - .12), foot, v * (d / 2 - .12), .08, h - .1 - foot, .08, covered ? STEEL : tint(WOOD, .75));
  }
  for (let i = 1; i < 8 && !covered; i++) {
    const x = i * w / 8 - w / 2;
    const y = h + .006;
    face(N, [[x - .02, y, -d / 2], [x + .02, y, -d / 2], [x + .02, y, d / 2], [x - .02, y, d / 2]], tint(col, .45), [0, 1, 0]); // gaps between the boards
  }
  if (what.peppers && p.drying) dryPeppers(N, h, w, d, p.seed);
  else if (what.mats) {
    N.box(-.35, h, 0, 1.3, .02, 1.6, STRAW, { yaw: .06 });
    N.box(.7, h, -.35, .34, .16, .2, [.5, .35, .22]); // wooden head rest
    N.bar([.62, h + .014, .25], [.62, h + .03, .25], .14, .14, 7, [.9, .88, .78], 1); // round fan
  }
  const c = cos(p.yaw);
  const s = sin(p.yaw);
  out.path(p.x - c * w / 2, p.z + s * w / 2, high + h, p.yaw, [[0, 0], [w, 0]], d / 2);
  return high;
}

/** Peppers on a dark net, raked into a thin uneven layer */
function dryPeppers(S, y, w, d, seed) {
  const nx = 5;
  const nz = 3;
  S.box(0, y, 0, w * .92, .012, d * .9, [.16, .2, .17]);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const q = hash(i, j, Math.round(seed * 999));
    S.box((i + .5) / nx * w * .88 - w * .44, y + .01, (j + .5) / nz * d * .82 - d * .41, w * .18, .035 + .03 * q, d * .27, tint(PEPPER, .75 + .5 * q), { taper: .8, yaw: (q - .5) * .4 });
  }
}

/** Ring of stones filled with earth or paved, level round the tree */
export function* ring(env, out, p, trunk) {
  const n = 10;
  const r = p.r;
  const { low, high } = groundRange(env.H, p.x, p.z, r);
  const stone = p.basalt ? BASALT : GRANITE;
  const F = out.far.at(p.x, high, p.z);
  const N = out.near.at(p.x, high, p.z);
  const h = .45;
  const at = (i, q, y) => [cos(i / n * TURN) * q, y, sin(i / n * TURN) * q];
  for (let i = 0; i < n; i++) {
    const mid = at(i + .5, 1, 0);
    const foot = low - high - .1;
    const col = tint(stone, .82 + .35 * hash(i, Math.round(p.x), 2));
    face(F, [at(i, r, foot), at(i + 1, r, foot), at(i + 1, r - .03, h), at(i, r - .03, h)], col, mid);
    face(F, [at(i, r - .03, h), at(i + 1, r - .03, h), at(i + 1, trunk * .9, h), at(i, trunk * .9, h)], tint([.42, .34, .25], .9 + .2 * hash(i, 5)), [0, 1, 0]);
    // cap stones to sit on
    face(N, [at(i, r - .03, h + .01), at(i + 1, r - .03, h + .01), at(i + 1, r - .42, h + .01), at(i, r - .42, h + .01)], tint(col, 1.12), [0, 1, 0]);
    if (i % 3 === 2) yield;
  }
  for (let i = 0; i < 6; i++) out.solid(p.x + cos(i / 6 * TURN) * (r - .3), p.z + sin(i / 6 * TURN) * (r - .3), .32, high + h);
  return high;
}
