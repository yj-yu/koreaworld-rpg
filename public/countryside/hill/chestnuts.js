// Chestnut grove on a slope: trees of the game 6 m apart, and nets on the ground below them while the nuts fall.
// ESTIMATED: distances, height, nets of 3.6 m in the lanes, the number of burrs.
import { hash, mix, tint } from '../../nature/kit.js';
import { frame, sheet } from './frame.js';
import { netsOut } from './seasons.js';

const NET = [[.16, .36, .3], [.18, .32, .46]];
const BURR = [[.6, .62, .28], [.55, .42, .22]];
const PLACES = [[-6, -5.5], [0, -5.9], [6, -5.3], [-9, 0], [-3, .4], [3, -.3], [9, .2], [-5.6, 6], [.4, 6.3], [6.2, 5.8]];

export function* build(site, env, out) {
  const f = frame(site, env);
  const { near } = out;
  // seven of the ten places: old groves have gaps
  const order = PLACES.map((p, k) => [hash(site.seed, k, 892), p]).sort((a, b) => a[0] - b[0]).slice(0, 7);
  let trees = 0;
  for (const [q, [u, v]] of order) {
    if (!f.free(u, v, 1)) continue;
    const seed = Math.floor(q * 1e6);
    const h = 6 + 1.6 * hash(seed, 1, 893);
    const [x, z] = f.world(u, v);
    // pruned low and wide, as the nuts are picked up from the ground
    const a = 6 * hash(seed, 2, 893);
    out.crown('zelk', x, env.H(x, z), z, h, 1.15, 6 * q, .06 * Math.cos(a), .06 * Math.sin(a));
    trees++;
    f.solid(out, u, v, .22, 3);
    yield;
  }
  if (!trees || !netsOut(env.day)) return;
  // nets lie along the slope between the rows and over the bumps of the ground
  for (const [k, v] of [-2.9, 3.1].entries()) {
    const half = k ? 7 : 7.6;
    const at = Array.from({ length: 7 }, (_, n) => (n / 3 - 1) * half);
    if (!at.every(u => f.free(u, v, .4))) continue;
    const rows = [-1.8, -.6, .6, 1.8].map(e => at.map((u, n) => [u, f.ground(u, v + e) + .05 + .07 * hash(site.seed + n, Math.round(e * 10), 894), v + e + .2 * Math.sin(n * 2 + k)]));
    sheet(f.zero(near).mark(1), rows, (i, j) => tint(NET[site.seed % 2], .92 + .16 * hash(i, j, 895)));
    near.mark();
    yield;
    for (let n = 0; n < 16; n++) {
      const u = (2 * hash(site.seed, n + k * 40, 896) - 1) * (half - .5);
      const e = 3 * (hash(site.seed, n + k * 40, 897) - .5);
      f.put(near, u, v + e, 0, .08).rock(0, 0, 0, .055, .05, .055, mix(BURR[0], BURR[1], hash(n, k, 898)), { seed: n + 1, sides: 4, rows: 1, rough: .1, sunk: 0 });
    }
    yield;
  }
}
