// When people are at the water and what the plants look like: by day of the year, weekday and hour in Korea. Pure, no three.js.
// Sources
//   lifeguards at streams and valleys from 1 June to 31 August, 9 to 18 h (Ministry of the Interior and Safety, khan.co.kr/article/202605311200011)
//   park golf courses closed in March and April for the turf: Gyeongju (kbmaeil.com/article/202403050386540), Jeju (newsis.com/view/NISX20260321_0003558119)
//   crucian carp spawn from the middle of March in the south to the middle of April in the centre, the best weeks for anglers (seoul.co.kr/news/2005/03/31/20050331058001)
// ESTIMATED: all shares, the hours and months of anglers, campers and bathers, sunrise and sunset to a quarter of an hour, the dates of the plants.
import { lifeWeekday } from '../../lib/kr-holidays.js';
import { mix } from '../../nature/kit.js';

const STARTS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
const on = (month, day) => STARTS[month - 1] + day - 1;
const during = (day, from, to) => day >= from && day <= to;

const FRIDAY = 5;
const SATURDAY = 6;
const SUNDAY = 0;

/** What the rules below ask for. A public holiday counts as a day of the weekend, the evening before it as a Friday. env.weekday (0: Sunday) is only there in tests */
export function timeOf(env, now = env.dayMs ?? Date.now()) {
  const { day, hour } = env;
  return { day, hour, weekday: env.weekday ?? lifeWeekday(now), dark: isDark(day, hour) };
}

/** Between dusk and dawn: the longest day of Korea has 14.7 hours of light, the shortest 9.6 */
export function isDark(day, hour) {
  const half = 6.1 + 1.28 * Math.cos((day - on(6, 21)) / 365 * 2 * Math.PI);
  return Math.abs(hour - 12.5) > half + .4;
}

export const isWeekend = ({ weekday }) => weekday === SATURDAY || weekday === SUNDAY;

/** draw: a fixed number from 0 to 1 for the place. South of latitude 36 the season opens two weeks earlier */
export function anglers(t, draw, south = false) {
  if (!during(t.day, on(3, south ? 1 : 15), on(11, 25))) return '';
  if (t.dark) {
    const long = t.weekday === FRIDAY && t.hour > 12 || t.weekday === SATURDAY || t.weekday === SUNDAY && t.hour < 12;
    return draw < (long ? .5 : .12) ? 'night' : '';
  }
  return draw < (isWeekend(t) ? .85 : .35) ? 'day' : '';
}

/** Lifeguard: 'duty', 'off' (the parasol stands folded) or '' out of season */
export function guard({ day, hour }) {
  if (!during(day, on(6, 1), on(8, 31))) return '';
  return hour >= 9 && hour < 18 ? 'duty' : 'off';
}

/** Share of the places on the bank that bathers have taken, 0 to 1 */
export function bathers(t) {
  if (t.hour < 10 || t.hour >= 18 || !during(t.day, on(6, 20), on(8, 31))) return 0;
  const peak = during(t.day, on(7, 20), on(8, 17));
  if (isWeekend(t)) return peak ? 1 : .6;
  return peak ? .6 : .2;
}

/** Campers come on Friday evening and leave on Sunday after lunch, in the summer holidays on any day */
export function campers(t, draw) {
  if (!during(t.day, on(4, 5), on(11, 5))) return false;
  const stay = t.weekday === FRIDAY && t.hour >= 18 || t.weekday === SATURDAY || t.weekday === SUNDAY && t.hour < 14;
  if (stay) return draw < .8;
  return during(t.day, on(7, 20), on(8, 20)) && draw < .45;
}

/** Whether the turf rests: nobody plays, the flags are taken in */
export const turfRests = day => during(day, on(3, 1), on(4, 30));

/** Lawn of Korean grass: green from May to October, straw in winter */
export function lawn(day) {
  const green = Math.min(1, Math.max(0, Math.min((day - on(4, 10)) / 30, (on(11, 15) - day) / 30)));
  return mix([.68, .61, .38], [.4, .56, .25], green);
}

/** Reeds and silver grass: height as a share, colour of the leaves, plume 0 to 1. The old stems are pushed over by the new ones in April */
export function reedState(day) {
  const plume = day >= on(9, 10) ? Math.min(1, (day - on(9, 10)) / 25) : Math.max(0, 1 - day / on(3, 31));
  if (during(day, on(4, 1), on(9, 9))) {
    const grown = Math.min(1, (day - on(4, 1)) / 90);
    return { tall: .35 + .65 * grown, leaf: [.33, .47, .19], plume: 0 };
  }
  const dry = day >= on(9, 10) ? Math.min(1, (day - on(9, 25)) / 40) : 1;
  return { tall: day < on(4, 1) ? 1 - .25 * day / 90 : 1, leaf: mix([.33, .47, .19], [.69, .58, .37], Math.max(0, dry)), plume };
}
