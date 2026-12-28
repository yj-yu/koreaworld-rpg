// When there is work in a yard and what the season brings into it. Days count from 0 (1 January), weekdays from 0 (Sunday).
// Sources
//   Ginseng: half of the fresh roots are dug in September and October, 15 percent in February and March (survey of the market at Geumsan, koreascience.kr JAKO200619959261471).
//   Salted seafood: the towns that make it are fullest before winter kimchi is made, their festivals are in October (knnews.co.kr 1376622, Gwangcheon; seoul.co.kr 1996-11-06,
//     Ganggyeong: up to 250 drums sold a day).
// ESTIMATED: working hours, the share of yards that work on Saturday morning, all other dates (common knowledge: early apples come in September, the late ones from the
//   end of October to the middle of November; new rice from the end of September; clay does not dry outside in frost; little concrete is poured in the coldest weeks).
import { hash } from '../../nature/kit.js';
import { date, within } from '../roadside/calendar.js';

const between = (hour, from, to) => hour >= from && hour < to;

/** Whether people work: weekdays from 8 to 18, in some yards on Saturday until noon. now: { hour, weekday, holiday } */
export function working({ hour, weekday, holiday }, seed) {
  if (holiday || weekday === 0) return false;
  if (weekday === 6) return hash(seed, 0, 41) < .4 && between(hour, 8, 12);
  return between(hour, 8, 18);
}

/** Vehicles move while people work, except in the lunch hour */
export const moving = (now, seed) => working(now, seed) && !between(now.hour, 12, 13);

/** New rice comes in */
export const riceIntake = day => within(day, date(9, 20), date(11, 25));

/** How full the crates of a sorting centre are: 3 at the late harvest, 2 with the early apples, 1 while the stores are emptied, 0 in the summer before */
export function apples(day) {
  if (within(day, date(10, 22), date(11, 30))) return 3;
  if (within(day, date(8, 25), date(9, 30))) return 2;
  return within(day, date(12, 1), date(4, 30)) ? 1 : 0;
}

/** Drums stand in the yard by the dozen before the kimchi is made */
export const brineSeason = day => within(day, date(10, 1), date(12, 10));

/** Roots lie in the sun on dry days of the harvest */
export const ginsengDrying = (day, hour) => (within(day, date(9, 1), date(11, 15)) || within(day, date(2, 20), date(3, 31))) && between(hour, 9, 17);

/** Pots that are not fired yet stand outside in the day while there is no frost */
export const clayOutside = (day, hour) => within(day, date(3, 25), date(11, 5)) && between(hour, 8, 19);

/** Hardly any concrete is poured, and sheets lie over the sand so that it does not freeze */
export const frost = day => within(day, date(12, 10), date(2, 20));

/** Timber is cut in winter, when the sap is down: the piles are highest in spring. Layers of logs */
export const logLayers = day => (within(day, date(12, 1), date(5, 15)) ? 4 : 3);
