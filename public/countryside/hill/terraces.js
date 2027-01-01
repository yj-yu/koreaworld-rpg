// Terraced fields (darangi) of the south coast: walls of field stones along the contours, a narrow field behind each.
// ESTIMATED: which slopes near the villages are terraced, walls of 0.7 to 1.5 m, which crops stand when (seasons.js).
import { hash, tint } from '../../nature/kit.js';
import { createGrid } from '../grid.js';
import { frame } from './frame.js';
import { FARM, GRASS, nextVillage, trySpots } from './ground.js';
import { growsGarlic, terraceShare } from './regions.js';
import { terraceCrop } from './seasons.js';

const STONE = [[.5, .48, .44], [.57, .54, .49], [.44, .43, .41]];
const SOIL = [.43, .35, .25];
const AT = [-11, -7.4, -3.7, 0, 3.7, 7.4, 11];
const FIELDS = 5;
const DOWN = 15;
const CELL = 160;

export const terraces = createGrid({
  cell: CELL,
  pick(i, j, env) {
    const county = env.county((i + .5) * CELL, (j + .5) * CELL);
    if (!county || hash(i, j, 911) >= terraceShare(county.name)) return null;
    return trySpots(i, j, CELL, 912, 4, env, (x, z, { rise, yaw }) => {
      const cover = env.cover(x, z);
      if (cover !== FARM && cover !== GRASS || rise < .13 || rise > .5 || !nextVillage(env, x, z, 700)) return null;
      return { yaw, r: 19, rise, garlic: growsGarlic(county.name) };
    });
  },
});

/**
 * Edges of the fields: for every height, from the top down, the distance down the slope at each of AT where the ground has it. ground(u, v): height.
 * A line that leaves the site is left out with all below it
 */
export function contours(ground, rise) {
  const step = Math.max(.7, Math.min(1.5, rise * 4.6));
  const middle = ground(0, 0);
  const lines = [];
  for (let k = 0; k <= FIELDS; k++) {
    const y = middle + (FIELDS / 2 - k) * step;
    const v = AT.map(u => {
      if (ground(u, -DOWN) < y || ground(u, DOWN) > y) return null;
      let [lo, hi] = [-DOWN, DOWN];
      for (let n = 0; n < 14; n++) {
        const mid = (lo + hi) / 2;
        if (ground(u, mid) > y) lo = mid;
        else hi = mid;
      }
      return (lo + hi) / 2;
    });
    if (v.includes(null)) {
      if (lines.length) break;
      continue;
    }
    lines.push({ y, v });
  }
  return lines;
}

export function* build(site, env, out) {
  const f = frame(site, env);
  const { far, near } = out;
  const lines = contours(f.ground, site.rise);
  const crop = terraceCrop(env.day, site.garlic);
  for (let k = 0; k + 1 < lines.length; k++) {
    const [up, low] = [lines[k], lines[k + 1]];
    if (!AT.every((u, n) => f.free(u, (up.v[n] + low.v[n]) / 2, 1.6))) continue;
    const y = up.y + .06;
    const lean = .16; // the wall leans into the slope
    f.zero(far);
    for (let n = 0; n + 1 < AT.length; n++) {
      const [a, b] = [AT[n], AT[n + 1]];
      const [ua, ub, la, lb] = [up.v[n], up.v[n + 1], low.v[n], low.v[n + 1]];
      far.mark(1).quad([a, y, la - lean], [b, y, lb - lean], [b, y, ub], [a, y, ua], tint(crop.tall > .3 ? crop.colour : SOIL, .94 + .1 * hash(k, n, 913))).mark();
      const mid = (low.y + y) / 2;
      const m = (q, e) => [q, mid + .1 * (hash(k, n + e, 914) - .5), (e ? lb : la) - lean / 2];
      far.quad([a, low.y - .15, la], [b, low.y - .15, lb], m(b, 1), m(a, 0), STONE[Math.floor(3 * hash(k, n, 915))]);
      far.quad(m(a, 0), m(b, 1), [b, y, lb - lean], [a, y, la - lean], STONE[Math.floor(3 * hash(k, n, 916))]);
    }
    // both ends run out into the slope
    const [l, r] = [0, AT.length - 1];
    far.tri([AT[l], y, up.v[l]], [AT[l], low.y - .15, low.v[l]], [AT[l], y, low.v[l] - lean], STONE[0]);
    far.tri([AT[r], y, up.v[r]], [AT[r], y, low.v[r] - lean], [AT[r], low.y - .15, low.v[r]], STONE[0]);
    // the fields are flat ground to walk on
    for (let n = 0; n + 1 < AT.length; n += 2) {
      const a = [AT[n], (up.v[n] + low.v[n]) / 2];
      const b = [AT[n + 2], (up.v[n + 2] + low.v[n + 2]) / 2];
      const wide = Math.min(low.v[n] - up.v[n], low.v[n + 1] - up.v[n + 1], low.v[n + 2] - up.v[n + 2]);
      const [x, z] = f.world(...a);
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      out.path(x, z, y, site.yaw - Math.atan2(b[1] - a[1], b[0] - a[0]), [[0, 0], [long / 2, 0], [long, 0]], wide / 2 - .1);
    }
    yield;
    // rows of the crop
    for (let q = 0; q < 52; q++) {
      const n = q % (AT.length - 1);
      const t = hash(q, k, 917);
      const u = AT[n] + (AT[n + 1] - AT[n]) * t;
      const from = up.v[n] + (up.v[n + 1] - up.v[n]) * t + .35;
      const to = low.v[n] + (low.v[n + 1] - low.v[n]) * t - .45;
      if (to < from) continue;
      const row = Math.round(hash(q, k, 918) * 4) / 4;
      const [x, z] = f.world(u, from + (to - from) * row);
      near.at(x, y, z, site.yaw).mark(0, 0, Math.max(.3, crop.tall * 1.5)).blade(0, 0, 0, crop.tall * (.8 + .4 * t), .16, 6 * t, .08, tint(crop.colour, .85 + .3 * hash(q, k, 919)));
    }
    near.mark();
    yield;
    for (let q = 0; q < 6; q++) {
      const n = q;
      const t = hash(q, k, 920);
      const u = AT[n] + (AT[n + 1] - AT[n]) * t;
      const v = low.v[n] + (low.v[n + 1] - low.v[n]) * t;
      const [x, z] = f.world(u, v - lean);
      near.at(x, y, z, site.yaw).box(0, -.22, .02, .5, .3, .36, STONE[q % 3], { taper: .85, yaw: .3 * (t - .5) });
    }
    yield;
  }
}
