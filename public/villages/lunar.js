// Lunar dates for the rites of the villages. The calendar comes with the browser (Intl, calendar "dangi"); without it no day is a feast.
const DAY = 864e5;
const KST = 9 * 36e5;
let format;
let last = [NaN, null];

/** { m, d } of the Korean lunar calendar for the Korean day of t, in a leap month m is 0. null where the browser does not know the calendar */
export function lunarDate(t) {
  const day = Math.floor((t + KST) / DAY);
  if (last[0] === day) return last[1];
  if (format === undefined) {
    format = new Intl.DateTimeFormat('en-u-ca-dangi', { month: 'numeric', day: 'numeric', timeZone: 'Asia/Seoul' });
    if (format.resolvedOptions().calendar !== 'dangi') format = null;
  }
  let date = null;
  if (format) {
    const part = Object.fromEntries(format.formatToParts(t).map(p => [p.type, p.value]));
    date = { m: /^\d+$/.test(part.month) ? +part.month : 0, d: +part.day };
  }
  last = [day, date];
  return date;
}

/** Days since the last [month, day] of the lunar calendar, looking back `most` days and one day ahead (-1: it is tomorrow). null: longer ago */
export function daysSince([m, d], t, most) {
  for (let k = -1; k <= most; k++) {
    const q = lunarDate(t - k * DAY);
    if (q && q.m === m && q.d === d) return k;
  }
  return null;
}
