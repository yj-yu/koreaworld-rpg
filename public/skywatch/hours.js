// When an observatory lets visitors in: the months, hours and closing days of data/skywatch/sites.json. A public holiday follows public/lib/kr-holidays.js.
import { holidayOf } from '../lib/kr-holidays.js';

const DAY = 864e5;
const FEAST = /(^|, )(설날|추석)/; // with the days before and after
const FEAST_DAY = /(^|, )(설날|추석)(,|$)/;
const inMonths = (m, from, to) => (from <= to ? m >= from && m <= to : m >= from || m <= to);
/** t: ms of a moment -> its Korean calendar day */
const dayOf = t => { const k = new Date(t + 9 * 36e5); return { m: k.getUTCMonth() + 1, d: k.getUTCDate(), wd: k.getUTCDay(), h: k.getUTCHours() + k.getUTCMinutes() / 60 }; };
const nameOf = t => holidayOf(t)?.name || '';

/** Whether the house stays shut all day */
export function rests(site, t) {
  const has = k => site.closed.includes(k);
  const { m, d, wd } = dayOf(t);
  if (has('new') && m === 1 && d === 1) return true;
  const name = nameOf(t);
  if (has('lunar3') && FEAST.test(name) || has('lunar') && FEAST_DAY.test(name)) return true;
  if (has('mon')) {
    const moved = has('next') || has('open');
    if (wd === 1 && !(moved && name)) return true;
    // the day of rest moves on to the first day that is no holiday
    if (has('next') && wd > 1 && !name) {
      let back = 1;
      while (back < wd && nameOf(t - back * DAY)) back++;
      if (back === wd) return true;
    }
  }
  return has('after') && !name && wd > 0 && wd < 6 && !!nameOf(t - DAY);
}

/** [opens, closes] on that day, or null */
export function span(site, t) {
  const { m } = dayOf(t);
  const row = site.hours?.find(([from, to]) => inMonths(m, from, to));
  return row && !rests(site, t) ? [row[2], row[3]] : null;
}
/** 'rest', 'early', 'late' or '' when visitors may come in. Visits by appointment only have no hours: 'booked' */
export function shut(site, t) {
  if (!site.hours) return 'booked';
  const s = span(site, t);
  if (!s) return 'rest';
  const { h } = dayOf(t);
  return h < s[0] ? 'early' : h >= s[1] ? 'late' : '';
}
