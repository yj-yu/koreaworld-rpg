// Visitors and workers in the grounds outside Seoul that public/grounds draws from the map. Each kind of place has a crew of its own, which looks at what the module of
// that place has read from its tiles and puts people at the very things that stand there:
//   playgrounds.js with play-places.js, play-ways.js    gardens.js    dogparks.js    parks.js, seats.js benches and boards    standing.js, views.js viewpoints, waste, taps
//   shore.js    building.js, clear.js    pits.js    rides.js, pools.js, rides-clear.js    place.js what they share
// When they are there: ../../visitors/hours.js. What they do, wear and hold: ../../visitors/{poses,dress,figures,roles}.js.
import { onSites } from './building.js';
import { inDogParks } from './dogparks.js';
import { inGardens } from './gardens.js';
import { inParks } from './parks.js';
import { inPits } from './pits.js';
import { inPlaygrounds } from './playgrounds.js';
import { atRides } from './rides.js';
import { atShore } from './shore.js';
import { atThings } from './standing.js';

/** A source of ../index.js for all of them. The stores answer from memory, plans are made once for each thing */
export function onGrounds(env, spots) {
  const places = [inPlaygrounds, inGardens, inDogParks, inParks, atThings, atShore(spots), onSites, inPits, atRides];
  return (x, z, r) => places.flatMap(near => near(x, z, r));
}
