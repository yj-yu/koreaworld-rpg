// When people are outside: by the light, the weekday, the festivals, the weather and the farming year. Pure rules; the days a crop is set, ripe or cut are those of
// the themes that draw it (../field/calendar.js, ../yard/seasons.js, public/nature/farmland-plan.js).
// Sources
//   Heat: the Ministry of Agriculture asks farmers not to work from 12 to 17 h in hot weather (mafra.go.kr, 26 July 2024), and the Rural Development
//     Administration to stop altogether in these hours at a heat warning (rda.go.kr webzine 2021-08).
//   Grave tending: mostly two to four weeks before Chuseok (wikitree.co.kr/articles/1159928).
//   Divers of Jeju: no conch from 1 June to 31 August (khan.co.kr/article/202607211655001); some 2,600 divers in 2024, 61 % of them 70 or older
//     (Seoul Shinmun, 9 January 2026).
//   Farm population: 2.004 million on 1 December 2024, 55.8 % of them 65 or older (Statistics Korea, khan.co.kr/article/202504172119025):
//     why crews are small and most figures are old.
// ESTIMATED: that every day of July and August is a hot one, the hours of work and lunch, the shares in the lists of ./crews, how many divers go out in
//   summer, when they come ashore (tides are left out), the days of rest under the village tree.
import { gameNow } from '../../lib/game-day.js';
import { isRestDay, isSchoolDay, kstDate, lunarPhase } from '../../lib/kr-holidays.js';
import { moment } from '../../nature/tidal-flats.js';
import { koreanTime } from '../index.js';
import { skyOf } from './visitors/sky.js';
import { on, within } from './days.js';

const DAY = 864e5;
export { on, within };

const WET = ['rain', 'snow', 'storm'];
const HOT = [on(7, 1), on(8, 31)];
export const REST = [12, 17]; // hours without work in the heat
const LUNCH = [11.8, 13];

/** Days until the next Chuseok or 60 when it is further off. It is the only festival on a full moon between September and early October */
function toChuseok(t) {
  for (let n = 0; n < 60; n++) {
    const { m } = kstDate(t + n * DAY);
    if (m >= 9 && m <= 10 && lunarPhase(t + n * DAY) === 2) return n;
  }
  return 60;
}

const cached = { key: '', chuseok: 60 };
/** What the rules below ask for, from the date and the clock of the game */
export function clockOf(game, now = gameNow()) {
  const t = moment(game, now);
  const { key, m, d } = kstDate(t);
  if (cached.key !== key) Object.assign(cached, { key, chuseok: toChuseok(t) });
  return {
    ...koreanTime(t), key, time: t,
    rest: isRestDay(t),
    festival: lunarPhase(t) === 2,
    school: isSchoolDay(t),
    // Fixed dates use the 365-day scale of on(). Keep 29 February in
    // winter and leave the actual ordinal for crops, sunlight and grave care.
    calendarDay: m === 2 && d === 29 ? on(2, 28) : on(m, d),
    chuseok: cached.chuseok,
    wet: WET.includes(game?.weather?.mode),
    weekday: kstDate(t).wd,
    ...skyOf(game?.weather, kstDate(t).m),
  };
}

export const hot = day => within(day, ...HOT);

/** Nobody is outside in the dark, in rain or snow, or on the day of a great festival */
export const kept = (clock, sun) => clock.festival || clock.wet || clock.hour < sun.rise || clock.hour > sun.set;

/** Whether people work in fields, yards and on the quay. draw: 0 to 1, some begin and end earlier than others */
export function working(clock, sun, draw = .5) {
  if (kept(clock, sun)) return false;
  const { calendarDay: day = clock.day, hour } = clock;
  const shift = (draw - .5) * .7;
  // in the heat they begin at first light, come home before noon and go out again towards evening
  if (hot(day)) return hour > sun.rise + .1 && hour < REST[0] - .9 + shift || hour > REST[1] + .3 + shift / 2 && hour < sun.set - .2;
  const winter = day < on(3, 1) || day > on(11, 20);
  if (hour < Math.max(sun.rise + .5, winter ? 8.6 : 0) + shift || hour > sun.set - .5) return false;
  return hour < LUNCH[0] + shift / 2 || hour > LUNCH[1] + shift / 2;
}

/** Share of the seats under the village tree or in the pavilion that are taken, 0 to 1: on summer afternoons, a few on mild days in spring and autumn */
export function resting(clock, sun) {
  const { calendarDay: day = clock.day, hour } = clock;
  if (kept(clock, sun)) return 0;
  if (within(day, on(6, 1), on(9, 10))) return hour > (hot(day) ? 11 : 13) && hour < 18.6 ? 1 : 0;
  return within(day, on(4, 10), on(10, 25)) && hour > 13.5 && hour < 16.8 ? .4 : 0;
}

/** The village road is swept before the day begins */
export const sweeping = (clock, sun) => !kept(clock, sun) && clock.hour > sun.rise + .1 && clock.hour < Math.max(8.2, sun.rise + 1);

/** A walk for the health, not in the heat and not in the cold of the morning */
export function strolling(clock, sun) {
  if (kept(clock, sun)) return false;
  const { calendarDay: day = clock.day, hour } = clock;
  if (hot(day)) return hour < 9.5 || hour > 17.5;
  return day < on(3, 1) || day > on(11, 20) ? hour > 11 && hour < 15.5 : hour > 9 && hour < 17.5;
}

/** Children wait for the bus on the mornings of the school year */
export const schoolBus = (clock, sun) => clock.school && !kept(clock, sun) && clock.hour > 7.5 && clock.hour < 8.3;

/** Is a family out to cut the grass on its grave? cut: the day from which the grass there is short (../hill/seasons.js), or a free day shortly before it */
export function tending(clock, sun, cut) {
  const { day, chuseok, rest, hour } = clock;
  if (kept(clock, sun) || chuseok < 3 || chuseok > 38 || hour < sun.rise + .5 || hour > 16) return false;
  return day === cut || rest && day < cut && day >= cut - 3;
}

/** Share of the diving villages whose women come out of the sea now */
export function diving(clock, sun) {
  const { calendarDay: day = clock.day, hour } = clock;
  if (kept(clock, sun) || hour < 10.5 || hour > 15) return 0;
  return within(day, on(6, 1), on(8, 31)) ? .25 : .6;
}
