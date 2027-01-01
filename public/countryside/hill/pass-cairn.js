// A heap of stones where a road crosses a ridge: people of the villages added a stone when they went over the pass.
// ESTIMATED: which passes have one, its size (1.3 to 2 m high), the smaller towers beside it.
import { hash, tint } from '../../nature/kit.js';
import { createGrid } from '../grid.js';
import { frame } from './frame.js';
import { FOREST, forestRound } from './ground.js';
import { onJeju } from './regions.js';
import { beside, passOf } from './roads.js';

const CELL = 260;
const STONES = [[.52, .51, .47], [.6, .58, .53], [.45, .45, .42], [.5, .52, .43]];
const pick = (a, b) => STONES[Math.floor(hash(a, b, 851) * STONES.length)];

export const passes = createGrid({
  cell: CELL,
  pick(i, j, env) {
    const mx = (i + .5) * CELL;
    const mz = (j + .5) * CELL;
    if (onJeju(env.county(mx, mz)?.name)) return null; // no such passes there
    if (!forestRound(env, mx, mz, CELL / 2)) return null;
    const way = env.road(mx, mz, CELL / 2)?.way;
    if (!way || way.bridge || way.w > 9) return null;
    const top = passOf(way, env.H, 5);
    if (!top || Math.floor(top[0] / CELL) !== i || Math.floor(top[1] / CELL) !== j) return null;
    if (env.cover(...top) !== FOREST && forestRound(env, ...top, 50) < 3) return null;
    const side = hash(i, j, 852) < .5 ? 1 : -1;
    const at = beside(way, top[0] + side * 9, top[1] + side * 9, 3);
    return { ...at, k: Math.round(at.x) + ',' + Math.round(at.z), r: 4.5, seed: Math.floor(1e6 * hash(i, j, 853)) };
  },
});

/** Stones laid in rings that get smaller to the top. small: from further away only its core is drawn */
function* heap(out, f, u, v, r, h, seed, small) {
  f.put(out.far, u, v).bar([0, -.15, 0], [0, h * .9, 0], r * .86, r * .2, 8, tint(STONES[2], .8), 1);
  const rings = Math.round(h / .26);
  for (let k = 0; k < rings; k++) {
    const t = k / rings;
    const at = r * (1 - .8 * t);
    const n = Math.max(3, Math.round(at * 9));
    const S = f.put(small || k % 2 ? out.near : out.far, u, v);
    for (let q = 0; q < n; q++) {
      const a = (q + hash(seed, k, 854)) / n * Math.PI * 2;
      const s = .17 + .09 * hash(seed + q, k, 855);
      // each stone rests on the ring below, turned with the wall
      S.box(Math.sin(a) * at * .93, h * .95 * t - (k ? .03 : .15), Math.cos(a) * at * .93, s * 2.7, .24 + (k ? 0 : .12), s * 1.5, pick(seed + q, k), { yaw: a, taper: .82 });
    }
    yield;
  }
  f.put(small ? out.near : out.far, u, v).rock(0, h * .88, 0, .16, .2, .13, STONES[1], { seed: seed % 91, sides: 5, rows: 2, sunk: .2 });
  f.solid(out, u, v, r * .8, h);
}

export function* build(site, env, out) {
  const f = frame(site, env);
  if (!f.free(0, 0, 1.6)) return;
  yield* heap(out, f, 0, 0, 1.1 + .25 * hash(site.seed, 1), 1.3 + .7 * hash(site.seed, 2), site.seed, false);
  for (const e of [-1, 1]) if (hash(site.seed, e, 3) < .5 && f.free(e * 2.7, -.4, .7)) yield* heap(out, f, e * 2.7, -.4, .5, .8, site.seed + e, true);
}
