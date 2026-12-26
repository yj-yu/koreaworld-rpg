// A grave of Jeju: a mound of grass inside a square wall of black stones (sandam) that keeps horses, cattle and field fires away.
// Source for the wall instead of a bank of earth, the pairs of stones and the square or oval form: jnuri.net (sandam series), Kim Hyung-Nam 2009 (koreascience
// JAKO200907639061287). ESTIMATED: 5.5 to 7 m inside, a double wall 0.85 m thick and 0.75 to 0.95 m high, wider at the front than behind.
import { hash, tint } from '../../nature/kit.js';
import { frame, sheet } from './frame.js';
import { grass, turf } from './seasons.js';
import { layPlot } from './graves-plan.js';
import { mound } from './graves.js';
import { stele, table } from './grave-stones.js';

const BASALT = [[.25, .245, .24], [.31, .3, .29], [.21, .21, .215], [.37, .37, .34]];
const THICK = .85;
const SIDE = 6; // pieces of one side of the wall

const stone = (a, b) => BASALT[Math.floor(hash(a, b, 31) * BASALT.length)];

/** Corners of the inner face: left front, right front, right back, left back */
export function walls(half) {
  const front = half + 1.5;
  const back = half + 1;
  return [[-front, 3.6], [front, 3.6], [back, -3.2], [-back, -3.2]];
}

/** The wall as a ring of cross sections: outer foot, outer edge, inner edge, inner foot */
function ring(S, f, corners, seed) {
  const rows = [];
  for (let c = 0; c < 4; c++) {
    const [au, av] = corners[c];
    const [bu, bv] = corners[(c + 1) % 4];
    for (let k = 0; k < SIDE; k++) {
      const t = k / SIDE;
      const u = au + (bu - au) * t;
      const v = av + (bv - av) * t;
      const l = Math.hypot(u, v) / (k ? 1 : 1.35);
      const h = .75 + .2 * hash(seed, c * SIDE + k, 32);
      rows.push([[THICK, 0], [THICK * .86, 1], [.1, .96], [0, 0]].map(([out, up]) => {
        const p = [u * (1 + out / l), v * (1 + out / l)];
        return [p[0], f.ground(...p) + (up ? up * h : -.12), p[1]];
      }));
    }
  }
  rows.push(rows[0]);
  sheet(f.zero(S), rows, stone, { flat: true });
  return rows;
}

export function* build(site, env, out) {
  const f = frame(site, env);
  if (!f.free(0, 0, 6)) return;
  const { mounds, half, stones } = layPlot('jeju', site.seed);
  const { far, near } = out;
  const green = turf(env.day);
  const rows = ring(far, f, walls(half), site.seed);
  yield;
  // loose stones on the crown and against the foot
  for (const [k, row] of rows.slice(0, -1).entries()) {
    const [, a, b] = row;
    const t = hash(site.seed, k, 33);
    near.at(site.x, 0, site.z, site.yaw);
    near.rock(a[0] + (b[0] - a[0]) * t, a[1], a[2] + (b[2] - a[2]) * t, .26, .17, .22, stone(k, 5), { seed: site.seed % 89 + k, sides: 5, rows: 2, rough: .3 });
    const [u, , v] = a.map((q, e) => (q + b[e]) / 2);
    f.solid(out, u, v, .55, .9);
    if (k % 6 === 5) yield;
  }
  for (const m of mounds) {
    mound(far, f, m, green);
    f.solid(out, m.u, m.v, m.r * .7, m.h);
  }
  const tall = grass(env.day, hash(site.seed, 2));
  for (let k = 0; k < (tall > .12 ? 40 : 0); k++) {
    const u = (hash(site.seed, k, 34) - .5) * 2 * half;
    const v = 2 + 1.2 * hash(site.seed, k, 35);
    f.put(near, u, v).mark(0, 0, tall * 2).blade(0, 0, 0, tall, .12, k, .1, tint(green, .8 + .3 * hash(k, 36)));
  }
  near.mark();
  if (stones) {
    table(far, near, f, 0, 2.05, .9);
    stele(far, near, f, 1.15, 1.95, 1, false);
  }
}
