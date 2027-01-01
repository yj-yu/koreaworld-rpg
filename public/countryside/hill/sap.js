// Maple sap (gorosoe) at the end of winter: thin tubes run from tree to tree down the slope into a tank.
// Sources: holes at most 8 mm wide and no more than 2 m above the ground, one for a stem of 10 to 19 cm, two up to 29 cm, three from 30 cm, and a permit plate at the
//   site (Korea Forest Service, korea.kr 148728063); trees joined by clear hose (Moon et al. 2004). ESTIMATED: the trees themselves, the line, the tank of 600 litres.
// The trees are drawn with their tubes, in the weeks of the harvest only.
import { hash, tint } from '../../nature/kit.js';
import { frame } from './frame.js';
import { bareTree } from './trees.js';

const BARK = [.5, .47, .42];
const TUBE = [.72, .8, .82];
const TANK = [.2, .4, .62];
const BLACK = [.12, .12, .13];

/** Taps a stem of this diameter in metres may have */
export const taps = d => (d < .1 ? 0 : d < .2 ? 1 : d < .3 ? 2 : 3);

/** Trees in the order the tube runs, from the top down: [u, v, diameter] */
export function line(seed) {
  return [-8, -4.8, -1.6, 1.6, 4.8].map((v, k) => [(k % 2 ? 1 : -1) * (1.6 + 2.2 * hash(seed, k, 882)), v + hash(seed, k, 883), .16 + .22 * hash(seed, k, 884)]);
}

export function* build(site, env, out) {
  const f = frame(site, env);
  const { far, near } = out;
  const tank = [0, 8.4];
  if (!f.free(...tank, 1)) return;
  const trees = line(site.seed).filter(([u, v]) => f.free(u, v, .5));
  if (trees.length < 3) return;
  for (const [k, [u, v, d]] of trees.entries()) {
    bareTree(f.put(far, u, v), 8 + 3 * hash(site.seed, k, 885), d / 2, site.seed + k, tint(BARK, .9 + .2 * hash(site.seed, k, 886)), 4);
    f.solid(out, u, v, d / 2 + .05, 9);
    yield;
  }
  // from the taps into the line; every piece hangs a little
  let last = null;
  const run = (a, b) => {
    const mid = a.map((p, e) => (p + b[e]) / 2 - (e === 1 ? .14 : 0));
    f.zero(near).bar(a, mid, .02, .02, 3, TUBE).bar(mid, b, .02, .02, 3, TUBE);
  };
  for (const [u, v, d] of trees) {
    const y = f.ground(u, v);
    const knot = [u + d / 2 + .06, y + .72, v + .05];
    for (let t = 0; t < taps(d); t++) {
      const a = 1.1 + (t - (taps(d) - 1) / 2) * 1.1;
      const hole = [u + Math.sin(a) * d * .5, y + 1 + .12 * t, v + Math.cos(a) * d * .5];
      f.zero(near).bar(hole, [hole[0] + Math.sin(a) * .06, hole[1] - .03, hole[2] + Math.cos(a) * .06], .025, .025, 4, BLACK, 2);
      near.bar([hole[0] + Math.sin(a) * .06, hole[1] - .03, hole[2] + Math.cos(a) * .06], knot, .018, .018, 3, TUBE);
    }
    if (last) run(last, knot);
    last = knot;
    yield;
  }
  f.put(far, ...tank);
  far.box(0, -.25, 0, 1.3, .4, 1.3, [.5, .47, .42]).bar([0, .15, 0], [0, 1.05, 0], .48, .48, 10, TANK).bar([0, 1.05, 0], [0, 1.2, 0], .48, .2, 10, tint(TANK, 1.1), 1);
  f.put(near, ...tank).bar([0, 1.18, 0], [0, 1.25, 0], .2, .2, 8, BLACK, 1).box(0, .24, .5, .07, .07, .1, BLACK, { bottom: true });
  const y = f.ground(...tank);
  run(last, [0, y + 1.22, tank[1] - .1]);
  f.solid(out, ...tank, .55, 1.3);
  // the permit plate on the lowest tree
  const [u, v, d] = trees.at(-1);
  f.put(near, u, v).box(0, 1.35, d / 2 + .03, .2, .28, .05, [.9, .9, .84], { bottom: true });
}
