// Water in the canals through the year, and how the gates stand. Days of the year, 0 to 365.
// The canals carry water on the same days as those of ../field/calendar.js. How much follows the paddies of ../paddy/calendar.js, which name their sources: the canal
// runs full from the day the first paddies of a region are flooded until half of them are drained for the last time, except for the pause in midsummer when the rice is
// left dry. Before and after that it only feeds seed beds and late fields.
// ESTIMATED: that all canals of a region keep to these days, the days of ice and leaves, how many gates are open.
import { hash } from '../../nature/kit.js';
import { irrigated } from '../field/calendar.js';
import { DRAWS, RICE, yearOf } from '../paddy/calendar.js';

const MIDSUMMER = [40, 30]; // days before the ears come out
const LAST_DRAIN = 35;      // days after it

/** 'dry', 'low' or 'full' */
export function waterOn(day, lat) {
  if (!irrigated(day)) return 'dry';
  let first = Infinity;
  for (let draw = 0; draw < DRAWS; draw++) first = Math.min(first, yearOf(RICE, lat, draw).flood);
  const { heading } = yearOf(RICE, lat, DRAWS >> 1); // of the paddies in the middle
  const pause = day >= heading - MIDSUMMER[0] && day < heading - MIDSUMMER[1];
  return day >= first && day < heading + LAST_DRAIN && !pause ? 'full' : 'low';
}

/** Whether puddles on the floor are frozen, and whether last year's leaves lie there */
export const frozen = day => day >= 350 || day < 45;
export const littered = day => day >= 305 || day < 95;

/**
 * How far gates are drawn up, 0 to 1. The gate across a canal is let down to lift little water to the outlets, and stands open in winter so that rain runs off.
 * The outlets to the paddies are shut unless there is water to give.
 */
export const checkLift = (water, seed) => (water === 'dry' ? 1 : water === 'low' ? .12 : .35 + .4 * hash(seed, 431));
export const outletLift = (water, seed, k) => (water === 'full' && hash(seed, k, 432) < .6 ? .8 : 0);

/** Gates in the river banks stand open and let the fields drain. Some are shut in the season of the floods, when the river may stand higher than the fields */
export const FLOODS = [171, 263]; // 21 June to 20 September
export const bankLift = (day, seed) => (day >= FLOODS[0] && day < FLOODS[1] && hash(seed, 433) < .4 ? 0 : 1);

/** Pumps lift river water while it is light */
export const pumping = (day, hour, lat) => waterOn(day, lat) === 'full' && hour > 5 && hour < 20;
/** Rubbish that the rake has lifted lies beside the screen in and after the rains */
export const raked = day => day >= 176 && day < 275;
export const dark = hour => hour < 6 || hour > 19;
