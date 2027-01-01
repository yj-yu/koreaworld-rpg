// What is hung up, laid out and planted in a farmyard on a day of the year. Pure rules; days count from 0 for the first of January.
// Dried persimmons are peeled from the middle of October to the middle of November and hang 50 to 80 days (Maeil Shinmun 2020-11-15).
// Garlic is lifted from the middle of May to early June in the south, in the middle or end of June inland (Rural Development Administration, RDA webzine 2020-10
//   and its notes on the variety Hongsan). Meju, made in November and December (Lady Kyunghyang 2011-04) goes into brine after the first full moon (Maeil Shinmun 2015-03-05).
// ESTIMATED: how long garlic hangs, the days of corn, peppers, rice and radish on the mat, the plants of the kitchen garden, hours of the washing, all shares.
import { hash } from '../../nature/kit.js';
import { on } from './regions.js';

const within = (day, from, to) => day >= from && day <= to;

/** What hangs on the drying frame, or null. draw: fixed number of the yard, 0 to 1 */
export function hangs(day, region, draw) {
  if (region.gotgam && (day >= on(10, 18) || day <= on(1, 10))) return 'gotgam';
  if (region.garlic === 'early' && within(day, on(5, 20), on(7, 10))) return 'garlic';
  if (region.garlic === 'late' && within(day, on(6, 15), on(8, 5))) return 'garlic';
  if (region.corn && within(day, on(8, 10), on(11, 5)) && draw < .7) return 'corn';
  if (draw < .3 && within(day, on(6, 15), on(7, 25))) return 'garlic';
  if (draw < .45) return day >= on(11, 25) || day <= on(2, 20) ? 'meju' : null;
  // radish leaves are what is left over from kimjang
  if (draw < .9) return day >= region.kimjang - 5 || day <= on(3, 5) ? 'siraegi' : null;
  return null;
}

/** What dries on the mat, or null */
export function spread(day, draw) {
  if (within(day, on(8, 5), on(10, 8))) return draw < .8 ? 'pepper' : null;
  if (within(day, on(10, 14), on(11, 8))) return draw < .4 ? 'rice' : null;
  if (within(day, on(11, 15), on(12, 20))) return draw < .3 ? 'radish' : null;
  return null;
}

/** Hours in which things are put out in the sun */
export function sunny(day, hour) {
  const short = day < on(3, 1) || day > on(11, 10);
  return short ? hour >= 10 && hour < 16 : hour >= 9 && hour < 18;
}

/** Is it washing day in this yard? seed: whole number of the yard */
export const washing = (day, seed) => hash(seed, day, 61) < .45;

/** Cabbages stand ready for a few days, not on the same date in every house */
export function kimjang(day, region, draw) {
  const start = region.kimjang - 5 + Math.floor(draw * 7);
  return ((day - start + 365) % 365) < 4;
}

/** What grows in a row of the kitchen garden, or null for bare soil. draw: fixed number of the row */
export function crop(day, region, draw) {
  const kept = region.kimjang - 4; // cabbages are cut then
  if (within(day, on(5, 5), on(10, 5)) && draw < .5) return 'pepper';
  if (within(day, on(9, 5), kept)) {
    if (draw < .62) return within(day, on(10, 6), kept) || draw >= .5 ? 'cabbage' : null;
    if (draw < .8) return 'radish';
  }
  if (within(day, on(4, 5), on(6, 25)) && draw >= .5 && draw < .8) return 'lettuce';
  if (draw >= .8) return 'scallion';
  // garlic shows its leaves all winter in the south and from March on elsewhere
  const mild = region.jars === 'west' || region.jars === 'south' || region.jars === 'jeju';
  if (draw < .3 && (within(day, mild ? 0 : on(3, 1), on(5, 1)) || (mild && day >= on(11, 1)))) return 'garlic';
  return null;
}

/** Size of a plant as a share of the grown one */
export function grown(day, plant) {
  const [from, days] = { pepper: [on(4, 28), 75], cabbage: [on(8, 25), 75], radish: [on(8, 25), 60], lettuce: [on(3, 25), 45] }[plant] || [0, 1];
  return Math.max(.25, Math.min(1, (day - from) / days));
}

/** Fruit on the persimmon tree: 0 none, 1 full. After the harvest a few are left at the top for the magpies until the new year */
export function persimmons(day) {
  if (within(day, on(9, 25), on(11, 5))) return 1;
  return day > on(11, 5) || day <= on(1, 12) ? .25 : 0;
}

/** Height of the firewood as a share of a full stack: cut in autumn, burnt by April */
export function firewood(day) {
  if (day >= on(11, 1)) return 1;
  if (day <= on(4, 10)) return 1 - .65 * day / on(4, 10);
  return .35 + .65 * (day - on(4, 10)) / (on(11, 1) - on(4, 10));
}
