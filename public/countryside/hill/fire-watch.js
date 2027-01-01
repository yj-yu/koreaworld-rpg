// Forest fire watch: a cabin on steel legs on a hill top above the villages, manned in the fire seasons, and the warning banners by the roads at the forest edge.
// Source: fire seasons and the words of the signs, Korea Forest Service (seasons.js). ESTIMATED: which hills have a cabin, its form and size (2.1 m square on
// legs of 2.8 m), the places of the banners. The flag flies and the banners hang in the season only.
import { hash, tint } from '../../nature/kit.js';
import { createGrid } from '../grid.js';
import { frame } from './frame.js';
import { FOREST, forestRound, nextVillage, open, trySpots } from './ground.js';
import { beside } from './roads.js';
import { fireSeason } from './seasons.js';

const STEEL = [.42, .45, .46];
const WALL = [.86, .86, .8];
const ROOF = [.2, .38, .3];
const GLASS = [.2, .26, .3];
const RED = [.78, .13, .1];
const YELLOW = [.95, .8, .16];

// ---- places ----

const TOP = 1300;
const RING = 90;

/** Whether the ground falls away on all sides of a place, so that a cabin there sees the valley: metres it stands above the ring */
export function rises(env, x, z) {
  const y = env.H(x, z);
  let sum = 0;
  for (let k = 0; k < 8; k++) {
    const d = y - env.H(x + RING * Math.cos(k * Math.PI / 4), z + RING * Math.sin(k * Math.PI / 4));
    if (d < 1.5) return 0;
    sum += d / 8;
  }
  return sum;
}

export const cabins = createGrid({
  cell: TOP,
  pick(i, j, env) {
    if (hash(i, j, 821) > .6) return null;
    // climb from a few places of the cell to the top above them
    let best = null;
    for (let t = 0; t < 5; t++) {
      let x = (i + .2 + .6 * hash(i, j, 822 + t)) * TOP;
      let z = (j + .2 + .6 * hash(i, j, 832 + t)) * TOP;
      for (let step = 64; step >= 8; step /= 2) {
        for (let n = 0; n < 5; n++) {
          const next = [[step, 0], [-step, 0], [0, step], [0, -step]].map(([a, b]) => [x + a, z + b, env.H(x + a, z + b)]).sort((a, b) => b[2] - a[2])[0];
          if (next[2] <= env.H(x, z)) break;
          [x, z] = next;
        }
      }
      const up = rises(env, x, z);
      if (Math.floor(x / TOP) === i && Math.floor(z / TOP) === j && up > (best?.up || 6)) best = { x, z, up };
    }
    if (!best) return null;
    const { x, z } = best;
    const cover = env.cover(x, z);
    const near = (cover === FOREST || open(cover)) && forestRound(env, x, z, 60) > 2 && nextVillage(env, x, z, 2500);
    return near ? { x, z, k: Math.round(x) + ',' + Math.round(z), r: 4, yaw: Math.atan2(near.v.x - x, near.v.z - z), seed: Math.floor(1e6 * hash(i, j, 823)) } : null;
  },
});

export const banners = createGrid({
  cell: 420,
  pick(i, j, env) {
    if (hash(i, j, 841) > .7) return null;
    return trySpots(i, j, 420, 842, 4, env, (x, z) => {
      if (forestRound(env, x, z, 45) < 3 || !nextVillage(env, x, z, 900)) return null;
      const way = env.road(x, z, 45)?.way;
      if (!way || way.bridge || way.w > 9) return null;
      const place = beside(way, x, z, 1.1);
      return place && { ...place, k: Math.round(place.x) + ',' + Math.round(place.z), r: 2.6 };
    });
  },
});

// ---- shapes ----

const LEGS = 2.8;
const HALF = .95;

export function* buildCabin(site, env, out) {
  const f = frame(site, env);
  if (!f.free(0, 0, 2.4)) return;
  const { far, near } = out;
  const middle = f.ground(0, 0);
  const local = S => S.at(site.x, middle, site.z, site.yaw);
  local(far);
  const feet = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * 1.15, f.ground(a * 1.15, b * 1.15) - middle, b * 1.15]);
  const heads = feet.map(([x, , z]) => [x * HALF / 1.15, LEGS, z * HALF / 1.15]);
  feet.forEach((p, k) => far.bar([p[0], p[1] - .1, p[2]], heads[k], .07, .06, 4, STEEL));
  far.box(0, LEGS, 0, 2.9, .12, 2.9, STEEL, { bottom: true });
  far.box(0, LEGS + .12, 0, 2.1, 1, 2.1, WALL).box(0, LEGS + 1.12, 0, 2.02, .8, 2.02, GLASS).box(0, LEGS + 1.92, 0, 2.1, .2, 2.1, WALL);
  far.box(0, LEGS + 2.12, 0, 2.7, .32, 2.7, ROOF, { taper: .72, bottom: true });
  yield;
  local(near);
  // cross braces, concrete feet, window posts
  for (let k = 0; k < 4; k++) {
    const n = (k + 1) % 4;
    near.bar([feet[k][0], feet[k][1] + .3, feet[k][2]], [heads[n][0], LEGS - .15, heads[n][2]], .03, .03, 4, STEEL);
    near.bar([feet[n][0], feet[n][1] + .3, feet[n][2]], [heads[k][0], LEGS - .15, heads[k][2]], .03, .03, 4, STEEL);
    near.box(feet[k][0], feet[k][1] - .15, feet[k][2], .4, .3, .4, [.6, .59, .56]);
    near.box(Math.sign(heads[k][0]) * 1.02, LEGS + 1.12, Math.sign(heads[k][2]) * 1.02, .1, .8, .1, WALL);
  }
  yield;
  // the ladder behind and the rail round the platform, open where the ladder arrives
  const foot = f.ground(.4, -2.1) - middle;
  for (const x of [.15, .65]) near.bar([x, foot - .05, -2.1], [x, LEGS + 1, -1.42], .03, .03, 4, STEEL);
  for (let k = 1; k <= 9; k++) {
    const t = k / 9 * (LEGS - foot) / (LEGS + 1 - foot);
    near.box(.4, foot + (LEGS + 1 - foot) * t - .02, -2.1 + .68 * t, .5, .035, .035, STEEL, { bottom: true });
  }
  const rail = [[.75, -1.42], [1.42, -1.42], [1.42, 1.42], [-1.42, 1.42], [-1.42, -1.42], [.05, -1.42]];
  rail.forEach(([x, z], k) => {
    near.bar([x, LEGS + .1, z], [x, LEGS + 1, z], .03, .03, 4, STEEL);
    const q = rail[k + 1];
    if (q) for (const h of [.55, 1]) near.bar([x, LEGS + h, z], [q[0], LEGS + h, q[1]], .025, .025, 4, STEEL);
  });
  yield;
  // radio mast; in the season the red flag flies from it
  near.bar([-.8, LEGS + 2.2, -.8], [-.8, LEGS + 5, -.8], .03, .02, 4, STEEL, 1);
  if (fireSeason(env.day)) {
    const y = LEGS + 4.1;
    const cloth = [[-.8, y, -.8], [.35, y - .12, -.7], [.35, y + .62, -.7], [-.8, y + .75, -.8]];
    near.quad(...cloth, RED).quad(...[...cloth].reverse(), tint(RED, .9));
  }
  f.solid(out, 0, 0, 1.2, LEGS + 2.4);
  const [x, z] = f.world(0, 1.1);
  out.text('산불감시초소', x, z, Math.sin(site.yaw), Math.cos(site.yaw), .85, middle + LEGS + .5, .27, [.12, .22, .16]);
}

export function* buildBanner(site, env, out) {
  const f = frame(site, env);
  if (!f.free(-1.9, 0, .2) || !f.free(1.9, 0, .2)) return;
  const { far, near } = out;
  const y = Math.max(f.ground(-1.9, 0), f.ground(1.9, 0)) + 1.35;
  for (const e of [-1, 1]) {
    const foot = f.ground(e * 1.9, 0);
    f.put(far, e * 1.9, 0).bar([0, -.1, 0], [0, y + .85 - foot, 0], .035, .035, 5, STEEL, 1);
    f.solid(out, e * 1.9, 0, .08, 2.2);
  }
  yield;
  // the cloth sags a little between its strings
  const u = [-1.7, -.85, 0, .85, 1.7];
  f.zero(far);
  for (let k = 0; k < 4; k++) {
    const [a, b] = [u[k], u[k + 1]];
    const sag = p => -.05 * (1 - (p / 1.7) ** 2);
    const P = [[a, y + sag(a), 0], [b, y + sag(b), 0], [b, y + .7 + sag(b), 0], [a, y + .7 + sag(a), 0]];
    far.quad(...P, YELLOW).quad(...P.reverse(), YELLOW);
  }
  f.zero(near);
  for (const e of [-1, 1]) for (const h of [.02, .66]) near.bar([e * 1.7, y + h, 0], [e * 1.9, y + h, 0], .02, .02, 3, [.9, .9, .88]);
  for (const side of [1, -1]) {
    const [x, z] = f.world(0, side * .05);
    out.text('산불조심', x, z, side * Math.sin(site.yaw), side * Math.cos(site.yaw), 1.25, y + .13, .42, RED);
  }
}
