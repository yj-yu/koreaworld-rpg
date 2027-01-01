// The grounds of schools, kindergartens, universities, hospitals and religious places outside Seoul. A site module of public/countryside, see public/nature/index.js.
//   Which and where: public/data/grounds/campuses_*.bin, scripts/bake-grounds-campuses.mjs. What is MEASURED and what ESTIMATED: format.js and the head of each file.
//   gates.js huts.js flags.js yard.js green.js ground.js stones.js play.js    cars.js care.js hospitals    faith.js churches and temples    calendar.js hours and seasons
//   real.js the store    skyline.js trees and bell towers, seen from farther
//   Benches, lamps, racks and boards are those of ../points. Every thing is a site of its own, so that the nearest are drawn first; small ones are not listed from afar.
import { DARK } from '../standing/colours.js';
import { board } from '../points/boards.js';
import { rack } from '../points/cycles.js';
import { lamp } from '../points/posts.js';
import { bench } from '../points/seats.js';
import { footing, framed } from '../stand.js';
import { stateOf } from './calendar.js';
import { canopy, oxygen, quiet, rank } from './care.js';
import { ambulance, bus } from './cars.js';
import { crib, strings } from './faith.js';
import { poles } from './flags.js';
import { boxOf } from './format.js';
import { leaves, portal, slide } from './gates.js';
import { bed, crop, lawn, pond, pots } from './green.js';
import { bay, path } from './ground.js';
import { booth, classroom, shade, shed, shelter } from './huts.js';
import { fence, play } from './play.js';
import { store } from './real.js';
import { HIGH } from './skyline.js';
import { basin, grotto, lantern, pagoda, reader, stone } from './stones.js';
import { platform, weather } from './yard.js';

export const id = 'campuses';
export const R = 190;
export const FINE = 26;
const STEEP = 1.9;      // metres of fall under one thing with a level foot
const SMALL = 85;       // metres from which small things are listed
const MIDDLE = 130;

export const load = async () => store;
export const away = () => {
  store.clear();
  return [];
};

/** A thing of ../points is drawn with the sizes that its own rows would have */
const as = (draw, more) => (site, f, out) => draw({ ...site, ...more(site) }, f, out);
const BUILD = {
  slide, leaves, portal, booth, path, bed, pots, crop, pond, lawn, poles, platform, weather, class: classroom, shed, shelter, reader, stone,
  fence, play, bus, canopy, ambulance, bay, rank, oxygen, shade, quiet, grotto, crib, lantern, pagoda, basin, strings,
  rack: as(rack, s => ({ deep: 1.9, look: s.look + 16 * (s.seed & 3) })),
  board: as(board, () => ({ wide: 2, deep: .3, high: 2 })),
  bench: as(bench, s => ({ wide: 1.7, look: s.look & 60 })),
  lamp: as(lamp, () => ({ high: 4, look: 0, colour: DARK })),
};
const SEEN = { path: MIDDLE, bed: MIDDLE, crop: MIDDLE, pots: SMALL, pond: SMALL, reader: SMALL, stone: SMALL, bench: SMALL, quiet: SMALL, rank: SMALL, basin: SMALL, board: SMALL, lantern: MIDDLE, rack: MIDDLE, weather: MIDDLE, class: MIDDLE, play: MIDDLE, crib: MIDDLE, lamp: MIDDLE };
/** Long or loose things look after the ground themselves; the way in stands where the map or a street puts it */
const LOOSE = new Set(['path', 'bay', 'lawn', 'fence', 'class', 'crop', 'pots', 'slide', 'leaves', 'portal', 'strings']);
const FIXED = new Set(['slide', 'leaves', 'portal', 'fence', 'path', 'strings', 'ambulance']);

/** A site is built anew when its version changes: gates, flags, lights, flowers, feasts */
export function sites(_, x, z, r, env) {
  const all = store.near(x, z, r).filter(s => !HIGH.has(s.kind) && Math.hypot(s.x - x, s.z - z) < (SEEN[s.kind] || r) + s.r);
  for (const s of all) s.version = stateOf(env, s);
  return all;
}

/** Whether something stands there that only the running game knows */
function taken(site, env) {
  const [w, d] = boxOf(site);
  const [s, c] = [Math.sin(site.yaw), Math.cos(site.yaw)];
  const [a, b] = [Math.max(0, w / 2 - .5), Math.max(0, d / 2 - .5)];
  return [[0, 0], [a, b], [-a, b], [a, -b], [-a, -b]].some(([u, v]) => !env.free(site.x + c * u + s * v, site.z - s * u + c * v, .3));
}

export function* build(site, env, out) {
  const f = framed(site, env);
  const [w, d] = boxOf(site);
  site.absent = !FIXED.has(site.kind) && taken(site, env);
  if (!site.absent && !LOOSE.has(site.kind)) {
    const { low, high } = footing(f, w / 2, d / 2);
    site.absent = high - low > STEEP;
  }
  if (site.absent) return;
  yield* BUILD[site.kind](site, f, out, env);
}
