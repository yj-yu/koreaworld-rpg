// When a bridge is open: its hours by month and its weekday of rest from the tables, and the weather. The sources only say that the bridges close in strong
// wind, heavy rain, snow or ice; the limit of 12 m/s here is an estimate. No bridge is closed for rain alone unless it pours.
export const GALE = 12;

/** The row of hours for a month: [first month, last month, opens, closes]; a winter row runs over the end of the year */
export const hoursOf = (b, m) => b.hours?.find(([from, to]) => (from <= to ? m >= from && m <= to : m >= from || m <= to)) || null;

/** Day of rest: b.shut is a weekday (0 Sunday), b.nth the weeks of the month it holds for */
export const restsOn = (b, { d, dow }) => b.shut === dow && (!b.nth || b.nth.includes(Math.ceil(d / 7)));

/** weather: { wind m/s, snow, storm } -> 'open', or why not: 'wind', 'snow', 'rest', 'early', 'late' */
export function stateOf(b, day, weather) {
  if (weather.storm || weather.wind >= GALE) return 'wind';
  if (weather.snow) return 'snow';
  if (restsOn(b, day)) return 'rest';
  const row = hoursOf(b, day.m);
  return !row ? 'open' : day.h < row[2] ? 'early' : day.h >= row[3] ? 'late' : 'open';
}

/** What a ticket costs today, 0 where or when the bridge is free */
export const feeOf = (b, { dow }) => (b.fee && (!b.feeDays || b.feeDays.includes(dow)) ? b.fee : 0);

/** Lights: from dusk until the hour in the table, else until 22 h */
export const litAt = (b, h, sun) => !!b.night && h > sun.set && h < (b.lit || 22);
