// What the year does on the hills. Days count from 0 (1 January).
// Sources: fire seasons of the Korea Forest Service, 1 February to 15 May and 1 November to 15 December (korea.kr, gg.go.kr; dry years start earlier).
//   Sap runs from the middle of February to the end of March (Choi et al. 2010 on Hamyang, Moon et al. 2004 on Jirisan: 21 February to 20 March).
//   Log grown shiitake fruit in April to June and September to November (Korea Forest Service handbook on forest products, chapter shiitake).
// ESTIMATED: the days grass turns, the cutting of graves in the four weeks before Chuseok (its date moves between 7 September and 8 October),
//   chestnut bloom in June and harvest from September to the middle of October, rice and garlic on the terraces of the south coast.
import { mix } from '../../nature/kit.js';

const between = (day, from, to) => day >= from && day <= to;
const ramp = (day, from, to) => Math.max(0, Math.min(1, (day - from) / (to - from)));

export const fireSeason = day => between(day, 31, 134) || between(day, 304, 348);
export const sapRuns = day => between(day, 45, 89);
export const fruiting = day => between(day, 95, 175) || between(day, 248, 325);
export const netsOut = day => between(day, 243, 292);
export const strawHats = day => day >= 320 || day <= 75;
export const rains = day => between(day, 172, 250);

/** Share of straw in the turf: 0 green, 1 the pale brown of winter */
export const straw = day => (day < 200 ? 1 - ramp(day, 82, 125) : ramp(day, 285, 322));

const GREEN = [.38, .49, .22];
const PALE = [.62, .56, .39];
export const turf = day => mix(GREEN, PALE, straw(day));

/** Height of the grass on a grave in metres. It grows from May and is cut once, on a day of late August or September that differs by family (0 to 1) */
export function grass(day, family) {
  const cut = 238 + Math.floor(24 * family);
  if (day >= cut || day < 120) return .05;
  return .05 + .4 * ramp(day, 120, 225);
}

/** Flowers are left at the great days: Hansik in early April and Chuseok */
export const visited = day => between(day, 94, 108) || between(day, 252, 285);

/** Crop of a terrace: { colour, tall (m) }. Rice in summer, garlic through the winter where it is grown, stubble between */
export function terraceCrop(day, garlic) {
  if (between(day, 155, 282)) return { colour: mix([.36, .56, .2], [.78, .64, .25], ramp(day, 235, 268)), tall: .2 + .6 * ramp(day, 155, 225) };
  if (garlic && (day > 290 || day < 148)) return { colour: [.33, .5, .27], tall: day > 290 ? .15 : .2 + .35 * ramp(day, 45, 130) };
  return { colour: [.62, .54, .36], tall: .1 };
}
