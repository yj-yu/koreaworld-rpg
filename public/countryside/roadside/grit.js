// Winter on hill roads: boxes with grit and calcium chloride (제설함), sacks of sand on a pallet and a shovel, from the middle of November to the middle of March.
// Source of the season: Ministry of Land, Infrastructure and Transport, see calendar.js. The snowy counties are in regions.js.
// ESTIMATED: which climb has a box, its size of 1.2 by 0.7 by 0.9 m, yellow or green, number of sacks.
import { hash, tint } from '../../nature/kit.js';
import { beside } from './lines.js';
import { climb } from './survey.js';
import { snowSeason } from './calendar.js';
import { snowy } from './regions.js';
import { letters } from './signs.js';

const STEEP = .025;
const OFF = 1.4;
const BOX = [[.93, .7, .08], [.12, .44, .3]];
const SACK = [.86, .87, .84];
const SAND = [.66, .6, .46];
const WOOD = [.55, .44, .3];

export function find(env, s, region, draw) {
  if (!snowSeason(env.day)) return null;
  const [road] = s.roads;
  const i = road.at.reduce((a, b) => (Math.abs(climb(env, road, b)) > Math.abs(climb(env, road, a)) ? b : a));
  const p = road.S[i];
  if (!snowy(region, env.H(p.x, p.z)) || Math.abs(climb(env, road, i)) < STEEP) return null;
  const first = draw(60) < .5 ? 1 : -1;
  for (const side of [first, -first]) {
    const q = beside(p, road.half + OFF, side);
    if (env.free(q.x, q.z, 1.1)) return { x: q.x, z: q.z, yaw: q.yaw, r: 2.4, paint: draw(61) < .7 ? 0 : 1, seed: Math.floor(draw(62) * 1000) };
  }
  return null;
}

/** Filled sacks in rows of 3, 2 and 1, each row lying across the gaps of the one under it */
function sacks(S, x, y, z, col, seed) {
  [3, 2, 1].forEach((n, row) => {
    for (let i = 0; i < n; i++) {
      const at = x + (i - (n - 1) / 2) * .4;
      const cloth = tint(col, .9 + .16 * hash(seed, i, row));
      S.rock(at, y + row * .17, z + .05 * hash(seed, row * 3 + i), .23, .1, .32, cloth, { seed: seed + i, rough: .12, sunk: 0, sides: 6, rows: 1, smooth: true });
    }
  });
}

export function* build(site, env, out) {
  if (!env.free(site.x, site.z, .9)) return;
  const { far, near } = out;
  const col = BOX[site.paint];
  const y = env.H(site.x, site.z);
  far.at(site.x, y, site.z, site.yaw);
  near.at(site.x, y, site.z, site.yaw);
  far.box(-.5, -.25, 0, 1.2, .98, .7, col);
  far.box(-.5, .73, 0, 1.28, .16, .78, tint(col, .82), { taper: .9, bottom: true });
  near.box(-.5, .66, .39, .16, .1, .05, [.25, .25, .25], { bottom: true }); // latch
  letters(out, '제설함', site, { a: -.5, b: .35, half: .45, y: y + .3, h: .26, col: site.paint ? [.95, .95, .92] : [.1, .1, .1] });
  out.solid(site.x - Math.cos(site.yaw) * .5, site.z + Math.sin(site.yaw) * .5, .55, y + .9);
  yield;
  const x = site.x + Math.cos(site.yaw) * .95;
  const z = site.z - Math.sin(site.yaw) * .95;
  if (!env.free(x, z, .7)) return;
  const h = env.H(x, z);
  far.at(x, h, z, site.yaw);
  near.at(x, h, z, site.yaw);
  far.box(0, -.15, 0, 1.25, .27, .8, WOOD);
  sacks(near, 0, .12, 0, hash(site.seed, 4) < .5 ? SACK : SAND, site.seed);
  far.box(0, .12, 0, .8, .4, .4, SAND, { taper: .6 }); // the heart of the heap, all that shows from afar
  yield;
  near.bar([-.2, .05, .52], [-.12, 1.3, .1], .025, .025, 4, WOOD, 2);
  near.box(-.21, 0, .53, .24, .3, .04, [.3, .32, .34], { taper: .85, bottom: true });
  out.solid(x, z, .5, h + .6);
}
