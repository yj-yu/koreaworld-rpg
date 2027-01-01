// The banks of streams, rivers and reservoirs outside Seoul. A site module of public/countryside.
//   all year   stepping stones and low weirs with a fishway in narrow streams, block or gabion banks with steps, gauge boards, cabins of anglers on reservoirs,
//              shelters with an air pump by the long cycle roads, park golf on wide meadows, pebble bars, reeds and silver grass
//   in season  anglers with parasol and rods and at night with glowing floats, bathers and the lifeguard's parasol, tents at weekends
// bank.js finds and measures the bank on the loaded ground, plan.js says what stands there, regions.js where it is common and calendar.js when. The other files
// are the shapes, their sources and estimates at the top of each. ESTIMATED: every single place.
// Left out on purpose: raised platforms let by restaurants in valleys. They stand on public water without a permit; 2,660 were found by 24 March 2026 and
// they are being cleared (newsis.com/view/NISX20260326_0003565632). Water outside Seoul has one level, so no water falls at a weir.
import { createGrid } from '../grid.js';
import { cabin } from './cabin.js';
import { angling } from './angling.js';
import { bathing } from './bathing.js';
import { anglers, bathers, campers, guard, isDark, lawn, reedState, timeOf, turfRests } from './calendar.js';
import { camp } from './camp.js';
import { cycle } from './cycle.js';
import { gauge } from './gauge.js';
import { golf } from './golf.js';
import { pebbles } from './pebbles.js';
import { CELL, bankReadiness, clearOf, pick } from './plan.js';
import { reeds } from './reeds.js';
import { steps } from './steps.js';
import { stones } from './stones.js';
import { weir } from './weir.js';

export const id = 'stream';
export const R = 200;
export const FINE = 45;

const OVERLAP = 80; // metres beyond the asked circle in which a larger neighbour is looked for
const SOUTH = 171000; // latitude 36 in metres south of Seoul City Hall

export const BUILD = { stones, weir, steps, reeds, angling, cabin, gauge, cycle, golf, bathing, camp, pebbles };

/** What of a place changes within a day. A site is built again when the answer changes */
const STATE = {
  angling: (s, t) => anglers(t, s.draw, s.z > SOUTH),
  cabin: (s, t) => anglers(t, s.draw * .8, s.z > SOUTH),
  bathing: (s, t) => guard(t) + Math.round(bathers(t) * 3),
  camp: (s, t) => (campers(t, s.draw) ? (isDark(t.day, t.hour) ? 'night' : 'day') : ''),
  golf: (s, t) => (turfRests(t.day) ? 'rests' : ''),
};

// Activity has its own key. Replace vegetation in that same slot when its
// appearance changes, including date jumps while the bank stays loaded.
const FRINGE = new Set(['stones', 'weir', 'steps', 'reeds', 'angling', 'cabin', 'gauge', 'bathing', 'camp']);

export function createStream() {
  const terrain = bankReadiness();
  const grid = createGrid({ cell: CELL, pick, ready: terrain.ready });
  return function sites(data, x, z, r, env) {
    // A pending county table would otherwise cache every shore as empty.
    if (env.countyReady === false) return [];
    terrain.begin();
    const time = timeOf(env);
    let reeds, reedVersion, grass;
    const out = [];
    for (const place of clearOf(grid.near(x, z, r + OVERLAP, env))) {
      if (Math.hypot(place.x - x, place.z - z) >= r + place.r) continue;
      const state = STATE[place.kind]?.(place, time) ?? '';
      if (state !== place.state) {
        place.was = place.state;
        place.state = state;
      }
      const site = { ...place, k: place.key + state };
      if (place.was !== undefined) site.was = place.key + place.was;
      if (FRINGE.has(place.kind)) {
        reeds ??= reedState(time.day);
        site.reeds = reeds;
        reedVersion ??= [reeds.tall, ...reeds.leaf, reeds.plume].join(',');
        site.version = reedVersion;
      } else if (place.kind === 'golf') {
        site.day = time.day;
        grass ??= lawn(time.day).join(',');
        site.version = grass;
      }
      out.push(site);
    }
    return out;
  };
}

export const sites = createStream();

export function* build(site, env, out) {
  const more = { day: site.day ?? env.day, state: site.state, reeds: site.reeds ?? reedState(env.day) };
  yield* BUILD[site.kind](site, env, out, more);
}
