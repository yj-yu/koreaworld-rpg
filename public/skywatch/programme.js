// The evening at an observatory: whether the dome is open, and what the telescope is turned to. Domes open once the Sun is 6 degrees down on a clear night and shut in
//   rain, snow, haze, wind and cloud; public houses keep to their hours, research goes on till dawn. Everything is worked out from the clock of the game, so that
//   all players find the same telescope at the same thing. ESTIMATED: limits of cloud and wind, twenty minutes for each target, 22 h for groups.
import { planetsAt } from '../lib/star-sky.js';
import { lowered, moonAt, place, sunAt } from './almanac.js';
import { BRIGHT, SHOWPIECES } from './catalog.js';
import { darkness, stands } from './seeing.js';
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

/** All that can be shown now, best first: { id, name, kind, v, alt, az, zenith, ... }. The light of the night comes along as `sky` */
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
  for (const o of SHOWPIECES) {
    const where = at(o.v);
    if (where.alt >= LOW && stands(o, sky, mm, where.alt) > 0) found.push({ ...o, ...where });
  }
  if (found.length < 4) for (const o of BRIGHT) add(o, at(o.v));
  return { list: found, sky, moon: { ...moon, ...spot } };
}
const RANK = ['토성', '목성', '화성', '금성', '수성'];

/** What the staff show at this time of the night when nobody asks for anything else */
export const turnOf = (list, t) => (list.length ? list[Math.floor(t / TURN) % Math.min(list.length, 5)] : null);
