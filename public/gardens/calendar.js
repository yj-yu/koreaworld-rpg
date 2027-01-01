// Opening hours of the gardens and zoos. Pure rules, tested by tests/gardens-places.mjs. A moment is that of public/retreats/calendar.js.
// The words of `closed` in data/gardens/*.csv:
//   mon, tue   shut on that weekday, open when it is a public holiday       mon+, tue+  shut on the next day instead when it is a public holiday
//   mon1       only the first Monday of the month                           monlast     only the last Monday of the month
//   newyear    1 January        festival  the days of Seollal and Chuseok   sunwinter   Sundays of December, January and February
import { holidayOf } from '../lib/kr-holidays.js';

const DAY = 864e5;
const WEEKDAY = { mon: 1, tue: 2 };
const FEAST = /설날|추석/;
const between = (m, [a, b]) => (a <= b ? m >= a && m <= b : m >= a || m <= b);
const daysIn = t => new Date(Date.UTC(new Date(t.now + 324e5).getUTCFullYear(), t.month, 0)).getUTCDate();

const RULES = {
  newyear: t => t.month === 1 && t.date === 1,
  festival: t => FEAST.test(holidayOf(t.now)?.name || ''),
  sunwinter: t => t.weekday === 0 && (t.month === 12 || t.month < 3),
  mon1: t => t.weekday === 1 && t.date <= 7,
  monlast: t => t.weekday === 1 && t.date > daysIn(t) - 7,
};
for (const [word, day] of Object.entries(WEEKDAY)) {
  RULES[word] = t => t.weekday === day && !holidayOf(t.now);
  RULES[word + '+'] = t => RULES[word](t) || t.weekday === day + 1 && !!holidayOf(t.now - DAY) && !holidayOf(t.now);
}
export const WORDS = Object.keys(RULES);

export const shut = (place, t) => place.closed.some(word => RULES[word](t));

/** [from, to] in hours today, or null where no source says */
export const hoursToday = (place, t) => (between(t.month, place.winter) ? place.cold : place.hours);

/** Where the hours are not known, 9 to 17 h are taken, and the board does not say so */
export function isOpen(place, t) {
  const [from, to] = hoursToday(place, t) || [9, 17];
  return !shut(place, t) && t.hour >= from && t.hour < to;
}

/** 8.5 -> 08:30 */
export const clock = h => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`;

/** What the board says of today */
export function hoursLine(place, t) {
  const hours = hoursToday(place, t);
  if (shut(place, t)) return '오늘은 쉽니다';
  if (!hours) return '';
  return hours[1] - hours[0] >= 24 ? '상시 개방' : `${clock(hours[0])} ~ ${clock(hours[1])}`;
}
