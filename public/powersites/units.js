// Which units of a power station run at a moment, and how hard. The nation's load (public/energy/demand.js) is met in merit order (public/energy/plants-core.js);
//   the share a fuel has to give is then handed out unit by unit: a boiler cannot run under its lowest load, so at a low share some units stand still and the rest run.
//   Published: the nuclear fleet ran 83.8 % of the time in 2024 (economist.co.kr ecn202502090005).
//   ESTIMATED: lowest loads, how long and how often a unit is down for its overhaul (more in spring and autumn, when little load is asked). No real unit's timetable is known here.
import { dispatch } from '../energy/plants-core.js';
import { residualMw } from '../energy/demand.js';
import { hash } from '../nature/kit.js';
const { floor, max, min } = Math;
/** Lowest steady load of a unit as a share of its size */
export const LOWEST = { Coal: 0.4, Gas: 0.55, Biomass: 0.5, Oil: 0.4 };
const REST_DAYS = 40;
/** Share of the units of a fuel that are down for overhaul in month 1 to 12 */
export function resting(fuel, month) {
  if (fuel === 'Nuclear') return 0.162;
  const mild = [4, 5, 10, 11].includes(month);
  if (fuel === 'Coal') return mild ? 0.22 : month === 12 || month < 4 ? 0.18 : 0.06; // winter: the season of fine dust, some coal units are stopped
  return mild ? 0.15 : 0.05;
}
/** Whether unit i of a station is being overhauled on this day (days since 1970). Stays so for REST_DAYS days */
export const down = (seed, i, day, share) => hash(seed, i, floor((day + hash(seed, i, 3) * REST_DAYS) / REST_DAYS)) < share;
/** Load of a unit, 0 to 1, when its fuel has to give this share: averaged over all ranks (0 to 1) it is the share itself */
export function commit(share, rank, lowest) {
  const s = max(0, min(1, share));
  return s >= lowest ? s : rank < s / lowest ? lowest : 0;
}
/** Share that each fuel has to give of what can run: { fuel: 0..1 } */
export function shares(doc, q) {
  const availability = {};
  for (const fuel of doc.fuels) availability[fuel] = 1 - resting(fuel, q.month);
  const run = dispatch(doc, residualMw(q), { availability }),
    size = (doc.sizes ||= sizesOf(doc)),
    out = {};
  for (const fuel in size) out[fuel] = min(1, (run.byFuel[fuel] || 0) / (size[fuel] * availability[fuel]));
  return out;
}
function sizesOf(doc) {
  const F = doc.cols.indexOf('fuel'),
    W = doc.cols.indexOf('mw'),
    out = {};
  for (const p of doc.plants) out[doc.fuels[p[F]]] = (out[doc.fuels[p[F]]] || 0) + p[W];
  return out;
}
/** Loads of the units of a station: { fuel, units, closed: [numbers from 1], heat } */
export function loads(station, seed, share, q) {
  const rate = resting(station.fuel, q.month),
    warm = station.heat ? max(0, min(1, (15 - q.tempC) / 22)) : 0; // a district heating station follows the cold outside
  return Array.from({ length: station.units }, (_, i) => {
    if (station.closed?.includes(i + 1) || down(seed, i, q.day, rate)) return 0;
    return max(warm, commit(share[station.fuel] || 0, hash(seed, i, 99), LOWEST[station.fuel] ?? 0.5));
  });
}
