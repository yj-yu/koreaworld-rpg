// What the growers do with a greenhouse at an hour of a day: side curtains, quilts, shade nets, lamps, vents. Pure rules.
// Sources
//   Strawberries are planted out in the middle of September under a shade net for two weeks, kept warm from the middle of October in the middle of the country and from
//     the end of October in the south, and picked from December to May (nongsaro.go.kr, strawberry handbook and films). From flowering on 20 to 25 degrees by day and
//     not less than 5 at night are wanted, so the houses are aired at noon in winter too and shut before four in the afternoon.
//   Lamps lengthen the day of strawberries in winter in the evening. Perilla and chrysanthemums are lit in the middle of the night, so that they do not flower.
// ESTIMATED: all days and hours below that these do not give, the opening of the curtains in metres, the shares of houses with lamps and quilts.
import { hash } from '../../nature/kit.js';

const within = (v, [a, b]) => v >= a && v < b;
export const COLD = day => day < 75 || day >= 315;       // quilts over the houses at night
const WARM = day => day >= 140 && day < 262;             // open day and night
const DIM = [17.5, 21];                                  // lamps that lengthen the day
const MIDNIGHT = [22, 26];                               // and those that break the night
const NEEDS = new Set(['strawberry', 'melon', 'tomato', 'cucumber', 'pepper', 'watermelon', 'flowers', 'perilla']);

/** Whether the lamps of a house with this crop burn. draw: 0 to 1, of the farm */
export function lampsOn(crop, day, hour, draw) {
  const long = day > 305 || day < 60;
  if (crop === 'strawberry') return long && draw < .45 && within(hour, DIM);
  if (crop === 'perilla' || crop === 'flowers') return (day > 245 || day < 105) && draw < .8 && within(hour < 12 ? hour + 24 : hour, MIDNIGHT);
  return false;
}

/** { open: metres that the side curtains are rolled up, covered: quilts are over the house, shaded, lit, vents: the ridge or roof is open } */
export function climateOf(crop, day, hour, draw = .5) {
  const empty = crop === 'none';
  const cold = COLD(day);
  const day9 = hour >= 9 && hour < 16;
  const noon = hour >= 11 && hour < 14.5;
  let open = 0;
  if (WARM(day)) open = 1;
  else if (!cold) open = day9 ? .8 : 0;
  else if (noon) open = .35;
  if (empty && !WARM(day)) open = 0;
  return {
    open,
    covered: cold && NEEDS.has(crop) && (hour < 8 || hour >= 16.5),
    shaded: day >= 160 && day < 262 && (crop === 'seedlings' || crop === 'lettuce' || crop === 'flowers' && draw < .5) || crop === 'strawberry' && within(day, [250, 268]),
    lit: lampsOn(crop, day, hour, draw),
    vents: open > .5,
  };
}

/** What is common to the houses of a farm: they stand in the same square of 200 m */
export const drawOf = site => hash(Math.floor(site.x / 200), Math.floor(site.z / 200), 411);
