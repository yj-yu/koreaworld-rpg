// At the single things of the map (public/grounds/points): people on the benches, readers before boards, walkers at guideposts and trail heads, somebody with a camera before a
// statue. ESTIMATED: the shares; most benches of the map lie in towns, those on trails are mostly empty.
import { store } from '../../../../grounds/points/real.js';
import { footing as underneath } from '../../../../grounds/stand.js';
import { frame } from '../../../field/ground.js';
import { wearOn } from '../../visitors/dress.js';
import { sitting, walking } from '../../visitors/hours.js';
import { once, planAt, standing } from './place.js';
import { onBench } from './seats.js';

const { atan2, floor, hypot, PI } = Math;
const TOP = .44;    // metres of all seats, as seats.js has them
const MOST = 3;     // people on one of them
const READ = 1.25;  // metres from a board to its reader
const LOW = .8;     // and from a slanting plate

/** Height of the highest ground under a thing, on which its feet stand */
function levelOf(site, f, env, hw, hd, u = 0, v = 0) {
  return underneath({ ground: (a, b) => env.H(...f.at(a, b)) }, hw, hd, u, v).high;
}

function* onSeat(site, put, env, { day }, { seed, daily }) {
  const { kind, wide, deep } = site;
  const f = frame(site.x, site.z, site.yaw);
  if (kind === 'round') { // all of them look outwards
    const r = wide / 2;
    const top = levelOf(site, f, env, r, r) + TOP;
    const turn = daily(2) * 2 * PI;
    for (let k = 0; k < 1 + floor(daily(3) * MOST); k++) {
      const g = frame(site.x, site.z, turn + k * 1.4);
      for (const a of onBench(g, { v: r - .24, wide: .6, top, most: 1 }, day, seed + k, 0)) put(a);
    }
    return;
  }
  if (kind === 'strip') {
    const i = 1 + floor(daily(2) * (site.points.length - 1));
    const [[a, b], [c, d]] = [site.points[i - 1], site.points[i]];
    const long = hypot(c - a, d - b);
    const n = Math.max(1, Math.ceil(long / 4)); // seats.js lays it in pieces, each at its own height
    const t = (floor(daily(3) * n) + .5) / n;
    const g = frame(site.x + a + (c - a) * t, site.z + b + (d - b) * t, atan2(b - d, c - a));
    const front = [1, -1].find(s => env.free(...g.at(0, s * (deep / 2 + .8)), .4));
    if (!front || long < 1) return;
    for (const p of onBench(g, { v: front * Math.max(0, deep / 2 - .22), wide: long / n, top: levelOf(site, g, env, long / n / 2, .2) + TOP, turn: front < 0 ? PI : 0, most: MOST }, day, seed, daily(4))) put(p);
    return;
  }
  const block = kind === 'block';
  const top = levelOf(site, f, env, wide / 2, block ? deep / 2 : .25) + TOP;
  for (const a of onBench(f, { v: block ? Math.max(0, deep / 2 - .22) : .02, wide, top, most: MOST }, day, seed, daily(2))) put(a);
}

const dressed = (role, day) => (role === 'woman' ? { wear: wearOn('woman', day) } : role.startsWith('hiker') ? {} : { wear: wearOn('man', day) });

/** One or two before a thing, `off` metres from it, looking at it. They hike where the thing belongs to a trail */
const before = (roles, off, side = 0) => function* visitors(site, put, env, { day }, { seed, daily }) {
  const f = frame(site.x, site.z, site.yaw);
  const n = 1 + floor(daily(2) * roles.length);
  for (let k = 0; k < n; k++) {
    const u = (k - (n - 1) / 2) * .7 + side;
    const v = off + site.deep / 2 + .12 * daily(4 + k);
    const a = standing(env, roles[k], f.at(u, v), site.yaw + PI + atan2(u, v), seed + k, { uneven: .3, ...dressed(roles[k], day) });
    if (a) put(a);
    yield;
  }
};

const seats = [onSeat, .17, sitting];
const reading = [before(['reader', 'woman'], READ), .1, walking];
const hiking = [before(['hikerReads', 'hiker'], READ), .22, walking];
const pictures = [before(['snapper'], 2.6), .07, walking];
const CREWS = {
  bench: seats, stool: seats, block: seats, round: seats, strip: seats,
  board: reading, map: reading, heritage: reading, nature: [before(['reader', 'woman'], LOW), .1, walking],
  trail: hiking, guide: [before(['hikerReads', 'hiker'], 1), .12, walking],
  figure: pictures, bust: pictures, steel: pictures, frames: pictures,
};

const plansOf = once(site => {
  if (!CREWS[site.kind]) return [];
  const [crew, share, when] = CREWS[site.kind];
  return [planAt(site, 'point', site.r + 1.5, (clock, sun) => share * when(clock, sun), (...a) => crew(site, ...a))];
});

export const inParks = (x, z, r) => store.near(x, z, r).flatMap(plansOf);
