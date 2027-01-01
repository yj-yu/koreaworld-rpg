// The numbers of one old tree before anything is drawn: size, fork, the ends of its limbs and the crowns that grow from them.
// Height and girth are those of the register; where it holds none, the middle value of the species, varied by place (an estimate).
import { hash } from '../../nature/kit.js';
import { treeMatrix } from './crowns.js';
import { dir } from './skin.js';
const { PI, max, min, round } = Math;

// Foot of the trunk of the pool trees as [x, y, z, radius] in shares of their height, read from public/models/street-trees.bin: limbs end round it.
const STEM = {
  pine: [[0, 0, 0, .02], [.02, .076, .01, .0145]],
  zelk: [[0, 0, 0, .019], [.002, .058, 0, .0145]],
  gink: [[0, 0, 0, .017], [.002, .064, -.001, .0115]],
};
const clamp = (v, a, b) => min(b, max(a, v));

/** Height in metres and girth in centimetres to draw: the register first. A monument with a class of its own is a large one. */
export function sizeOf({ height, girth, rank, seed }, F) {
  const big = rank ? 1.3 : 1, vary = i => .85 + .3 * hash(seed, i, 201);
  if (height && girth) return { height, girth };
  if (height) return { height, girth: clamp(F.girth * height / F.height, 60, 900) * vary(1) };
  if (girth) return { girth, height: clamp(F.height * (girth / F.girth) ** .5, 4, 32) * vary(2) };
  return { height: F.height * min(big, 1.2) * vary(2), girth: F.girth * big * 1.1 * vary(1) };
}

/** A crown of the pool that stands at p, tops out at height top and leans outwards along angle a. thick: the thickest its own trunk may be there. */
function crown(F, p, top, a, tilt, width, thick, seed) {
  const h = max(.5, top - p[1]), [u, v] = dir(a), slim = thick / (STEM[F.pool][1][3] * h);
  return [F.pool, ...p, h, clamp(slim, .3, width), hash(seed, 7, 202) * 2 * PI, u * tilt, v * tilt];
}

/** Points [x, y, z, radius] along the trunk of a pool tree, for the limb that grows into it. */
export function stemOf(c) {
  const m = treeMatrix(c), thick = c[4] * c[5];
  return STEM[c[0]].map(([x, y, z, r]) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[5] * y + m[13], m[2] * x + m[6] * y + m[10] * z + m[14], r * thick]);
}

/** F: species.js; height m, girth cm. light: a companion of a group, with fewer limbs. Everything is in metres round the foot of the tree. */
export function treeShape(F, height, girth, seed, light = false) {
  const r = girth / 200 / PI, fork = clamp(F.fork[0] * height * (.85 + .3 * hash(seed, 1, 203)), min(F.fork[1], height * .62), min(F.fork[2], height * .62));
  const neck = r * F.neck, toward = hash(seed, 2, 203) * 2 * PI, side = hash(seed, 3, 203) < .5 ? -1 : 1, lean = F.lean * (.4 + hash(seed, 4, 203)), bend = F.bend * (.5 + .8 * hash(seed, 5, 203));
  const L = dir(toward), M = dir(toward + PI / 2);
  // middle of the bole at height y: leaning more and more, with a double curve across
  const middle = y => {
    const t = max(0, y) / fork, along = lean * fork * t ** 1.6, across = side * bend * fork * Math.sin(t * PI * 1.55);
    return [L[0] * along + M[0] * across, L[1] * along + M[1] * across];
  };
  const wanted = F.limbs[0] + Math.floor(hash(seed, 6, 203) * (F.limbs[1] - F.limbs[0] + 1));
  const n = r < .13 ? 1 : r < .24 ? min(2, wanted) : light ? min(3, wanted) : wanted;
  const foot = middle(fork), limbs = [], end = clamp(F.end * height, fork + .3 * neck + .05 * height, height * .84);
  for (let i = 0; i < n; i++) {
    const first = i === 0, a = toward + (first ? 0 : (i - 1) / max(1, n - 1) * 2 * PI + 1 + (hash(seed, i, 204) - .5) * .7);
    const far = n === 1 ? 0 : max(F.out * height, neck * .8) * (first ? .3 : .8 + .4 * hash(seed, i, 205)), [u, v] = dir(a);
    const y = min(height * .86, end * (first ? 1.05 : .88 + .22 * hash(seed, i, 206))), top = first ? height : height * (F.low + (.97 - F.low) * hash(seed, i, 207));
    const thick = n === 1 ? neck * .9 : neck * (first ? .62 : .5), p = [foot[0] + u * far, max(y, fork + .2 * neck), foot[1] + v * far];
    limbs.push({ a, r: n === 1 ? neck * .94 : neck * (first ? .66 : .56), crown: crown(F, p, max(top, p[1] + .5), a, first ? .03 : F.tilt * (.7 + .6 * hash(seed, i, 208)), F.width, thick, seed + i) });
  }
  return { F, seed, r, height, girth, fork, neck, middle, limbs, arms: light ? [] : arms(F, seed, { r, height, fork, toward }), light };
}

// Low limbs of big trees, long and nearly level: the ones that get props.
function arms(F, seed, { r, height, fork, toward }) {
  if (height < 9 || r < .42 || fork < 2) return [];
  const n = round(F.arms * (.35 + .65 * hash(seed, 1, 209)));
  return Array.from({ length: n }, (_, i) => {
    const a = toward + 2 + i * 2 * PI / n + (hash(seed, i, 210) - .5) * .8, far = r + 2.4 + 1.6 * hash(seed, i, 211), from = min(fork * .82, 2.9), y = from + .5 + .8 * hash(seed, i, 212), [u, v] = dir(a);
    const p = [u * far, y, v * far], c = crown(F, p, y + clamp(height * .36, 3, 7.5), a, .36, F.width * 1.1, r * .3, seed + 40 + i);
    return { a, from, r: .3 * r + .05, crown: c };
  });
}
