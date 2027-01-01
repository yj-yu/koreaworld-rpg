// How much water a fall of the mainland carries and how far it is frozen, pure numbers without three.js.
//   Water: the rain of a normal year by month and what falls just now. Ice: the frost gathered since November at the height of the fall (ice-plan.js), melted again by warm days.
//   Gugok Falls stand frozen as a whole from late December to early February, which FULL is fitted to.
// Sources: monthly rain 1991 to 2020 for Chuncheon, Korea Meteorological Administration, as listed on Wikipedia, used as the shape of the year everywhere.
// ESTIMATED: FULL, THAW, how water follows rain, a normal year and not the winter outside the window.
import { dayMean, means, winterDay } from './ice-plan.js';

const RAIN = [18, 25, 32, 68, 98, 112, 392, 298, 135, 48, 44, 23]; // mm a month
const MONTH = 30.5;
export const FULL = 62; // degree days of frost until the whole fall stands
const THAW = 2.6; // a degree of warmth takes as much as this many of frost built
export const CLIMBS = .92; // share frozen that carries a climber

const { max, min } = Math;

/** Water as a share of a normal July, 0 to 1.2. day: 0 to 365, rain: what the weather brings now, 0 to 1 */
export function flow(steady, day, rain = 0) {
  const at = day / MONTH - .5;
  const k = Math.floor(at);
  const mm = RAIN[(k + 12) % 12] * (1 - (at - k)) + RAIN[(k + 13) % 12] * (at - k);
  const year = (mm / 392) ** .6;
  return min(1.2, steady * .55 + (1 - steady * .55) * year + rain * .35);
}

/** Share of the fall that is ice, 0 to 1. Water from springs is warm and never stands still as a whole */
export function frozen(lat, lon, height, day, steady = 0) {
  const d = winterDay(day);
  if (d > 150) return 0;
  const t = means(lat, lon, height);
  let frost = 0;
  for (let k = 0; k <= d; k++) {
    const v = dayMean(t, k);
    frost = min(FULL * 1.6, max(0, frost - (v < 0 ? v : v * THAW)));
  }
  return min(1, frost / FULL) * (1 - .7 * max(0, steady - .6) / .4);
}
