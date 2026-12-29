// What the season and the hour do at greenhouses, mushroom farms and cattle barns. Days count from 0 (1 January), as env.day does.
// Sources
//   Strawberries: planted in September, picked from late November to May or June, the beds rest in the hot months (Rural Development Administration, rda.go.kr
//     Nongsaro notes 2191 and 2194, webzine 2022/02).
//   Shiitake (Korea Forest Service, forest.go.kr imsan_02_01.pdf): oaks are felled from October to December and dried for one to four months; the spawn goes in from
//     early March in the south and late March in the middle of the country; the logs lie in low stacks until about the middle of May; mushrooms come by themselves
//     from April to June and from September to November.
// ESTIMATED: the temperature curve (a plain cosine near the Korean means), at which warmth vents and curtains move, hours of light, dates of the pepper crops,
//   how many bales are left, the months in which lime is strewn (the winter season of bird flu and foot and mouth disease), dates of flowers.
import { hash } from '../../nature/kit.js';
import { latitude } from '../field/calendar.js';
import { date, within } from '../roadside/calendar.js';

const { PI, cos, max, min } = Math;

/** Usual temperature outside in degrees at a day, hour and world z */
export function warmth({ day, hour }, z) {
  const year = 12.5 - 13.5 * cos(2 * PI * (day - 20) / 365) - 1.1 * (latitude(z) - 36);
  return year + 5 * cos(2 * PI * (hour - 15) / 24);
}

/** Ridge vents: 0 shut, 1 ajar, 2 wide open */
export function vents(now, z) {
  const t = warmth(now, z);
  return t >= 21 ? 2 : t >= 12 ? 1 : 0;
}
/** Sides of a tunnel are rolled up while it is mild */
export const sidesUp = (now, z) => warmth(now, z) >= 13;
/** Curtains and quilts keep the warmth in from dusk until the sun is on the house */
export const covered = (now, z) => (now.hour < 9 || now.hour >= 17) && warmth(now, z) < 9;
/** The part of the year with cold nights: quilts lie on the tunnels, rolled or spread */
export const quiltSeason = day => within(day, date(11, 10), date(3, 25));
/** White paint on the glass against the summer sun, on half of the houses */
export const whitewashed = (day, seed) => within(day, date(6, 10), date(8, 31)) && hash(seed, 3, 31) < .5;

/** Lamps lengthen the short days: before dawn and in the evening, in a third of the houses */
export const lit = ({ day, hour }, seed) => within(day, date(11, 1), date(2, 28)) && (hour >= 4 && hour < 7 || hour >= 18 && hour < 22) && hash(seed, 4, 31) < .35;

/** Sweet peppers under glass, 0 (cleared) to 3 (up to the wires). In the hills of Gangwon they grow through the summer, in the south through the winter */
export function peppers(day, sido) {
  const [from, days] = sido === '강원' ? [date(3, 1), 270] : [date(8, 25), 320];
  const age = (day - from + 365) % 365;
  return age > days ? 0 : min(3, 1 + Math.floor(age / 35));
}

/** Strawberries: 0 empty beds, 1 leaves, 2 fruit */
export function berries(day) {
  if (within(day, date(6, 5), date(9, 9))) return 0;
  return within(day, date(11, 25), date(6, 4)) ? 2 : 1;
}
/** Visitors pick from December to May, by day */
export const picking = ({ day, hour }) => within(day, date(12, 1), date(5, 31)) && hour >= 10 && hour < 17;

/** Logs beside the shade net: none, felled in winter, or stacked low with the new spawn in them */
export function pile(day, z) {
  const spawn = latitude(z) < 36 ? date(3, 5) : date(3, 25);
  if (within(day, date(10, 20), spawn - 1)) return 'felled';
  return within(day, spawn, date(5, 15)) ? 'spawned' : '';
}
export const mushrooms = day => within(day, date(4, 5), date(6, 25)) || within(day, date(9, 5), date(11, 15));

/** Full crates wait for the lorry in the morning */
export const crates = hour => (hour >= 6 && hour < 11 ? 2 : 1);

/** Round bales left, 0 to 1: rice straw is baled in October, grass in May, and both are fed all year */
export function bales(day) {
  const since = (day - date(10, 25) + 365) % 365;
  return max(.2, since < 200 ? 1 - since / 260 : .75 - (since - 200) / 300);
}
/** How full the compost shed is, 0 to 1. The fields take it in spring before ploughing and again in autumn */
export function compost(day) {
  const [from, days] = within(day, date(3, 25), date(9, 24)) ? [date(3, 25), 184] : [date(9, 25), 181];
  return .25 + .75 * ((day - from + 365) % 365) / days;
}
export const limed = day => within(day, date(10, 1), date(3, 15));
/** The loader is at work with its bucket up when the cattle are fed, else it stands with the bucket down */
export const feeding = hour => hour >= 6 && hour < 8 || hour >= 16 && hour < 18;

/** What flowers on the beds outside; '' while frost threatens. Tulips and lilies of Taean, carnations for the eighth of May, chrysanthemums in autumn */
export function flower(day, county) {
  if (within(day, date(11, 16), date(3, 19))) return '';
  if (within(day, date(9, 10), date(11, 15))) return 'chrysanthemum';
  if (county === '태안군') return within(day, date(4, 5), date(5, 10)) ? 'tulip' : within(day, date(6, 5), date(7, 20)) ? 'lily' : 'green';
  return within(day, date(4, 10), date(5, 10)) ? 'carnation' : within(day, date(5, 11), date(6, 30)) ? 'petunia' : 'green';
}

/** All that decides how a thing looks now, as short values; a site is built again when they change. now: { day, hour } with whole hours */
export function stateOf(shape, p, now) {
  const { day, hour } = now;
  switch (shape) {
    case 'glasshouse': return [vents(now, p.z), +covered(now, p.z), +lit(now, p.seed), peppers(day, p.sido), +whitewashed(day, p.seed)];
    case 'berryHouse': return [+sidesUp(now, p.z), berries(day), +lit(now, p.seed)];
    case 'berryStand': return [+picking(now)];
    case 'quiltTunnel': return [+sidesUp(now, p.z), quiltSeason(day) ? 1 + covered(now, p.z) : 0];
    case 'logRows': return [+mushrooms(day)];
    case 'logPile': return [pile(day, p.z)];
    case 'crates': return [crates(hour)];
    case 'bales': return [Math.ceil(bales(day) * 11)];
    case 'compostShed': return [Math.ceil(compost(day) * 4)];
    case 'entrance': return [+limed(day)];
    case 'loader': return [+feeding(hour)];
    case 'potBeds': return [flower(day, p.county)];
    case 'packing': return [+(hour >= 6 && hour < 12), flower(day, p.county)];
    default: return [];
  }
}
