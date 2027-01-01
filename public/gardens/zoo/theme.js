// The enclosures of the zoos as a site module of public/countryside. They go into a mesh of their own, one more draw call near a zoo: in the shared one the
// farthest sites are left out when it is full, and an animal must never stand there without its fence.
import { createPlaces, usesGardenPens } from '../places.js';
import { follows, nearPlaces, sitesOf } from '../theme.js';
import { boardNote } from './behaviour.js';
import { pen } from './pen.js';
import { ANIMALS } from './species.js';

export { follows };
export const id = 'zoo';
export const R = 235; // a little more than SEEN in herds.js
export const FINE = 40;
export const OWN = true;
export const SHADED = true; // no shadow pass: with the animals this is already the second draw call here

/** Ice on the pool, and why nobody is outside */
export const stateOf = ({ place, n }, t, celsius) => `${celsius < -1 ? 'i' : ''}|${boardNote(place, t, ANIMALS[place.animals[n]], celsius)}`;

export const load = async env => createPlaces({ places: (await env.json('country/gardens.json')).places.filter(usesGardenPens) });
export const sites = (places, x, z, r, env) => sitesOf(nearPlaces(places, x, z, r), x, z, r, env, role => role === 'pen', stateOf);

export function* build(site, env, out) {
  yield* pen(site.piece, env, out, site);
}
export const away = () => [];
