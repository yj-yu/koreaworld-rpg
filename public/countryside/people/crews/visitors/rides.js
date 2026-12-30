// Guests of the amusement parks of public/grounds/rides while these are open (season.js there): in a queue at the ticket windows, round the stalls with something to eat, before the
// rides, where parents wait. Those who sit in the cars and carts are not here. ESTIMATED: how many.
import { parkOpen, slopeState } from '../../../../grounds/rides/season.js';
import { boxOf } from '../../../../grounds/rides/format.js';
import { store } from '../../../../grounds/rides/real.js';
import { frame } from '../../../field/ground.js';
import { wearOn } from '../../visitors/dress.js';
import { once, planAt, standing } from './place.js';
import { POOL_CREWS } from './pools.js';
import { clearOfRides } from './rides-clear.js';

const { floor, PI } = Math;
const WHO = { woman: 'woman', man: 'man', drinker: 'man', playkid: 'kid' };
const LANE = .75;  // metres from one to the next in a queue
const RIDES = ['wheel', 'ship', 'carousel', 'swing', 'cups', 'bumper', 'train', 'drop'];

/** rows: [[role, u, v, turn] ...] */
function* guests(site, put, env, day, seed, rows) {
  const f = frame(site.x, site.z, site.yaw);
  for (const [k, [role, u, v, turn]] of rows.entries()) {
    const at = f.at(u, v);
    const a = clearOfRides(site, ...at) && standing(env, role, at, site.yaw + turn, seed + k, { uneven: .3, wear: wearOn(WHO[role], day) });
    if (a) put(a);
    yield;
  }
}

const mixed = (daily, k) => ['woman', 'man', 'playkid', 'woman', 'playkid'][floor(daily * 5 + k) % 5];

const CREWS = {
  /** Two lines before the windows on both sides of the way in */
  gate: (site, daily) => [-1, 1].flatMap(e => Array.from({ length: 1 + floor(daily(2 + e) * 4) }, (_, k) => [mixed(daily(6 + e), k), e * (site.long / 2 - 1.5) + .1 * (k % 2), 2.3 + k * LANE, PI])),
  /** One at the counter, others eat beside it */
  stall: (site, daily) => [[mixed(daily(2), 0), 0, 2, PI], ...[['drinker', 1.9, 2.5, -.9], ['woman', 2.5, 3.2, -2.4], ['playkid', 1.7, 3.3, 2.6]].slice(0, floor(daily(3) * 4))],
};
/** Beside a ride with a view of it, in small groups */
function besideRide(site, daily) {
  const [w, d] = boxOf(site);
  const n = 2 + floor(daily(2) * 4);
  return Array.from({ length: n }, (_, k) => [mixed(daily(3), k), (k - (n - 1) / 2) * .85 + (daily(4) - .5) * w * .3, d / 2 + 1.4 + .5 * (k % 2), PI + .4 * (daily(5 + k) - .5)]);
}
/** At the foot of a sledge slope, which falls towards +u */
const besideSlope = (site, daily) => Array.from({ length: 2 + floor(daily(2) * 4) }, (_, k) => [mixed(daily(3), k), site.long / 2 + 1.6, (k - 1.5) * 1.3, -PI / 2]);

const fine = ({ wet, wind }) => !wet && wind < 12;
const crowd = ({ rest, temp }) => (rest ? 1 : .35) * (temp < 0 ? .3 : 1);

const plansOf = once(site => {
  if (POOL_CREWS[site.kind]) {
    const { share, crew } = POOL_CREWS[site.kind];
    return [planAt(site, 'pool', site.r, share, (...a) => crew(site, ...a))];
  }
  const rows = CREWS[site.kind] || (RIDES.includes(site.kind) ? besideRide : site.kind === 'slope' && site.part & 2 ? besideSlope : null);
  if (!rows) return [];
  const open = site.kind === 'slope'
    ? clock => clock.hour > 10 && clock.hour < 17 && clock.temp < 9 && slopeState(clock.day, 0) === 'snow'
    : clock => parkOpen(clock) && !clock.festival;
  return [planAt(site, 'ride', site.r + 4, clock => (open(clock) && fine(clock) ? .75 * crowd(clock) : 0), (put, env, { day }, { seed, daily }) => guests(site, put, env, day, seed, rows(site, daily)))];
});

export const atRides = (x, z, r) => store.near(x, z, r).flatMap(plansOf);
