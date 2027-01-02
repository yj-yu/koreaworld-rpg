// When a literature house is open: hours by season, the weekly day of rest, New Year, the great holidays and the day after a public holiday. Pure rules on its row.
import { feast, holiday, seasonHours, weekRest } from '../walkin/hours.js';
import { dateOf } from '../visit/east/when.js';

/** rest: { off: 'newyear', 'feast' (the day itself), 'feasts' (with the days off round it); moves: Monday off moves on from a holiday; after: shut on the day after a public holiday } */
export function restsOn({ rest }, day) {
  const { off } = rest;
  if (off.includes('newyear') && day.md === '0101') return true;
  if (off.includes('feasts') ? feast(day, true) : off.includes('feast') && feast(day)) return true;
  if (rest.after && holiday(dateOf(day.n - 1)) && !holiday(day)) return true;
  return weekRest({ week: 1, moves: rest.moves }, day);
}
/** [opens, closes] of a day */
export const hoursOn = ({ hours }, day) => seasonHours(hours, day).slice(2);
/** 'open' or why not: 'rest', 'early', 'late' (no more entry), 'shut' */
export function stateOf(h, day) {
  if (restsOn(h, day)) return 'rest';
  const [a, b] = hoursOn(h, day);
  return day.h < a ? 'early' : day.h >= b ? 'shut' : day.h >= b - h.last ? 'late' : 'open';
}
