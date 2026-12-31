// What the hour, the day and the season change on a campus: which gates stand open, whether the flag is up, the lanterns of May, the crib of December.
// READ: the flag of a school is up by day only, raised at 7, taken in at 18 from March to October and at 17 from November to February, and not flown in heavy rain, snow or wind
//   (대한민국국기법 article 8 and its decree, article 12, as the Ministry of the Interior and Safety explains them, mois.go.kr). It is never shown at half mast.
//   Buddha's birthday and the school year: ../../lib/kr-holidays.js.
// ESTIMATED: the hours of the gates, how long before and after the feasts lanterns and crib are up.
import { LUNAR, isSchoolDay } from '../../lib/kr-holidays.js';
import { date, within } from '../../countryside/roadside/calendar.js';
import { bloomStage } from '../plots/blooms.js';
import { LEVEL } from './format.js';

const DAY = 864e5;
const OPEN = { [LEVEL.elementary]: [7.5, 18], [LEVEL.middle]: [7.2, 18.5], [LEVEL.high]: [6.8, 22.3], [LEVEL.kindergarten]: [7.7, 19], [LEVEL.none]: [7.3, 18.5] };
const HUNG = [24, 3];  // days before and after the birthday
const SUMMER = [date(3, 1), date(10, 31)];
const STORM = new Set(['storm', 'typhoon']);

const weather = () => globalThis.__game?.weather?.mode;

/** Whether the leaves of a gate stand open. A way of the game that runs on behind it is never shut */
export function gateOpen(env, { level, through }) {
  const [from, to] = OPEN[level] || OPEN[LEVEL.none];
  return !!through || (isSchoolDay(env.dayMs) && env.hour >= from && env.hour < to);
}

/** Whether the flags of a school are up. A university has the hours of a school, and no storm */
export function flagUp(env, mode = weather()) {
  return isSchoolDay(env.dayMs) && !STORM.has(mode) && env.hour >= 7 && env.hour < (within(env.day, ...SUMMER) ? 18 : 17);
}

/** Days from the birthday of the Buddha in the year of the game: negative before it, null in a year without a table */
export function toBirthday(env) {
  const md = LUNAR[env.year]?.[2];
  if (!md) return null;
  return Math.round((env.dayMs - Date.UTC(env.year, 0, 1)) / DAY - (Date.UTC(env.year, Number(md.slice(0, 2)) - 1, Number(md.slice(2))) - Date.UTC(env.year, 0, 1)) / DAY);
}
export function lanternsUp(env) {
  const n = toBirthday(env);
  return n !== null && n >= -HUNG[0] && n <= HUNG[1];
}

/** From Advent to Epiphany */
export const cribUp = env => env.day >= date(12, 1) || env.day <= date(1, 6);

export const dark = env => env.hour < 6.6 || env.hour > 18.2;

// The calendar used for building a site must also invalidate a retained
// mesh on the same day, including backwards jumps in the game clock.
export const south = z => Math.max(0, Math.min(1, z / 330000));
const PLANT = date(4, 5), HARVEST = date(11, 20);
const GREEN = date(4, 10), FADE = date(11, 5);
export const cropGrowth = day => within(day, PLANT, HARVEST) ? Math.min(1, (day - PLANT + 12) / 70) : 0;
export const greenLawn = day => within(day, GREEN, FADE);

/** The version of a site: it is built anew when that changes. undefined: nothing on it does */
export function stateOf(env, site) {
  switch (site.kind) {
    case 'slide': case 'leaves': return gateOpen(env, site) ? 1 : 0;
    case 'poles': return flagUp(env) ? 1 : 0;
    case 'strings': return lanternsUp(env) ? (dark(env) ? 2 : 1) : 0;
    case 'crib': return cribUp(env) ? (dark(env) ? 2 : 1) : 0;
    case 'booth': case 'canopy': return dark(env) ? 1 : 0;
    case 'bed': case 'pots': return bloomStage(env.day, site.seed, south(site.z));
    case 'crop': return cropGrowth(env.day);
    case 'lawn': return greenLawn(env.day) ? 1 : 0;
    case 'pond': return env.winter ? 1 : 0;
    default: return undefined;
  }
}
