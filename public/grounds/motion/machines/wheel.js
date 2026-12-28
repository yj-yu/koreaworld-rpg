// A great wheel: ten minutes for a turn, as those that do not stop for people to get in, and the cabins hang level all the way.
import { axleOf, cabin, cabinsOf, hangers, rims } from '../../rides/park/wheel.js';
import { about, aroundZ, pose } from '../poses.js';
import { ridePlan, whenCalm } from './rides.js';

const { PI, cos, sin } = Math;
export const TURN = 600;  // seconds
const KEYS = 72;

/** The site of a wheel that has its rims */
export const wheel = {
  reach: 480, fine: 28, cost: { corners: 900, parts: 1, texels: 160 }, idle: 'open',
  mode: whenCalm,
  plan(site, mode, place) {
    const axle = [0, axleOf(site.size), 0];
    return ridePlan(site, place, {
      cycle: TURN, reach: site.size,
      tracks: [{ loop: true, path: Array.from({ length: KEYS }, (_, i) => about(axle, aroundZ(i / KEYS * 2 * PI))) }],
      parts: [{ draw: (far, near) => rims(far, near, site) }],
    });
  },
};

/** and the one that has its cabins */
export const cabins = {
  reach: 480, fine: 28, cost: { corners: 960, parts: 26, texels: 260 }, idle: 'open',
  mode: whenCalm,
  plan(site, mode, place) {
    const { size } = site;
    const n = cabinsOf(size);
    const keys = n * Math.max(3, Math.ceil(KEYS / n)); // a whole number between two cabins
    const [x, y] = hangers(size)[0];
    const r = Math.hypot(x, y - axleOf(size));
    return ridePlan(site, place, {
      cycle: TURN, reach: size,
      tracks: [{ loop: true, path: Array.from({ length: keys }, (_, i) => pose([r * cos(i / keys * 2 * PI), axleOf(size) + r * sin(i / keys * 2 * PI), 0])) }],
      parts: Array.from({ length: n }, (_, i) => ({ draw: (far, near) => cabin(far, near, site, i), ahead: i * keys / n })),
    });
  },
};
