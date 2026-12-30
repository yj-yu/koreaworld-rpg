// When families come to the graves: Seollal, Hansik and Chuseok. Then nearly every vase has fresh flowers, in between a few, and pale ones.
//   Seollal and Chuseok: the table of public/lib/kr-holidays.js. Hansik is the 105th day after the winter solstice, 5 or 6 April.
//   ESTIMATED: from how many days before a feast families come, how long flowers last, and the shares.
import { LUNAR } from '../../lib/kr-holidays.js';
import { date } from '../roadside/calendar.js';

const BEFORE = 12;
const AFTER = 9;
const HANSIK = date(4, 5);
const [FEAST, BETWEEN] = [.9, .3];
const YEAR = 365;

const dayOf = md => date(+md.slice(0, 2), +md.slice(2));

/** The three days of a year, counted as env.day does. A year the table does not know gets the middle of all years it knows */
export function feasts(year) {
  const known = LUNAR[year];
  const middle = i => {
    const all = Object.values(LUNAR).map(d => dayOf(d[i])).sort((a, b) => a - b);
    return all[all.length >> 1];
  };
  return [known ? dayOf(known[0]) : middle(0), HANSIK, known ? dayOf(known[1]) : middle(1)];
}

/** Share of the vases with flowers: { share, fresh } */
export function visits(day, year) {
  const near = feasts(year).some(f => {
    const d = (day - f + YEAR * 1.5) % YEAR - YEAR / 2;
    return d >= -BEFORE && d <= AFTER;
  });
  return near ? { share: FEAST, fresh: true } : { share: BETWEEN, fresh: false };
}

/** The year in Korea; a test sets env.year */
export const yearOf = (env, now = Date.now()) => env.year ?? new Date(now + 324e5).getUTCFullYear();
