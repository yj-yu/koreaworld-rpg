// How full a fall runs and how much of it is ice. Pure: no page, no three.js.
// Sources: rain of the months, normals 1991 to 2020 of Seoul, Korea Meteorological Administration. Ice: the frost sums of public/nature/ice-plan.js, a normal winter.
// ESTIMATED: the months of Seoul stand for all three valleys (Cheongsong is drier in truth), the way from rain to water, how fast a valley fills and empties, and the ice of falling water, which freezes from the splash on the rock.
import { means, thickness, winterDay } from '../nature/ice-plan.js';

const { min, max, sqrt, exp } = Math;
const RAIN = [16.8, 28.2, 36.9, 72.9, 103.6, 129.5, 414.4, 348.2, 141.5, 52.2, 51.1, 22.6]; // mm a month
const FULL = 420;     // mm of a month that fill the bed
const FILL = 240;     // seconds until rain over the valley has raised the water by two thirds
const EMPTY = 5400;   // seconds in which two thirds of it have run off again
const THICK = 26;     // cm of lake ice in a winter that turns the whole fall to ice

/** Rain over the valley, 0 to 1, from the weather of the game */
export const rainOf = mode => (mode === 'storm' || mode === 'typhoon' ? 1 : mode === 'rain' ? .6 : 0);

/** Share of the bed that is full between two rains. day: 0 to 365 */
export function baseFlow(basin, day) {
  const m = (day / 30.44 + 11.5) % 12; // months are read from their middles
  const i = Math.floor(m);
  const mm = RAIN[i] + (RAIN[(i + 1) % 12] - RAIN[i]) * (m - i);
  return basin * (.42 + .58 * sqrt(min(1, mm / FULL)));
}

/** What earlier rain has left in the valley, dt seconds later */
export function soak(left, rain, dt) {
  return rain > left ? rain + (left - rain) * exp(-dt / FILL) : max(rain, left * exp(-dt / EMPTY));
}

/** 0: open water, 1: a pillar of ice from the lip to the pool */
export function iceOf(fall, day) {
  const cm = thickness(means(...fall.at, fall.height), winterDay(day), 0);
  return min(1, cm / THICK);
}

/** Water that still runs, 0 to 1.1, with so much left of earlier rain and so much ice */
export const flowOf = (fall, day, left, ice) => min(1.1, baseFlow(fall.basin, day) + left * .6) * (1 - .8 * ice);
