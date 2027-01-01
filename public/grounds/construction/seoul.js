// The redevelopment zones of Seoul that are building sites today, drawn like those outside Seoul (theme.js, skyline.js) from rows of their own.
//   Rows: public/data/grounds/seoulsites_*.bin, scripts/bake-seoul-sites.mjs. Each zone is a module of its own, fetched and let go by seoul-range.js.
// MEASURED: the outline, and that the old houses are gone. ESTIMATED: everything that stands there.
import { fieldHour } from '../../nature/tidal-flats.js';
import { createStore } from '../store.js';
import { decode } from './format.js';
import * as far from './skyline.js';
import * as near from './theme.js';
import { ZONES } from './seoul-zones.js';

export const store = createStore('seoulsites', decode);
const EDGE = 40; // metres beside the circle of a zone in which something may still belong to it

/** The zone that draws a thing: the one whose circle it lies in deepest, so that neighbours whose circles overlap never draw it twice. null beside all of them */
export function zoneOf({ x, z }) {
  let best = null, least = EDGE;
  for (const zone in ZONES) {
    const [a, b, c] = ZONES[zone], d = Math.hypot(x - a, z - b) - c;
    if (d < least) { least = d; best = zone; }
  }
  return best;
}

const only = (zone, pick) => (_, x, z, r) => pick(store.near(x, z, r).filter(s => (s.zone ??= zoneOf(s)) === zone));
// The gate opens and the wheel wash runs by the hour of the game
const build = make => (s, env, out) => make(s, Object.create(env, { hour: { get: () => fieldHour(globalThis.__game) ?? (Date.now() + 324e5) % 864e5 / 36e5 } }), out);

export const yard = zone => ({ id: 'seoul-site-' + zone, R: near.R, FINE: near.FINE, sites: only(zone, near.low), build: build(near.build) });
export const skyline = zone => ({ id: 'seoul-site-far-' + zone, R: far.R, FINE: far.FINE, sites: only(zone, far.tall), build: build(far.build) });
