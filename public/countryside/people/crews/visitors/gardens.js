// Gardeners in the allotments of public/grounds/plots, by what grows in each bed on that day (programmes.js there), hands in the vineyards and tree nurseries, and people in the
// shade of a garden.
// Sources: chilli plants are tied to their stakes as they grow, the red pods are picked from late July on, cabbages are cut before kimjang in November (the dates are those of
//   countryside/dryfield and plots/programmes.js); vines are pruned in winter before the sap rises, their shoots tied in May, grapes cut on the days of plots/vines.js.
// ESTIMATED: the share of patches with somebody in them, how many they are, the months of the work in the nurseries.
import { store } from '../../../../grounds/plots/real.js';
import { bedsOf } from '../../../../grounds/plots/beds.js';
import { PITCH } from '../../../../grounds/plots/format.js';
import { SORTS } from '../../../../grounds/plots/vines.js';
import { frame } from '../../../field/ground.js';
import { on, within, working } from '../../calendar.js';
import { gardening, sitting } from '../../visitors/hours.js';
import { LAID, once, planAt, standing } from './place.js';
import { BENCHES } from './play-places.js';
import { onBench } from './seats.js';

const { floor, PI } = Math;
const SHARE = { beds: .16, vines: .12, nursery: .1, bench: .16, pergola: .3 };
const BESIDE = .84; // metres from the middle of a bed to somebody who works on it
const STEEP = .3;

/** What there is to do at a bed on a day: a role or null. bed: of bedsOf(), draw: 0 to 1 */
export function bedWork(bed, day, draw) {
  if (!bed.crop) return within(day, on(3, 15), on(5, 10)) || within(day, on(8, 5), on(9, 5)) ? 'hoer' : null;
  if (bed.tunnel) return null;
  if (bed.crop === 'cabbage' && within(day, on(11, 5), on(12, 8))) return 'puller';
  if (bed.crop === 'pepper' && within(day, on(5, 15), on(7, 15))) return draw < .6 ? 'binder' : 'waterer';
  if (bed.crop === 'pepper' && within(day, on(7, 25), on(10, 5))) return 'picker';
  if (bed.crop === 'tomato' && bed.height > .5) return 'binder';
  if (!within(day, on(4, 5), on(10, 20))) return null;
  return draw < .45 && within(day, on(5, 1), on(9, 20)) ? 'waterer' : bed.height < .9 ? 'weeder' : null;
}

function* gardeners(site, put, env, { day }, { seed, daily }) {
  const f = frame(site.x, site.z, site.yaw);
  const jobs = bedsOf(site, day).map((bed, j) => ({ j, role: bedWork(bed, day, daily(20 + j)), draw: daily(40 + j) })).filter(b => b.role).sort((a, b) => a.draw - b.draw);
  for (const [k, { j, role }] of jobs.slice(0, daily(2) < .3 && site.long > 5 ? 2 : 1).entries()) {
    const side = daily(4 + k) < .5 ? -1 : 1;
    // two of them are at beds of their own, and at different ends
    const u = (k ? -1 : 1) * (.25 + .75 * daily(6 + k)) * (site.long / 2 - .7);
    const at = f.at(u, (j - (site.rows - 1) / 2) * PITCH.beds + side * BESIDE);
    const a = standing(env, role, at, site.yaw + (side > 0 ? PI : 0), seed + k, { lift: LAID, r: .15, uneven: STEEP });
    if (a) put(a);
    yield;
  }
}

/** Whether there is work at the vines */
export function vineWork(sort, day) {
  const { cut } = SORTS[sort];
  return within(day, on(2, 1), on(3, 10)) || within(day, on(5, 5), on(6, 25)) || within(day, cut - 4, cut + 14);
}

function* vintners(site, put, env, clock, { seed, daily }) {
  const f = frame(site.x, site.z, site.yaw);
  const posts = Math.max(1, Math.round(site.long / 3)); // as vines.js sets them
  const n = Math.min(posts, 1 + floor(daily(2) * 2.4));
  for (let k = 0; k < n; k++) {
    const row = floor(daily(3 + k) * site.rows);
    const side = daily(6 + k) < .5 ? -1 : 1;
    // each in a stretch of the row of their own
    const u = ((floor(k * posts / n) + floor(daily(9 + k) * floor(posts / n)) + .35) / posts - .5) * (site.long - .3);
    const at = f.at(u, (row - (site.rows - 1) / 2) * PITCH.vines + side * .62);
    const a = standing(env, 'plucker', at, site.yaw + (side > 0 ? PI : 0), seed + 5 * k + row, { lift: LAID, r: .1, uneven: STEEP });
    if (a) put(a);
    yield;
  }
}

function* nurserymen(site, put, env, { day }, { seed, daily }) {
  const f = frame(site.x, site.z, site.yaw);
  const side = daily(2) < .5 ? -1 : 1;
  const role = within(day, on(3, 1), on(4, 20)) ? 'hoer' : daily(3) < .6 ? 'weeder' : 'binder';
  // along the outermost row, where there is room beside the trees
  const at = f.at((daily(4) - .5) * (site.long - 2), side * (site.wide / 2 + .35));
  const a = standing(env, role, at, site.yaw + (side > 0 ? PI : 0), seed, { r: .2, uneven: STEEP });
  if (a) put(a);
}

function* resting(site, put, env, { day }, { seed, daily }) {
  const f = frame(site.x, site.z, site.yaw);
  const { wide, top, rows } = BENCHES[site.kind === 'bench' ? 'seat' : 'pergola'];
  const v = rows[floor(daily(2) * rows.length)];
  const seat = { v, wide, top: env.H(site.x, site.z) + LAID - .02 + top, turn: v > 0 ? PI : 0 };
  for (const a of onBench(f, seat, day, seed, daily(3))) put(a);
}

const CREWS = {
  beds: [gardeners, (site, clock, sun) => gardening(clock, sun, .5)],
  vines: [vintners, (site, clock, sun) => (vineWork(site.look, clock.day) && working(clock, sun) ? 1 : 0)],
  nursery: [nurserymen, (site, clock, sun) => (within(clock.day, on(3, 1), on(11, 10)) && working(clock, sun) && clock.weekday ? 1 : 0)],
  bench: [resting, (site, clock, sun) => sitting(clock, sun)],
  pergola: [resting, (site, clock, sun) => sitting(clock, sun)],
};

const plansOf = once(site => {
  if (!CREWS[site.kind]) return [];
  const [crew, share] = CREWS[site.kind];
  return [planAt(site, 'plot', site.r, (clock, sun) => SHARE[site.kind] * share(site, clock, sun), (...a) => crew(site, ...a))];
});

export const inGardens = (x, z, r) => store.near(x, z, r).flatMap(plansOf);
