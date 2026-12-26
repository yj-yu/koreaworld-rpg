// The last night of the year and the first sunrise at the capes of the east coast: what every one of them has. Pure.
import { newYear } from './when.js';

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How much of the crowd is there, 0 to 1. rise: hour of the sunrise. On other days a few come for the sunrise and some walk about by day (estimates) */
export function share(day, rise, { night = 0 } = {}) {
  const h = day.h, ny = newYear(day);
  if (ny === 'eve') return .06 + (night - .06) * smooth(20.5, 23.6, h);
  if (ny === 'day') return h < rise ? Math.max(night * (1 - smooth(.4, 1.6, h)), .1 + .9 * smooth(4.5, rise - .2, h)) : 1 - .85 * smooth(rise + .4, rise + 2, h);
  const dawn = .22 * Math.max(0, 1 - Math.abs(h - rise) / .8); return Math.max(dawn, h > 9 && h < 17.5 ? .16 : 0);
}
/** What the crowd does. left: real seconds to midnight or null, since: real seconds after it, up: minutes after the sunrise on the clock (below 0: before it) */
export function mood(day, { left = null, since = null, up = null }, out) {
  out.cheer = out.hop = out.clap = out.film = 0;
  if (since !== null && since < 16) { out.cheer = 1 - since / 16; out.hop = out.cheer; } else if (left !== null && left < 10) { out.cheer = .35; }
  if (up !== null && up > -9 && up < 14) { out.film = up < 0 ? .35 : .6; if (up >= 0 && up < 4) { out.cheer = 1 - up / 5; out.hop = newYear(day) ? .7 : 0; } }
  return out;
}
/** Seconds to midnight at this speed of the clock, or null while it is not close */
export function toMidnight(day, rate) { if (newYear(day) !== 'eve') return null; const s = (24 - day.h) / rate; return s < 40 ? s : null; }
export const COUNT = ['', '하나!', '둘!', '셋!', '넷!', '다섯!', '여섯!', '일곱!', '여덟!', '아홉!', '열!'];
/** The word that is due while the seconds run down, once each */
export function createCount() { let last = 99; return s => { if (s === null || s > 10) { last = 99; return ''; } const n = Math.ceil(s); if (n >= last || n < 1) return ''; last = n; return COUNT[n]; }; }
