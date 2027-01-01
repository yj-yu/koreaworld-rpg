// Bathers in the outdoor pools of public/grounds/rides while there is water in them: some stand in it, some sit on the rim with their feet in the water, others at the loungers.
// The water of the module is a face one cannot look through, so whoever stands in it is drawn whole and shows from the water up.
// ESTIMATED: the season as in season.js there, crowded in the school holidays, from 10 to 18 h; how many, and how deep the pools are.
import { hash } from '../../../../nature/kit.js';
import { OVER, levelOf } from '../../../../grounds/rides/water/pool.js';
import { POOLS } from '../../../../grounds/rides/format.js';
import { poolState } from '../../../../grounds/rides/season.js';
import { hot } from '../../calendar.js';
import { SITS } from '../../visitors/poses.js';
import { frame } from '../../../field/ground.js';
import { seated, within } from './place.js';
import { clearOfRides } from './rides-clear.js';

const { atan2, floor, hypot, min } = Math;
const WATER = -.1; // metres of its face under the rim
const DEEP = { pool: 1.0, wave: 1.0, river: .95, paddling: .45 }; // share of 1.62 m that is under water, in metres at size 1
const LOUNGER = { every: 2.8, aside: .75, v: .68, top: .35 };     // as water/shore.js sets them
const TRIES = 40;

const openNow = ({ day, hour, wet, wind }) => poolState(day) === 'open' && hour > 10 && hour < 18 && !wet && wind < 10;
const share = clock => (openNow(clock) ? (hot(clock.day) ? 1 : clock.rest ? .5 : .12) : 0);

function* inPool(site, put, env, _, { seed, daily }) {
  const P = site.points.map(p => [p.x - site.x, p.z - site.z]);
  const rim = levelOf(P, (u, v) => env.H(site.x + u, site.z + v)) + OVER;
  yield;
  const what = POOLS[site.what];
  const small = what === 'paddling';
  const most = min(8, 2 + floor(site.r / 3));
  const n = 1 + floor(daily(2) * most);
  const here = [];
  for (let k = 0; k < TRIES && here.length < n; k++) {
    const [u, v] = [hash(seed, k, 251), hash(seed, k, 252)].map(q => (q * 2 - 1) * site.r);
    if (!within(P, u, v, .8) || !clearOfRides(site, site.x + u, site.z + v) || here.some(([a, b]) => hypot(a - u, b - v) < 1)) continue;
    here.push([u, v]);
    const role = small || daily(10 + k) < .4 ? 'batherKid' : 'bather';
    put(seated(role, [site.x + u, site.z + v], rim + WATER, DEEP[what], 6.28 * daily(30 + k), seed + k));
    yield;
  }
  // on the rim, looking to the water
  const area = P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - p[1] * P[(i + 1) % P.length][0], 0);
  for (let k = 0; k < 1 + floor(daily(3) * 3); k++) {
    const i = floor(daily(4 + k) * P.length);
    const [a, b] = [P[i], P[(i + 1) % P.length]];
    const long = hypot(b[0] - a[0], b[1] - a[1]);
    if (long < 1.2) continue;
    const e = area > 0 ? 1 : -1; // the inner side lies to the left or right of the outline
    const inn = [-(b[1] - a[1]) / long * e, (b[0] - a[0]) / long * e];
    const t = .5 + .3 * (daily(50 + k) - .5);
    const at = [0, 1].map(q => a[q] + (b[q] - a[q]) * t - .1 * inn[q]);
    if (here.some(([u, v]) => hypot(u - at[0], v - at[1]) < .7)) continue;
    here.push(at);
    put(seated(small || daily(60 + k) < .5 ? 'rimkid' : 'rimsitter', [site.x + at[0], site.z + at[1]], rim, SITS.bench, atan2(...inn), seed + 20 + k));
    yield;
  }
}

function* atLoungers(site, put, env, _, { seed, daily }) {
  const f = frame(site.x, site.z, site.yaw);
  const n = Math.max(1, floor(site.long / LOUNGER.every));
  for (let i = 0; i < n; i++) {
    if (daily(5 + i) > .45) continue;
    const u = (i - (n - 1) / 2) * LOUNGER.every;
    const e = daily(20 + i) < .5 ? -1 : 1;
    put(seated('lounger', f.at(u + e * LOUNGER.aside, LOUNGER.v), env.H(...f.at(u, 0)) + LOUNGER.top, SITS.crouch, site.yaw, seed + i));
    yield;
  }
}

export const POOL_CREWS = { pool: { share, crew: inPool }, shades: { share, crew: atLoungers } };
