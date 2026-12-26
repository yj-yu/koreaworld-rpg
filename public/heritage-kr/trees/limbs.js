// Main limbs from the crotch into the crowns, and the low arms. Each one closes round the trunk of the pool tree that carries its leaves,
// so the crown does not float when the leaves are gone.
import { hash, mix, tint } from '../../nature/kit.js';
import { stemOf } from './shape.js';
import { tube } from './skin.js';

const bend = (a, b, c, t) => a.map((v, i) => v * (1 - t) ** 2 + 2 * b[i] * t * (1 - t) + c[i] * t * t);

/** Path [x, y, z, radius] of a limb from the point `from` over the point `over` into its crown, in n pieces plus the overlap. */
function pathOf(from, over, limb, n, seed) {
  const stem = stemOf(limb.crown), end = stem[0].slice(0, 3), tip = stem[0][3] * 1.12, path = [];
  for (let i = 0; i < n; i++) {
    const t = i / n, p = bend(from, over, end, t), wild = i ? limb.r * .5 : 0;
    path.push([p[0] + (hash(seed, i, 241) - .5) * wild, p[1] + (hash(seed, i, 242) - .5) * wild, p[2] + (hash(seed, i, 243) - .5) * wild, tip + Math.max(0, limb.r - tip) * (1 - t) ** .8]);
  }
  // round the pool trunk, then under its bark
  path.push([...end, tip], [...stem[1].slice(0, 3), stem[1][3] * .92]);
  return path;
}

const bark = (F, seed, i, share) => tint(mix(F.bark, F.upper, share), .88 + .2 * hash(seed, i, 244));

/** Draws limbs and arms into S. Returns the paths of the arms, for the props under them, and that of the leader. */
export function drawLimbs(S, T) {
  const { F, seed, fork, neck, middle } = T, sides = T.light || T.r < .8 ? 5 : 6, low = middle(fork - .5 * neck), foot = [low[0], fork - .5 * neck, low[1]];
  let leader = null;
  T.limbs.forEach((limb, i) => {
    const [, x, y, z] = limb.crown, single = T.limbs.length === 1, k = single ? .5 : F.pool === 'gink' ? .85 : .7;
    const over = [foot[0] + (x - foot[0]) * k, foot[1] + (y - foot[1]) * (single ? .5 : .42), foot[2] + (z - foot[2]) * k], path = pathOf(foot, over, limb, T.light ? 2 : 3, seed + i * 17);
    tube(S, path, sides, bark(F, seed, i, .85)); leader ||= path;
  });
  const arms = T.arms.map((arm, i) => {
    const [, x, y, z] = arm.crown, c = middle(arm.from), path = pathOf([c[0], arm.from, c[1]], [c[0] + (x - c[0]) * .55, arm.from + .5 * (y - arm.from) + .25, c[1] + (z - c[1]) * .55], arm, 3, seed + 500 + i * 17);
    tube(S, path, 6, bark(F, seed, 20 + i, .5));
    return path;
  });
  return { arms, leader };
}
