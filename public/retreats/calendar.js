// When a retreat is open and who is there: by date, weekday, hour and rain. Pure rules, tested by tests/retreats-calendar.mjs.
// Sources
//   National recreational forests: open 9 to 18 h for a day, camping from 14 h, out by 11 h, closed on Tuesday except in July and August and when Tuesday or
//   Wednesday is a public holiday, admission 1,000 won, free from December to March (Korea Tourism Organization, tour spots 125413 and 126677;
//   ardentnews.co.kr 19920 and 20645, 2026-09 and 2026-10)
//   One stay lasts 1.5 nights on average, 55 % sleep in a tent, 34 % in a camper or caravan (Korea Tourism Organization, camping survey for 2022)
//   Foot baths: data/retreats/springs.csv
// ESTIMATED: shares of taken pitches by month, weekday and rain, hours of arrival, quiet hours from 22 to 7 h.
import { holidayOf, isRestDay } from '../lib/kr-holidays.js';
import { isDark } from '../countryside/stream/calendar.js';

const HOUR = 36e5;
const [MONDAY, TUESDAY] = [1, 2];
const FREE = new Set([12, 1, 2, 3]);
const BUSY = new Set([7, 8]);

/** What the rules ask for, from a moment in ms. A day off counts as a day of the weekend, the evening before one as a Friday */
export function momentOf(now, { hour, rain = false } = {}) {
  const local = new Date(now + 9 * HOUR);
  const h = hour ?? local.getUTCHours() + local.getUTCMinutes() / 60;
  const start = Date.UTC(local.getUTCFullYear(), 0, 1);
  const day = Math.floor((local - start) / (24 * HOUR));
  const off = isRestDay(now);
  const next = isRestDay(now + 24 * HOUR);
  return { now, hour: h, day, month: local.getUTCMonth() + 1, date: local.getUTCDate(), weekday: local.getUTCDay(), off, eve: next && !off, last: off && !next, rain, dark: isDark(day, h) };
}

/** Whether a national forest is shut today */
export function shut(t) {
  if (t.weekday !== TUESDAY || BUSY.has(t.month)) return false;
  return !holidayOf(t.now) && !holidayOf(t.now + 24 * HOUR);
}

/** Admission of an adult today in won, or null where nobody says */
export const feeToday = (place, t) => (place.national && FREE.has(t.month) ? 0 : place.fee ?? null);
export const boothOpen = (place, t) => t.hour >= 9 && t.hour < 18 && !(place.national && shut(t));

const TAKEN = [.25, .25, .35, .6, .85, .8, .95, 1, .85, 1, .6, .3]; // of the pitches on a Saturday night, by month
// Summer holidays keep their dates in leap years. Day of year still drives daylight.
const isHolidays = t => (t.month === 7 && t.date >= 20) || (t.month === 8 && t.date <= 20);
const between = (m, [a, b]) => (a <= b ? m >= a && m <= b : m >= a || m <= b);

/** Share of the pitches taken in the night that begins today */
export function share(t, months = [1, 12]) {
  if (!between(t.month, months)) return 0;
  const full = TAKEN[t.month - 1] * (t.rain ? .6 : 1);
  if (t.eve) return full * .75;
  if (t.off && !t.last) return full;
  return full * (isHolidays(t) ? .7 : .15);
}

const back = t => momentOf(t.now - 24 * HOUR, { hour: 20, rain: t.rain });

/** Whether a pitch is taken. draw: how soon it goes, late: when its guests come and leave, both from 0 to 1 and fixed for the pitch */
export function taken(t, draw, late, months) {
  const gone = t.last || !t.off ? 9 + 2.4 * late : 24; // on the last day off the tents come down before noon
  // After checkout no pitch needs the previous day's holiday calendar.
  if (t.hour < gone && draw < share(back(t), months)) return true;
  const arrival = t.eve ? 15 + 6.5 * late : 14 + 3 * late; // straight from work on a Friday
  return draw < share(t, months) && t.hour >= arrival;
}

/** What the guests of a pitch are at */
export function doing(t) {
  if (t.hour >= 22 || t.hour < 7) return 'sleep';
  if (t.hour >= 18 || t.dark) return 'fire';
  if (t.hour < 9.5) return 'morning';
  return 'day';
}

/** The nights are cold enough for a stove with a flue */
export const heated = (t, celsius) => (Number.isFinite(celsius) ? celsius < 9 : t.month > 10 || t.month < 4);

const FESTIVE = /설날|추석|신정/;
/** Whether a foot bath runs now. hours unknown: 10 to 17 h is taken, and the board does not say so */
export function bathOpen(p, t) {
  if (p.months && !between(t.month, p.months)) return false;
  const [from, to] = p.hours || [10, 17];
  if (t.hour < from || t.hour >= to) return false;
  if (p.closed.includes('mon') && t.weekday === MONDAY || p.closed.includes('tue') && t.weekday === TUESDAY) return false;
  return !(p.closed.includes('holiday') && FESTIVE.test(holidayOf(t.now)?.name || ''));
}
