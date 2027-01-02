// What the calendar and the weather bring to a temple. Pure rules, tested by tests/temples-day.mjs.
// Sources: Buddha's birthday is the 8th of the 4th lunar month (table of public/lib/kr-holidays.js); the summer and winter retreats run from the 15th of the 4th to
//   the 15th of the 7th and from the 15th of the 10th to the 15th of the 1st lunar month; kimchi is made in the days before the winter retreat (Maeil Shinmun
//   1997-11-12), at Songgwangsa in 2023 from 4 December, at Woljeongsa in 2019 in three days that ended on Ipdong (data/temples/temples.json).
// ESTIMATED: lanterns hang from 28 days before the birthday to 7 days after it; kimchi at the other temples, 3 days that end 4 days before the retreat.
import { LUNAR } from '../lib/kr-holidays.js';
import { termDay } from '../lib/sun-times.js';
import { lunar } from '../sites/namsan-summit-rules.js';

const DAY = 864e5;
const KST = 9 * 36e5;
const [BEFORE, AFTER] = [28, 7];
const AHEAD = 4;
const DAYS = 3;
const number = ms => Math.floor((ms + KST) / DAY);
const yearOf = ms => new Date(ms + KST).getUTCFullYear();
const dayOf = (year, md) => Date.UTC(year, +md.slice(0, 2) - 1, +md.slice(2)) / DAY;

/** Days from now to Buddha's birthday of this year, negative after it, or null beyond the table */
export function toBirthday(ms) {
  const row = LUNAR[yearOf(ms)];
  return row ? dayOf(yearOf(ms), row[2]) - number(ms) : null;
}
export function lanternsHang(ms) {
  const d = toBirthday(ms);
  return d !== null && d <= BEFORE && d >= -AFTER;
}

/** 'summer', 'winter' or '' */
export function retreat(ms) {
  const [m, d] = lunar(ms);
  const at = m * 100 + d;
  if (at >= 415 && at <= 715) return 'summer';
  return at >= 1015 || (at > 100 && at <= 115) ? 'winter' : '';
}

/** Which day of the kimchi making it is, 1 the harvest, or 0 */
export function kimchiDay({ kimchi }, ms) {
  const year = yearOf(ms);
  const now = number(ms);
  if (kimchi) {
    const first = kimchi.from ? dayOf(year, kimchi.from) : dayOf(year, termDay(year, kimchi.ends)) - kimchi.days + 1;
    const n = now - first + 1;
    return n >= 1 && n <= kimchi.days ? n : 0;
  }
  for (let n = 1; n <= DAYS; n++) {
    const [m, d] = lunar(ms + (AHEAD + DAYS - n) * DAY);
    if (m === 10 && d === 15) return n;
  }
  return 0;
}

/** Snow has to be cleared: it falls, or more than a centimetre lies */
export const snowy = weather => weather?.mode === 'snow' || (weather?.snowCover ?? 0) >= .3;
export const wet = weather => weather?.mode === 'rain' || weather?.mode === 'storm';
/** Leaves come down from the middle of October to the end of November */
export function leafy(ms) {
  const at = new Date(ms + KST);
  const md = (at.getUTCMonth() + 1) * 100 + at.getUTCDate();
  return md >= 1010 && md <= 1130;
}
