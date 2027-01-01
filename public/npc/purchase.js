// What somebody carries out of a shop: a cup from a cafe, a bottle or a bag from a convenience store, flowers, a cake box.
// The shares are estimates, not counts: a large part leaves with nothing to see, because they ate there, bought something for the
// pocket or only looked. No real brand: plain colours. Few colours on purpose, since each one is a shape of its own to build.
import { SLEEVE } from './walk-style.js';

const KRAFT = '#c7a479', WHITE = '#e9e8e2', CREAM = '#e9e4d8';
// [share in percent, prop of public/people, colour, sbg code of the simple figures (2, 3 a bag, 4, 5 a cup), drunk on the way]
const TAKEAWAY = [[1, 'grocery-bag', WHITE, 2], [1, 'shopping-bag', KRAFT, 3]];
const of = (share, list) => list.map(x => [x[0] * share / list.reduce((n, y) => n + y[0], 0), ...x.slice(1)]);
export const LEAVES = {
  cafe: [[74, 'cup'], [8, 'shopping-bag', KRAFT, 3]],
  conv: [[14, 'bottle', '#3d86c6', 4, true], [9, 'can', '#c23a35', 4, true], [7, 'carton', '#f0cf57', 4, true], [6, 'cup-iced', null, 4, true], [6, 'snack-bag', '#e0a52c', 4], [22, 'grocery-bag', WHITE, 2]],
  bakery: [[56, 'shopping-bag', CREAM, 3], [14, 'cake-box', '#d98a96', 3]],
  flower: [[68, 'bouquet', '#e58aa0', 4], [12, 'flower-pot', '#e6b73a', 4]],
  pharm: [[34, 'flat-pack', '#dfe7ea', 4], [16, 'grocery-bag', WHITE, 2]],
  book: [[30, 'shopping-bag', KRAFT, 3], [12, 'book-shut', '#2f5d7c', 4]],
  cloth: [[22, 'shopping-bag', CREAM, 3], [16, 'shopping-bag', '#26282c', 3]],
  chicken: of(60, TAKEAWAY), burger: of(45, TAKEAWAY), snack: of(45, TAKEAWAY), food: of(12, TAKEAWAY), noodle: of(8, TAKEAWAY), meat: of(6, TAKEAWAY),
};

// { id, colour, code, sip } or null. kind: the shop kinds of public/data/city-interact.json. r: a number from 0 to 1.
export function purchase(kind, r, cold = SLEEVE.value >= 1) {
  let left = r * 100;
  for (const [share, id, colour, code, sip] of LEAVES[kind] || []) {
    if (left >= share) { left -= share; continue; }
    if (id !== 'cup') return { id, colour, code, sip: !!sip, who: null };
    const iced = left / share < (cold ? .4 : .75);          // the same share as takeoutCup() in walk-style.js
    return { id: iced ? 'cup-iced' : 'cup', colour: undefined, code: iced ? 4 : 5, sip: true, who: null };
  }
  return null;
}
