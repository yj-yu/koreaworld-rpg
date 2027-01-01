// The roller coasters with a lift: mapped track, folds as loops, and the ride that scripts/find-ride-profiles.mjs found for it.
import { readFileSync } from 'node:fs';
import { unfold } from './folds.mjs';
import { find, rideOf } from './profile.mjs';
import { heightsOf, passes, under } from './site.mjs';
import { readTracks } from './tracks.mjs';
import { wayOf } from './way.mjs';

export const PROFILES = new URL('../../../../data/grounds/ride-profiles.json', import.meta.url);
const CLEAR = 3; // metres from the ground to the rails away from the station: nobody reaches up to a train

/** Everything about a mapped coaster that its ride depends on: { id, way, options } */
function posed({ id, points, high, braking }) {
  const relief = heightsOf(id);
  const { points: P, loops } = unfold(points, true);
  return {
    id, relief,
    way: wayOf(P, { closed: true, wide: 4 }),
    options: { high, braking, loops, look: way => under(way, relief, CLEAR), crossings: way => passes(way, true) },
  };
}

const mapped = () => readTracks().filter(t => t.type === 'coaster').map(posed);

export const stored = () => JSON.parse(readFileSync(PROFILES));

/** The rides of all coasters. only: the first digits of the one to look for again, the others stay as they are stored */
export const findAll = only => Object.fromEntries(mapped().map(({ id, way, options }, i) => [id, only && !id.startsWith(only) ? stored()[id] : find(way, { ...options, seed: i + 1 })]));

/** [{ id, relief, ...rideOf() }] */
export function coasters(profiles = stored()) {
  return mapped().map(({ id, relief, way, options }) => ({ id, relief, ...rideOf(way, profiles[id], options) }));
}
