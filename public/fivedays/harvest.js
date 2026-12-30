// The sign and the first offer share a crop even at the edge of a harvest.
import { hash } from '../nature/kit.js';
import { onSale } from '../countryside/roadside/crops.js';

const EVERYWHERE = [
  ['apple', 'tangerine', 'strawberry'], ['apple', 'tangerine', 'strawberry'], ['apple', 'strawberry', 'tangerine'], ['strawberry', 'chamoe', 'apple'], ['chamoe', 'strawberry', 'chamoe'],
  ['chamoe', 'watermelon', 'plum'], ['peach', 'watermelon', 'corn'], ['grape', 'peach', 'watermelon'], ['apple', 'grape', 'pear'], ['apple', 'persimmon', 'pear'],
  ['persimmon', 'apple', 'tangerine'], ['tangerine', 'apple', 'pear'],
];
const FRUIT = new Set(['chamoe', 'watermelon', 'melon', 'corn', 'strawberry', 'grape', 'peach', 'plum', 'pear', 'apple', 'persimmon', 'jujube', 'tangerine', 'yuja']);

export function displayCrops(region, month, day, seed) {
  const county = region.county.split(' ')[0];
  const own = onSale({ sido: region.sido, county }, day, hash(seed, 1, 51));
  const list = [...EVERYWHERE[month - 1]];
  if (FRUIT.has(own)) list[0] = own;
  return list;
}
