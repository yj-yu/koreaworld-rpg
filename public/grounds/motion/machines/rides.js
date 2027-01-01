// What all rides have in common: when they go, and how their rounds are made. A round begins and ends at rest, where riders get in and out, so that a park that closes brings
// every ride to its end. ESTIMATED: how long a run takes and how fast it goes, from what such rides usually do.
import { parkCloses } from '../../rides/season.js';
import { hash } from '../../../nature/kit.js';
import { riding, flying } from '../hours.js';
import { frameOf, planOf } from '../plan.js';

const OPENS = 10;
const open = clock => clock.hour >= OPENS && clock.hour < parkCloses(clock.day);
/** For low rides, and for those that stop when the wind gets up */
export const whenOpen = (_, clock) => (open(clock) && riding(clock) ? 'open' : null);
export const whenCalm = (_, clock) => (open(clock) && flying(clock) ? 'open' : null);

/** Number of a ride, for all that differs between two of a kind */
export const seedOf = site => Math.round(site.x * 3) ^ Math.round(site.z * 7);
/** Share of a round by which it is ahead of others: rides do not all start at once */
export const lead = site => hash(seedOf(site), 5, 74);

/** A plan in which all parts are ahead by the same share */
export function ridePlan(site, place, { parts, ...more }) {
  const shift = lead(site);
  return planOf({ ...frameOf(place), ...more, parts: parts.map(p => ({ shift, ...p })) });
}
