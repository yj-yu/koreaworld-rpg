// When a craft hall is open and what the season, the hour and the weather let its people do. Pure rules, tested by tests/workshops-kr-calendar.mjs.
// Sources (read in December 2026)
//   Mulberry bark: steamed from early December to February, eight hours with resting (koreancenter.or.kr 1443194, jjan.kr 20221222580291), then peeled and dried
//     four to five days in the wind (same); the white bark is boiled in lye for five to six hours and bleached in the sun (imaeil.com 2004120609404792476)
//   Indigo: cut early in August at 60 to 70 cm, steeped two days, then lime of burnt oyster shells; 7 to 10 days with lye until it froths; eight to fifteen dips for a
//     deep blue (encykorea E0067256)
//   Ramie: cut late May to early June, in August and in October; the fibre is wetted four or five times and bleached in the sun (encykorea E0061678)
//   Hemp: sown late March to mid April, cut late June to early July at more than 2 m and steamed at once (m.seoul.co.kr 2010-07-08); 15 to 20 days for a bolt
//     (xn--ok0b236bp0a.com/place/13573)
//   Sunchang: meju for pepper paste round Cheoseo (23 August), hung in straw; the paste stands in the sun, is stirred with a wooden paddle and ripens ten months
//     (jjan.kr 20031201107242). Soy sauce: meju goes into brine from the first lunar month and comes out after 40 to 60 days (lady.khan.co.kr 201104041436401,
//     m.ohmynews.com A0003242951); lids are opened to the sun on clear days (same Khan article)
//   Andong soju: steamed rice, nuruk and water ferment two to three days, then the mash is distilled (encykorea E0034630)
//   Hansan sogokju: brewed in the tenth lunar month after the harvest, 100 days under a seal (encykorea E0061685, mafra.go.kr 328182)
// ESTIMATED: hours of halls that publish none (9 to 18, shut on Mondays), the lunch break, which weekday a step falls on, sowing and growth of the indigo, how long
//   bark and fibre hang, the hours in which lids stand open, that dyed cloth hangs out from ten to five.
import { holidayOf, lunarDate } from '../lib/kr-holidays.js';
import { gameNow } from '../lib/game-day.js';
import { momentOf } from '../retreats/calendar.js';

const HOUR = 36e5;
const DAY = 24 * HOUR;
const ZONE = 9 * HOUR;
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const USUAL = { hours: [9, 18], closed: ['mon'] };

const STARTS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
export const on = (month, date) => STARTS[month - 1] + date - 1;
const within = (day, from, to) => day >= from && day <= to;

/** The moment of the game: the date it has reached and its hour, as a time in ms that goes on through midnight */
export function clock(hour, rain, now = gameNow()) {
  const midnight = Math.floor((now + ZONE) / DAY) * DAY - ZONE;
  const at = midnight + hour * HOUR;
  const { m, d } = lunarDate(at);
  return { ...momentOf(at, { hour, rain }), lunar: { month: m, date: d }, count: Math.floor((at + ZONE) / DAY) };
}

function shutOn(closed, t) {
  const feast = t.lunar.month === 1 && t.lunar.date === 1 || t.lunar.month === 8 && t.lunar.date === 15;
  if (closed.includes('feast') && feast || closed.includes('newyear') && t.day === 0) return true;
  if (closed.includes('holiday') && holidayOf(t.now)) return true;
  const [today, before] = [t.weekday, (t.weekday + 6) % 7].map(d => closed.includes(WEEKDAYS[d]));
  // public halls that rest on Mondays open on a holiday and rest the day after
  if (!closed.includes('mon')) return today;
  return today && !holidayOf(t.now) || before && !!holidayOf(t.now - DAY);
}

/** Whether visitors are let in */
export function open(place, t) {
  if (shutOn(place.closed || USUAL.closed, t)) return false;
  const winter = t.month >= 11 || t.month <= 2;
  const [from, to] = winter && place.winter || place.hours || USUAL.hours;
  return t.hour >= from && t.hour < to;
}

/** Whether its people are at work: in the open hours, but for lunch and the last half hour */
export const working = (place, t) => open(place, t) && !(t.hour >= 12 && t.hour < 13) && open(place, { ...t, hour: t.hour + .5 });

/** Dry air and sun on the yard */
export const sunny = t => !t.rain && !t.dark;
export const lidsOpen = t => sunny(t) && t.hour >= 10 && t.hour < 16;
export const clothOut = (place, t) => sunny(t) && open(place, t) && t.hour >= 10 && t.hour < 17;

// ---- fibres ----

const BARK = [on(12, 3), on(2, 28)];
const HEMP = [on(6, 25), on(7, 12)];
const RAMIE = [[on(5, 25), on(6, 10)], [on(8, 1), on(8, 25)], [on(10, 1), on(10, 25)]];
const HANGS = 12; // days after the last cut
const barkSeason = day => day >= BARK[0] || day <= BARK[1];

/** A load every third day of the season: 'steam' for eight hours from seven, then 'peel' while it is warm, else nothing */
export function steaming(place, t) {
  const season = place.crafts.includes('hemp') ? within(t.day, ...HEMP) : barkSeason(t.day);
  if (!season || t.count % 3 || t.hour < 7 || t.hour >= 18) return '';
  return t.hour < 15 ? 'steam' : 'peel';
}

/** What hangs over the poles: 'bark' of mulberry, 'hemp', 'ramie' or nothing */
export function hanging(place, t) {
  if (t.rain) return '';
  if (place.crafts.includes('paper')) return barkSeason(t.day) ? 'bark' : '';
  if (place.crafts.includes('hemp')) return within(t.day, HEMP[0], HEMP[1] + HANGS) ? 'hemp' : '';
  return RAMIE.some(([from, to]) => within(t.day, from, to + HANGS)) ? 'ramie' : '';
}

// ---- indigo ----

const SOWN = on(4, 20);
const CUT = on(8, 5);
const STEEP = 2;
const RIPE = 10;
const TALL = .65;

/** Height of the indigo in metres; after the cut stubble until it is dug in */
export function indigo(day) {
  if (day < SOWN || day > on(10, 20)) return 0;
  if (day >= CUT) return .1;
  const q = (day - SOWN) / (CUT - SOWN);
  return TALL * q * q * (3 - 2 * q);
}

/** What is in the jars: 'steep' leaves in water, 'lime' stirred in, 'froth' ripening, else 'dye' */
export function dyeJars(day) {
  const since = day - CUT;
  if (since < 0 || since > STEEP + RIPE) return 'dye';
  return since < STEEP ? 'steep' : since === STEEP ? 'lime' : 'froth';
}

// ---- jars ----

/** Soybean blocks on the rack: hung in the tenth lunar month until the first, for pepper paste also from Cheoseo to early October */
export function mejuHangs(place, t) {
  const { month, date } = t.lunar;
  if (month === 10 && date >= 15 || month === 11 || month === 12 || month === 1 && date < 15) return true;
  return place.ware === 'gochujang' && within(t.day, on(8, 23), on(10, 5));
}

/** Whether blocks float in the brine: from the full moon of the first lunar month, for some fifty days */
export const inBrine = ({ lunar: { month, date } }) => month === 1 && date >= 15 || month === 2 || month === 3 && date < 6;

/** Day of a round of the still: 'rice' is steamed and cooled, 'mash' works for two days, then it is 'distil' */
export const roundOfStill = t => ['rice', 'mash', 'mash', 'distil'][t.count % 4];

/** Sogokju: 'brew' in the tenth lunar month, 'sealed' for a hundred days, 'drawn' afterwards */
export function sogokju({ lunar: { month, date } }) {
  if (month === 10) return 'brew';
  return month === 11 || month === 12 || month === 1 && date <= 20 ? 'sealed' : 'drawn';
}
