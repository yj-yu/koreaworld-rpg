// When a line runs: the months, days and hours of data/cableways/*.json, the days it rests and the weather that stops it. Pure.
// Public holidays run by the hours of their weekday and lunar New Year is not told apart (simplified).

const inMonths = (m, from, to) => (from <= to ? m >= from && m <= to : m >= from || m <= to);
/** [opens, closes] on a day { m, dow } */
export function span(line, day) {
  const row = line.hours.find(([from, to, days]) => inMonths(day.m, from, to) && days.includes(day.dow));
  return row ? [row[3], row[4]] : null;
}
/** a weekly day of rest, or the first and third of a weekday in the month */
export function rests(line, day) {
  const c = line.closed; if (!c || day.dow !== c.dow) return false;
  return !c.weeks || c.weeks.includes(Math.ceil(day.d / 7));
}
/** why nobody can start now: 'rest', 'early', 'late', 'wind', 'bolt', or '' when the line runs. Lines stop by themselves at 15 m/s of wind */
export function stopped(line, day, weather, flash = 0) {
  if (rests(line, day)) return 'rest';
  const s = span(line, day); if (!s) return 'rest';
  if (day.h < s[0]) return 'early'; if (day.h >= s[1]) return 'late';
  return weather === 'wind' ? 'wind' : flash > 0 ? 'bolt' : '';
}
/** 9.5 -> '09:30' */
export const clockText = h => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`;
