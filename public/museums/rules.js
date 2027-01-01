// When a museum is open: hours, Saturday nights, the weekly day of rest that a holiday moves on, single days of rest. Pure rules on the row of a museum.
import { yearHolidays } from '../lib/kr-holidays.js';
import { dateOf } from '../visit/east/when.js';

const holiday = day => yearHolidays(day.y).get(`${day.y}-${day.md.slice(0, 2)}-${day.md.slice(2)}`) || null;
const red = day => day.dow === 0 || day.dow === 6 || !!holiday(day);
const feast = day => { const h = holiday(day); return !!h && /설날|추석/.test(h.name) && !/연휴|대체/.test(h.name); };

/** rest: { week: weekday, moves: a holiday on it moves the rest to the next working day } or { nth: { months, n, week } } */
export function restsOn({ rest }, day) {
  if (day.md === '0101' || feast(day)) return true;
  if (rest.nth) return rest.nth.months.includes(day.m) && day.dow === rest.nth.week && Math.ceil(day.d / 7) === rest.nth.n;
  if (!rest.week) return false;
  if (day.dow === rest.week) return !rest.moves || !holiday(day);
  if (!rest.moves || red(day)) return false;
  for (let n = day.n - 1; n > day.n - 8; n--) { // back over the holidays before this working day
    const d = dateOf(n);
    if (!red(d)) return false;
    if (d.dow === rest.week) return !!holiday(d);
  }
  return false;
}
/** [opens, closes] of a day; night: { dow, from, to (months), until } */
export function hoursOn({ hours, night, evenings }, { dow, m }) {
  if (evenings?.includes(dow)) return [hours[0], 21];
  return [hours[0], night && dow === night.dow && m >= night.from && m <= night.to ? night.until : hours[1]];
}
/** 'open' or why not: 'rest', 'early', 'late' (no more entry), 'shut' */
export function stateOf(m, day) {
  if (restsOn(m, day)) return 'rest';
  const [a, b] = hoursOn(m, day);
  return day.h < a ? 'early' : day.h >= b ? 'shut' : day.h >= b - m.last ? 'late' : 'open';
}
