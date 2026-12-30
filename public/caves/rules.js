// When a cave is open: hours by season, days of rest and what moves them (holidays, market days), heavy rain. Pure rules on the row of a cave.
import { yearHolidays } from '../lib/kr-holidays.js';
import { dateOf } from '../visit/east/when.js';

/** The row of hours of a day: [first MMDD, last MMDD, opens, closes]; a winter row runs over the end of the year */
export function hoursOn(cave, { md }) {
  const n = +md;
  return cave.hours.find(([from, to]) => (from <= to ? n >= from && n <= to : n >= from || n <= to)) || null;
}

const holiday = day => yearHolidays(day.y).get(`${day.y}-${day.md.slice(0, 2)}-${day.md.slice(2)}`) || null;
const red = day => day.dow === 0 || day.dow === 6 || !!holiday(day);
const feast = day => { const h = holiday(day); return !!h && /설날|추석/.test(h.name) && !/연휴|대체/.test(h.name); };

/** A day on which the rule alone would close the cave, before anything moves it */
function ruled({ week, nth, date }, day) {
  if (date) return day.d === date;
  return day.dow === week && (!nth || Math.ceil(day.d / 7) === nth);
}
/** What moves a day of rest: a weekend counts only for rests by date */
const moved = (rest, day) => (rest.market?.includes(day.d % 10) || (rest.date ? red(day) : !!holiday(day)));

/** rest: { week: weekday, nth: week of the month } or { date }, shift: 'day' (the next day), 'weekday' or 'holiday' (the next working day), market: last digits */
export function restsOn(cave, day) {
  const { rest } = cave;
  if (!rest) return false;
  if (rest.feast && feast(day)) return true;
  if (!rest.shift) return ruled(rest, day);
  if (ruled(rest, day)) return !moved(rest, day);
  for (let back = 1; back < 8; back++) {
    const from = dateOf(day.n - back);
    if (!ruled(rest, from)) continue;
    if (!moved(rest, from)) return false;
    if (rest.shift === 'day') return back === 1;
    for (let n = from.n + 1; n < day.n; n++) if (!red(dateOf(n))) return false; // it was made up for on an earlier working day
    return !red(day);
  }
  return false;
}

/** weather: { storm } -> 'open' or why not: 'flood', 'rest', 'early', 'late' (no more entry), 'shut' */
export function stateOf(cave, day, { storm = false } = {}) {
  if (restsOn(cave, day)) return 'rest';
  if (cave.flood && storm) return 'flood';
  const row = hoursOn(cave, day);
  if (!row || day.h < row[2]) return 'early';
  if (day.h >= row[3]) return 'shut';
  return day.h >= row[3] - (cave.last || 0) ? 'late' : 'open';
}

/** Bats sleep in winter where the sources tell of it; sleep: [first month, last month] */
export const asleep = (cave, { m }) => !!cave.sleep && (m >= cave.sleep[0] || m <= cave.sleep[1]);
