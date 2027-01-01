// The evening at an observatory: whether the dome is open, and what the telescope is turned to. Domes open once the Sun is 6 degrees down on a clear night and shut in
//   rain, snow, haze, wind and cloud; public houses keep to their hours, research goes on till dawn. Everything is worked out from the clock of the game, so that
//   all players find the same telescope at the same thing. ESTIMATED: limits of cloud and wind, twenty minutes for each target, 22 h for groups.
import { planetsAt } from '../lib/star-sky.js';
import { lowered, moonAt, place, sunAt } from './almanac.js';
import { BRIGHT, CLUSTERS, SHOWPIECES } from './catalog.js';
import { darkness, stands } from './seeing.js';
import { experiments } from './star-lessons.js';
import { shut } from './hours.js';

const DUSK = -6;
const CLOUD = .3; // share of the overcast of the game from which nothing is left to see
const LOW = 15; // degrees above the horizon
const TURN = 20 * 60e3;
const GROUPS_TILL = 22;

/** weather: that of the game. '' or what keeps the telescope in */
export function sheltered(weather) {
  const { mode, cloudO = 0, wet = 0, snow = 0 } = weather || {};
  if (mode === 'rain' || mode === 'snow' || wet > .05 || snow > .05) return 'rain';
  if (mode === 'wind') return 'wind';
  return mode === 'haze' || cloudO > CLOUD ? 'cloud' : '';
}

/** Why the dome is shut: 'day', 'rain', 'wind', 'cloud', 'rest', 'early', 'late', or '' when it stands open. t: ms */
export function closed(site, t, weather) {
  if (place(sunAt(t).v, t, site.lat, site.lon).alt > DUSK) return 'day';
  const bad = sheltered(weather);
  if (bad) return bad;
  if (site.use === 'research') return '';
  if (site.use === 'groups') return (new Date(t + 9 * 36e5).getUTCHours() + 18) % 24 >= GROUPS_TILL - 6 ? 'late' : '';
  return shut(site, t);
}

// Estimated programme, not a timetable published by the observatories.
// With one press of Next, compare two clusters in the same part of the sky.
// M46 and M47 have nearly the same angular size but very different distances.
// M25 and M28 show the contrast between open and globular clusters.
const PAIRS = [
  ['M46', 'M47'], ['M36', 'M38'], ['M41', 'M93'], ['M48', 'M50'],
  ['M3', 'M53'], ['M10', 'M12'], ['M4', 'M80'], ['M13', 'M92'],
  ['M6', 'M7'], ['M21', 'M23'], ['M25', 'M28'], ['M11', 'M26'],
  ['M56', 'M71'], ['M29', 'M39'], ['M2', 'M15'], ['M52', 'M103'], ['M34', 'M45'],
];

// The programme changes at noon in Korea so a late visit can cross midnight.
// Search circularly from tonight's pair. Filtering before pairing matters: a
// field lost to moonlight, aperture or altitude cannot be brought back by its
// neighbour. Keep the other targets in catalogue order for manual selection.
function comparison(found, t) {
  const day = Math.floor((t - 3 * 36e5) / 864e5);
  const start = (day % PAIRS.length + PAIRS.length) % PAIRS.length;
  const byId = new Map(found.map(o => [o.id, o]));
  for (let i = 0; i < PAIRS.length; ++i) {
    const [first, second] = PAIRS[(start + i) % PAIRS.length];
    if (!byId.has(first) || !byId.has(second)) continue;
    const others = found.filter(o => o.id !== first && o.id !== second);
    // Make both fields reachable by automatic rotation through the first
    // five targets. Keep the Moon and the first planets at the front.
    others.splice(3, 0, byId.get(first), byId.get(second));
    return others;
  }
  return found;
}

/** All that can be shown now, in programme order: { id, name, kind, v, alt, az, zenith, ... }. The light of the night comes along as `sky` */
export function sights(site, mm, t) {
  const at = v => place(v, t, site.lat, site.lon);
  const sunAlt = at(sunAt(t).v).alt;
  const moon = moonAt(t);
  const spot = at(moon.v);
  spot.alt = lowered(spot.alt, moon.dist);
  const sky = darkness(site.lat, site.lon, { up: spot.alt > 0, alt: spot.alt, frac: moon.frac }, sunAlt);
  const found = [];
  const add = (o, where) => { if (where.alt >= LOW) found.push({ ...o, ...where }); };
  if (moon.frac > .02) add({ id: 'moon', name: '달', kind: 'moon', ...moon }, spot);
  const planets = planetsAt(t).filter(p => p.elong > 15).sort((a, b) => RANK.indexOf(a.name) - RANK.indexOf(b.name));
  for (const p of planets) add({ ...p, id: p.name, kind: 'planet' }, at(p.v));
  function include(o) {
    const where = at(o.v);
    if (where.alt >= LOW && stands(o, sky, mm, where.alt) > 0) found.push({ ...o, ...where });
  }
  for (const o of SHOWPIECES) include(o);
  // Retain the bright-star choices that were available on sparse nights.
  if (found.length < 4) for (const o of BRIGHT) add(o, at(o.v));
  for (const o of CLUSTERS) include(o);
  const list = comparison(found, t);
  // Keep every automatic slot. Next takes the visitor through an exercise
  // and its answer with no change to the telescope controls.
  if (list.length >= 5 && sunAlt <= DUSK) list.splice(5, 0, ...experiments(at, sky, mm, t, LOW));
  return { list, sky, moon: { ...moon, ...spot } };
}
const RANK = ['토성', '목성', '화성', '금성', '수성'];

/** What the staff show at this time of the night when nobody asks for anything else */
export const turnOf = (list, t) => (list.length ? list[Math.floor(t / TURN) % Math.min(list.length, 5)] : null);
