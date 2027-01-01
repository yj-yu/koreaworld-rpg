// The year and the day on a beach. Pure: everything follows from a moment in Korea, the opening days of the beach and the weather.
// Sources
//   opening days and hours: data/beaches/beaches.json, read by the rules of public/beach/season.js, with its switch for summer and winter
// ESTIMATED: how full a beach is by hour, weekday and weather; sand traps stand from November to April; when gulls, walkers with a metal detector and people waiting for the sun are about.
import { hoursOf, isOpen, monthNow } from '../beach/season.js';
import { lifeWeekday } from '../lib/kr-holidays.js';
import { sunTimes } from '../lib/sun-times.js';

const KST = 324e5;
const HOUR = 36e5;
const DAY_MS = 864e5;
const { max, min } = Math;

/** The parts of a moment in Korea: { ms, md (month * 100 + day), month, hour (with fraction), weekend } */
export function clock(ms) {
  const t = new Date(ms + KST);
  const weekday = lifeWeekday(ms);
  return { ms, month: monthNow(ms), md: (t.getUTCMonth() + 1) * 100 + t.getUTCDate(), hour: (ms + KST) % DAY_MS / HOUR, weekend: weekday === 0 || weekday === 6 };
}

const within = (md, a, b) => md >= a && md <= b;
const BUILD_UP = 30; // days
const TRAPS = [1101, 430];

/**
 * What a beach is like: phase 'summer' (open season) or 'rest'; swim: lifeguards are on duty and the water is open, parasols and tubes are let;
 * closing: hours until the water closes, or null; night: it is dark
 */
export function stateOf(b, t, sun) {
  const { season } = b;
  const summer = isOpen(season, t.ms);
  const [from, to] = summer ? hoursOf(season, t.ms) : [0, 0];
  const swim = summer && t.hour >= from && t.hour < to;
  return {
    phase: summer ? 'summer' : 'rest',
    swim,
    from,
    to,
    closing: swim ? to - t.hour : null,
    night: t.hour < sun.rise - .5 || t.hour > sun.set + .5,
    traps: t.md >= TRAPS[0] || t.md <= TRAPS[1],
    // towers and platforms lie stacked at the back of the beach until a month before it opens
    stored: !!season && !summer && !isOpen(season, t.ms + BUILD_UP * DAY_MS),
  };
}

/** Sunrise and sunset in hours of Korea */
export function sunOf(lat, lon, ms) {
  const s = sunTimes(lat, lon, ms);
  return { rise: s.rise, set: s.set };
}

// Share of the places that are taken, by hour from 6 to 21 on a fair Saturday in the first days of August
const DAY = [.02, .03, .05, .12, .25, .42, .6, .78, .95, 1, .96, .8, .55, .4, .34, .26];
const byHour = h => {
  const i = max(0, min(DAY.length - 1, h - 6));
  const k = Math.floor(i);
  return DAY[k] + ((DAY[k + 1] ?? DAY[k]) - DAY[k]) * (i - k);
};
const SKY = { clear: 1, haze: .6, wind: .45, rain: .08, snow: .3, storm: 0 }; // by mode of app-ext/weather.js

/** Share of the places on the sand and in the water that people have taken. weather: mode of the game's weather */
export function crowd(b, t, state, weather) {
  if (t.hour < 6 || t.hour >= 22) return { sand: 0, water: 0 };
  const sky = SKY[weather] ?? 1;
  if (state.phase === 'summer') {
    const peak = within(t.md, 718, 817) ? 1 : .55;
    const sand = byHour(t.hour) * peak * (t.weekend ? 1 : .6) * sky;
    return { sand, water: state.swim ? sand : 0 };
  }
  // outside the season a few sit on the sand on fair afternoons, more when it is warm
  const warm = [.03, .04, .07, .12, .2, .28, .4, .4, .25, .14, .07, .03][t.month - 1];
  return { sand: byHour(t.hour) * warm * (t.weekend ? 1 : .5) * sky, water: 0 };
}

/** People who wait for the sun on the east coast: 0 to 1. The first of January is the fullest day */
export function dawn(t, sun, east, weather) {
  if (!east || ['rain', 'snow', 'storm'].includes(weather)) return 0;
  const left = sun.rise - t.hour;
  if (left > .75 || left < -.25) return 0;
  return t.md === 101 ? 1 : t.weekend ? .4 : .15;
}

/** Somebody with a metal detector walks the sand in the morning after the season and on quiet days all winter */
export const searching = (t, state, weather, draw) => state.phase === 'rest' && t.hour > 7 && t.hour < 11 && SKY[weather] > .5 && draw < (t.md > 817 && t.md < 1015 ? .7 : .25);

/** Hours with surfers in the water: daylight */
export const surfing = (t, sun) => t.hour > sun.rise - .3 && t.hour < sun.set + .1;
