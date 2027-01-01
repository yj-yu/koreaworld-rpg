// What several of the relics have round them: the low tiled wall, a low wooden fence, the notice by the way in, and jars for soy sauce on a stone bed.
// ESTIMATED: sizes and colours. A notice bears the plain word for the thing, no name and no story.
import { hash, tint } from '../../nature/kit.js';
import { tileWall } from '../../heritage-kr/parts/tile-wall.js';
import { block } from '../../heritage-kr/parts/lay.js';
import { DARK, worn } from '../../heritage-kr/stone.js';

const { max, round } = Math;
const TIMBER = [.46, .36, .26];

/** Along u, stepping down with the ground */
export const wall = (h, { w, high }) => tileWall(h, [w / 2, 0], [-w / 2, 0], { high, seed: h.seed });

/** Posts with two rails, knee high, following the ground */
export function* fence({ far, near, out, at, seed }, { w }) {
  const n = max(1, round(w / 1.8));
  const post = k => { const u = (k / n - .5) * (w - .14); return [u, at.ground(u, 0)]; };
  for (let k = 0; k <= n; k++) {
    const [u, g] = post(k);
    far.box(u, g - .3, 0, .12, 1.05, .12, worn(TIMBER, seed, k));
    near.box(u, g + .75, 0, .15, .04, .15, tint(TIMBER, .7), { bottom: true });
    if (k === n) break;
    const [v, q] = post(k + 1);
    for (const y of [.32, .62]) far.bar([u, g + y, 0], [v, q + y, 0], .04, .04, 4, tint(TIMBER, 1.08));
    block(out, at, (u + v) / 2, 0, .3, .8);
    if (k % 4 === 3) yield;
  }
}

/** Board on two posts under a small roof */
export function* notice({ far, near, out, at }, { sign }) {
  const g = max(at.ground(-.5, 0), at.ground(.5, 0));
  for (const e of [-1, 1]) far.box(e * .5, -.3, 0, .08, g + 1.95, .08, TIMBER);
  far.box(0, g + .85, 0, .96, .72, .05, [.88, .86, .78], { bottom: true });
  for (const e of [-1, 1]) far.quad(...(e > 0
    ? [[-.64, g + 1.62, .2], [.64, g + 1.62, .2], [.64, g + 1.8, 0], [-.64, g + 1.8, 0]]
    : [[.64, g + 1.62, -.2], [-.64, g + 1.62, -.2], [-.64, g + 1.8, 0], [.64, g + 1.8, 0]]), [.29, .3, .32]);
  far.quad([-.64, g + 1.62, -.2], [.64, g + 1.62, -.2], [.64, g + 1.62, .2], [-.64, g + 1.62, .2], tint(TIMBER, .7));
  yield;
  // the word, and lines too small to read under it
  const [x, z] = at.at(0, .025 + .045);
  const [nx, nz] = at.normal(0, 1);
  out.text(sign, x, z, nx, nz, Math.min(.42, sign.length * .1), at.y + g + 1.27, .2, [.16, .15, .13]);
  for (let k = 0; k < 4; k++) near.quad([-.38, g + .95 + k * .07, .066], [k ? .38 : .12, g + .95 + k * .07, .066], [k ? .38 : .12, g + .97 + k * .07, .066], [-.38, g + .97 + k * .07, .066], [.5, .48, .43]);
  block(out, at, 0, 0, .3, 1.8);
}

/** Jars with lids on a bed of flat stones */
export function* jars({ far, near, out, at, seed }, { w, d }) {
  const g = max(at.ground(0, 0), at.ground(w / 2, 0), at.ground(-w / 2, 0));
  far.box(0, -.3, 0, w - .3, g + .48, d - .3, worn(DARK, seed, 1), { top: tint(DARK, 1.2) });
  const y = g + .18;
  for (let k = 0; k < 7; k++) {
    const back = k < 3;
    const u = back ? (k - 1) * .62 : (k - 4.5) * .46;
    const v = back ? -.38 : .32;
    const tall = (back ? .72 : .42) * (.9 + .25 * hash(seed, k, 2));
    const r = tall * .36;
    const col = tint([.33, .2, .13], .85 + .35 * hash(seed, k, 3));
    far.bar([u, y, v], [u, y + tall * .6, v], r * .68, r, 8, col).bar([u, y + tall * .6, v], [u, y + tall, v], r, r * .72, 8, tint(col, 1.08));
    far.bar([u, y + tall, v], [u, y + tall + .06, v], r * .84, r * .5, 8, tint(col, .9), 1);
    near.bar([u, y + tall + .05, v], [u, y + tall + .1, v], .035, .05, 6, col, 1);
    if (k === 3) yield;
  }
  block(out, at, 0, 0, .8, 1);
}
