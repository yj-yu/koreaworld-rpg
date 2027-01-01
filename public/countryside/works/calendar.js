// When the works of the country are busy. The rice harvest by latitude is that of the fields, ../field/calendar.js.
// ESTIMATED: the hours, and how long after the harvest the mills are full.
import { harvestDays, latitude } from '../field/calendar.js';

const AFTER = 21; // days: rice still comes in from the dryers

/** Whether new rice is brought to the mills of a place */
export function season(env, z) {
  const [from, to] = harvestDays(latitude(z));
  return env.day >= from && env.day < to + AFTER;
}

/** Mills work by day; the doors stand open while they do */
export const milling = (env, z) => env.hour >= 8 && env.hour < (season(env, z) ? 20 : 18);
