// The year of the meadows. Pure rules. Days of the year, 0 to 365.
// Source: Italian ryegrass sown in autumn is cut for the first time when its ears come out, on 2 to 15 May, and again a month later (JAKO202422957744883; ears on 4 to 15
//   May in Suwon, JAKO201311637858080). ESTIMATED: the third cut, four days later for each degree north, how long bales lie, how high the grass grows.
import { latitude } from '../../countryside/field/calendar.js';

const CUTS = [130, 164, 246];
const LIE = [2, 20];     // days after a cut from which, and until which, bales lie on the meadow
const TRACKS = 32;       // days that the wheels are seen
const [SPRING, REST] = [78, 312]; // the grass begins to grow, and stops
const GROWN = 34;        // days until it is at its height
const HIGH = .62;
const SHORT = .07;

/** { high: metres of the grass, bales, tracks: 0 to 1, how fresh they are } */
export function meadowOn(day, z) {
  const late = (latitude(z) - 36.5) * 4;
  const cuts = CUTS.map(c => c + late);
  const last = cuts.filter(c => c <= day).at(-1);
  const since = last === undefined ? Infinity : day - last;
  const from = last ?? SPRING + late;
  const grown = Math.max(0, Math.min(1, (Math.min(day, REST) - from) / GROWN));
  const wither = day > REST ? 1 - .5 * Math.min(1, (day - REST) / 40) : 1;
  return { high: day < SPRING ? SHORT * 1.6 : SHORT + (HIGH - SHORT) * grown * wither * (last === cuts[2] ? .4 : 1), bales: since >= LIE[0] && since < LIE[1], tracks: Math.max(0, 1 - since / TRACKS) };
}

/** Bales wrapped in the last cut before the winter are fed until the grass grows again: share of a stack that is left */
export function stackOn(day, z) {
  const first = CUTS[0] + (latitude(z) - 36.5) * 4 + LIE[1];
  if (day >= first) return day < 330 ? 1 : 1 - (day - 330) / 120;
  return Math.max(0, .7 * (1 - day / 105));
}
