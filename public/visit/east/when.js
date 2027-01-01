// Which day and hour it is at a sight, and which show is on. Pure: no page, no THREE.
//   The game keeps the real Korean date but a clock of its own (ui/menu.js: an hour in 90 s; together with others it runs as in Korea).
//   A night that is played on the afternoon of 31 December therefore has to reach the first of January by itself: day() counts it on.
import { sunTimes } from '../../journey/sun-core.js';

const DAY = 864e5;
/** { y, m, d, dow (0 Sunday), md: 'MMDD' } of a day number since 1970 */
export function dateOf(n) {
  const t = new Date(n * DAY), y = t.getUTCFullYear(), m = t.getUTCMonth() + 1, d = t.getUTCDate();
  return { n, y, m, d, dow: t.getUTCDay(), md: String(m).padStart(2, '0') + String(d).padStart(2, '0') };
}
export const dayNumber = (y, m, d) => Date.UTC(y, m - 1, d) / DAY;

/** step(hour of the game clock, real time in ms) -> date at the sight, with h. Midnight on the clock turns the page, noon on it goes back to the real day */
export function createDay() {
  let last = null, turned = 0, date = null;
  return {
    step(h, now) {
      const kst = now + 324e5, real = (kst % DAY) / 36e5;
      if (last === null) turned = h < 7 && real >= 12 ? 1 : 0;          // joined in the small hours of a night that began today
      else if (last > 18 && h < 12) turned = real >= 12 ? 1 : 0;
      else if (h >= 12) turned = 0;
      last = h;
      const n = Math.floor(kst / DAY) + turned; if (date?.n !== n) date = dateOf(n);
      date.h = h; return date;
    },
  };
}

/** sunrise and sunset in hours of the clock in Korea */
export function sunAt(lat, lon, day) { const t = sunTimes(lat, lon, day.y, day.m, day.d); return { rise: t.rise / 60, set: t.set / 60 }; }

/** where the sun stands: { az: degrees from north by east, alt: degrees over the horizon } (NOAA, without refraction) */
export function sunPlace(lat, lon, day) {
  const D = Math.PI / 180, N = day.n - dayNumber(day.y, 1, 1) + 1, g = 2 * Math.PI / 365 * (N - 1 + (day.h - 12) / 24);
  const eot = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
  const dec = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
  const ha = ((day.h * 60 + eot + 4 * lon - 540) / 4 - 180) * D, up = Math.sin(lat * D) * Math.sin(dec) + Math.cos(lat * D) * Math.cos(dec) * Math.cos(ha);
  const az = Math.atan2(-Math.cos(dec) * Math.sin(ha), Math.sin(dec) * Math.cos(lat * D) - Math.cos(dec) * Math.sin(lat * D) * Math.cos(ha));
  return { az: (az / D + 360) % 360, alt: Math.asin(up) / D };
}

/** Is the night of 31 December or the morning after it: 'eve' until midnight, 'day' until 10, else '' */
export const newYear = day => (day.md === '1231' && day.h >= 18 ? 'eve' : day.md === '0101' && day.h < 10 ? 'day' : '');

/** The first of `rows` that is on now. A row: { id, from, to (hours), on(day): is it held on this day } */
export function program(rows, day) { return rows.find(r => day.h >= r.from && day.h < r.to && r.on(day)) || null; }
/** the next row to come within a year: { in: days from now, row, date } */
export function nextOf(rows, day) {
  for (let i = 0; i < 400; i++) {
    const at = { ...dateOf(day.n + i), h: 0 };
    let best = null;
    for (const r of rows) if ((i || r.from > day.h) && r.on({ ...at, h: r.from }) && (!best || r.from < best.from)) best = r;
    if (best) return { in: i, row: best, date: at };
  }
  return null;
}

/** A show runs in real seconds from the moment its hour comes on the clock, so that the quick clock does not cut it short.
 *  seconds: how long one showing takes. When the hour is still on after it, it is shown once more. */
export function createShow() {
  const s = {
    row: null, key: '', t: 0, turn: 0,
    step(dt, row, day, seconds) {
      const key = row ? row.id + ':' + day.n : '';
      if (row && key !== s.key && (!s.row || s.row.id !== row.id)) { s.row = row; s.key = key; s.t = 0; s.turn = 0; return 'begin'; }
      if (!s.row) return '';
      s.t += dt;
      if (s.t < seconds(s.row)) return '';
      if (row && key === s.key) { s.t = 0; s.turn++; return 'again'; }
      s.row = null; if (!row) s.key = ''; return 'end';
    },
  };
  return s;
}

export const clock = h => { const m = Math.round(h * 60); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
