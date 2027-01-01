// What the opening hours of public houses have in common: holidays, the weekly day of rest and what moves it, hours by season. Pure rules; day: dateOf() with h.
import { yearHolidays } from '../lib/kr-holidays.js';
import { dateOf } from '../visit/east/when.js';

export const holiday = day => yearHolidays(day.y).get(`${day.y}-${day.md.slice(0, 2)}-${day.md.slice(2)}`) || null;
export const red = day => day.dow === 0 || day.dow === 6 || !!holiday(day);
/** the day of Seollal or Chuseok itself, or with the days off round it */
export const feast = (day, round = false) => { const h = holiday(day); return !!h && /설날|추석/.test(h.name) && !/대체/.test(h.name) && (round || !/연휴/.test(h.name)); };

/** rest: { week: weekday, moves: a holiday on it moves the rest to the next working day } */
export function weekRest(rest, day) {
  if (day.dow === rest.week) return !rest.moves || !holiday(day);
  if (!rest.moves || red(day)) return false;
  for (let n = day.n - 1; n > day.n - 8; n--) { // back over the holidays before this working day
    const d = dateOf(n);
    if (!red(d)) return false;
    if (d.dow === rest.week) return !!holiday(d);
  }
  return false;
}

/** The row of hours of a day: [first MMDD, last MMDD, opens, closes]; a winter row runs over the end of the year */
export function seasonHours(rows, { md }) {
  const n = +md;
  return rows.find(([from, to]) => (from <= to ? n >= from && n <= to : n >= from || n <= to)) || null;
}
/** 9.5 -> '9:30' */
export const clock = h => `${Math.floor(h)}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`;
export const DOW = ['일', '월', '화', '수', '목', '금', '토'];
