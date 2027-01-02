// When a museum is open: hours, Saturday nights, the weekly day of rest that a holiday moves on, single days of rest. Pure rules on the row of a museum.
import { feast, weekRest } from '../walkin/hours.js';

/** rest: a weekly one as in weekRest() or { nth: { months, n, week } } */
export function restsOn({ rest }, day) {
  if (day.md === '0101' || feast(day)) return true;
  if (rest.nth) return rest.nth.months.includes(day.m) && day.dow === rest.nth.week && Math.ceil(day.d / 7) === rest.nth.n;
  return !!rest.week && weekRest(rest, day);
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
