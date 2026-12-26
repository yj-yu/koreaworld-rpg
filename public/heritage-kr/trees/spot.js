// Where a tree and the things round it can stand. Positions of the register are points of an address or a phone, so the trunk moves to the
// nearest open ground within 30 m; without any, nothing is built.
import { hash } from '../../nature/kit.js';
import { stand } from '../place.js';
import { dir } from './skin.js';
const { PI, hypot, max } = Math;
const REACH = 30, MARGIN = 1.5;

/** Open ground for a trunk of radius r: [x, z] or null. A slope of about 24 degrees is the steepest. */
export const trunkSpot = (env, x, z, r, reach = REACH) => stand(env, x, z, r + MARGIN, reach, max(1.4, (r + MARGIN) * .9));

/** Free ground of one site: what the map leaves open minus what the site has already put there. */
export function plotOf(env) {
  const taken = [];
  return {
    claim(x, z, r) { taken.push([x, z, r]); },
    free: (x, z, r) => taken.every(t => hypot(t[0] - x, t[1] - z) > t[2] + r) && env.free(x, z, r),
  };
}

/** Places for the other trees of a group: up to n spots at about `gap` metres round the first tree. Generator. */
export function* companions(env, plot, x, z, n, gap, radius, seed) {
  const spots = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) {
    const a = hash(seed, 1, 251) * 6 + i / n * 2 * PI + k * .55, q = gap * (.85 + .5 * hash(seed, i * 7 + k, 252)), [u, v] = dir(a), p = [x + u * q, z + v * q];
    yield;
    if (!plot.free(...p, radius + MARGIN)) continue;
    plot.claim(...p, radius + .4); spots.push(p); break;
  }
  return spots;
}
