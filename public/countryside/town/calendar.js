// What the time of the year, the week and the day do in the centre of a town. Days count from 0 (1 January), as env.day does; weekdays from 0 (Sunday).
// Sources
//   Rice purchase: the state buys the new harvest from 23 October to 31 December at some 3,000 places, in sacks of 40 kg and bags of 800 kg, town by town at a
//     named place and day (National Agricultural Products Quality Management Service on korea.kr 148973921, Sangju and Uiseong in kbmaeil.com, November 2026).
//   Shelters from the cold are open from 15 November to 15 March (korea.kr, segye.com 2025-01-10), those from the heat from the middle of May to the end of
//     September (kyeongin.com 1765462). Parasols are put away outside the hot months and in strong wind (guideline of the Ministry of the Interior and Safety, April 2021).
//   Forest fire seasons: public/countryside/hill/seasons.js.
// ESTIMATED: the week a town buys rice, the shares of towns that have a thing, all planting and trading dates, opening hours, the weekday of the health bus.
import { holidayOf } from '../../lib/kr-holidays.js';
import { hash } from '../../nature/kit.js';
import { date, within } from '../roadside/calendar.js';
import { fireSeason } from '../hill/seasons.js';
import { cabbages, rootsOf } from './regions.js';

const KST = 324e5;

/** Weekday in Korea and whether it is a public holiday: offices are shut on it, but the week goes on. A test sets env.weekday */
export function dateOf(env, now = env.dayMs ?? Date.now()) {
  if (env.weekday != null) return { weekday: env.weekday, holiday: !!env.holiday };
  return { weekday: new Date(now + KST).getUTCDay(), holiday: !!holidayOf(now) };
}
const working = weekday => weekday > 0 && weekday < 6;
const between = (hour, from, to) => hour >= from && hour < to;

export const heat = day => within(day, date(5, 15), date(9, 30));
export const cold = day => within(day, date(11, 15), date(3, 15));
export const parasolOpen = (day, wind) => within(day, date(5, 20), date(9, 30)) && !wind;

// ---- the electronic board ----

const RED = [.86, .2, .14];
const AMBER = [.95, .62, .12];
const GREEN = [.3, .72, .36];
const BLUE = [.4, .66, .92];

const MESSAGES = [
  [fireSeason, '산불 조심 기간', RED],
  [heat, '한낮 야외작업 자제', RED],
  [day => within(day, date(6, 20), date(8, 31)), '배수로를 점검합시다', BLUE],
  [day => within(day, date(10, 23), date(12, 31)), '공공비축미 매입 안내', AMBER],
  [cold, '빙판길 미끄럼 주의', BLUE],
  [day => within(day, date(4, 1), date(6, 10)) || within(day, date(9, 15), date(11, 10)), '농기계 안전 운전', AMBER],
  [() => true, '쓰레기 분리 배출', GREEN],
];

/** What the board shows on a day: { text, col }. The messages of the season take turns */
export function message(day, seed) {
  const now = MESSAGES.filter(([when]) => when(day));
  const [, text, col] = now[(day + seed) % now.length];
  return { text, col };
}

// ---- flowers and lights ----

/** What the square shows: 'lights' in some towns in the middle of winter, 'flowers', or null for the bare frame that is put away */
export function squareShow(day, lit) {
  if (within(day, date(12, 1), date(1, 31))) return lit ? 'lights' : null;
  return within(day, date(4, 20), date(11, 10)) ? 'flowers' : null;
}

/** Flowers of the season: 'pansy', 'petunia', 'chrysanthemum' or 'kale', the ornamental cabbage that stands the frost */
export function bedding(day) {
  if (within(day, date(3, 10), date(5, 19))) return 'pansy';
  if (within(day, date(5, 20), date(9, 24))) return 'petunia';
  return within(day, date(9, 25), date(11, 10)) ? 'chrysanthemum' : 'kale';
}

export const greeting = day => (within(day, date(12, 1), date(12, 25)) ? '메리 크리스마스' : '새해 복 많이 받으세요');

// ---- health post ----

const week = (day, weekday) => Math.floor((day - weekday + 7) / 7);

/** Scooters parked before the health post */
export function scooters(day, hour, weekday, seed) {
  if (!working(weekday) || !between(hour, 9, 18)) return 0;
  return 1 + Math.floor(hash(seed, day, 31) * 3);
}

/** The bus for check-ups comes for one morning every third week, on another weekday every time */
export const busHere = (day, hour, weekday, seed) => between(hour, 8, 14) && hash(seed, week(day, weekday), 32) < 1 / 3
  && weekday === 1 + Math.floor(hash(seed, week(day, weekday), 33) * 5);

/** People with a walking frame rest on the bench by day */
export const walkers = (day, hour, seed) => (between(hour, 9, 18) ? Math.floor(hash(seed, day, 34) * 3) : 0);

// ---- the open ground ----

const FIRST_WEEK = 44; // the last days of October
const WEEKS = 7;

/** Whether a town buys rice today: from Tuesday to Thursday of one week between the end of October and the middle of December */
export function buysRice(day, weekday, seed) {
  if (!within(day, date(10, 23), date(12, 31)) || weekday < 2 || weekday > 4) return false;
  return week(day, weekday) === FIRST_WEEK + Math.floor(hash(seed, 0, 35) * WEEKS);
}

/** What goes on at the open ground: 'rice', 'cabbage', 'onion', 'garlic', 'seedlings', 'fertiliser' or null. region: { sido, county } */
export function trade(day, hour, weekday, seed, region) {
  const some = share => hash(seed, 1, 36) < share;
  const open = between(hour, 8, 18);
  if (buysRice(day, weekday, seed)) return between(hour, 7, 18) ? 'rice' : null;
  if (open && within(day, ...cabbages(region)) && some(.5)) return 'cabbage';
  // roots wait for the wholesaler day and night
  const root = rootsOf(region);
  if (root && within(day, date(6, 5), date(7, 10)) && some(.8)) return root;
  if (open && within(day, date(4, 10), date(5, 20)) && some(.5)) return 'seedlings';
  if (within(day, date(2, 20), date(4, 5)) && some(.6)) return 'fertiliser';
  return null;
}

// ---- machine rental and monument ----

/** Machines that are out on the fields: rice is planted in May and June and cut from the middle of September */
export const away = day => ({ transplanter: within(day, date(5, 10), date(6, 20)), combine: within(day, date(9, 15), date(11, 5)), tractor: within(day, date(4, 1), date(5, 20)) });

/** Wreaths lie at a monument round Memorial Day (6 June), at one of the First of March movement round that day */
export const wreaths = (day, march) => (march ? within(day, date(2, 28), date(3, 7)) : within(day, date(6, 4), date(6, 12)));
