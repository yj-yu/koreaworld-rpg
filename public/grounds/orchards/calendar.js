import { PICKED, YEAR, treePickingDay } from './year.js';
import { mix } from '../../nature/kit.js';
import { latitude } from '../../countryside/field/calendar.js';
import { SORTS, vineOn } from '../plots/vines.js';
import { FRUITS } from './fruits.js';

const COLOURS = 28; // days in which a fruit takes its colour
const YOUNG = [.42, .52, .24]; // unripe fruit, and leaves that have just come out
const BAG = { apple: [.62, .6, .55], pear: [.79, .7, .5], peach: [.86, .83, .66], grape: [.88, .87, .8] };

const { max, min } = Math;
const ramp = (day, a, b) => max(0, min(1, (day - a) / (b - a)));
const within = (day, a, b) => day >= a && day < b;

/** First day of the picking of one orchard. look: 0 to 15, the same for a whole orchard */
export function pickingOf(fruit, look) {
  const { name } = FRUITS[fruit];
  if (name === 'grape') return SORTS[look % 2].cut;
  return treePickingDay(name, look);
}

/** Days that spring is later at a place than at 36.5 degrees north, and autumn earlier */
const late = z => (latitude(z) - 36.5) * 4;

/**
 * How an orchard looks: leaf 0 to 1, colour of the leaves, bloom 0 to 1, fruit 0 to 1 (how much hangs), ripe 0 to 1 and its colour, bags (their colour or null),
 * picking, film (it lies on the ground), net (it is spread). z: south of the origin in metres
 */
export function orchardOn(fruit, look, day, z) {
  const kind = FRUITS[fruit];
  const plan = YEAR[kind.name];
  const [spring, autumn] = [late(z), late(z) * -.75];
  const start = pickingOf(fruit, look);
  const into = day < start - 200 ? day + 365 - start : day - start; // the picking of citrus reaches into the new year
  const picking = within(into, 0, PICKED);
  const setAt = plan.bloom !== undefined ? plan.bloom + spring + 28 : min(150, start - 70);
  const fruiting = into < 0 ? (day > setAt ? ramp(day, setAt, setAt + 50) : 0) : max(0, 1 - into / PICKED);
  const ripe = into < 0 ? ramp(into, -COLOURS, -4) : 1;
  const bagged = plan.bags && day >= plan.bags[0] && into < 0;
  const leaf = kind.evergreen ? 1 : ramp(day, plan.leaf[0] + spring, plan.leaf[1] + spring) * (1 - ramp(day, plan.fall[0] + 12 + autumn, plan.fall[1] + autumn));
  const fresh = kind.evergreen ? ramp(day, 105, 125) * (1 - ramp(day, 135, 165)) * .35 : 1 - ramp(day, plan.leaf[0] + spring, plan.leaf[1] + spring + 12);
  const turned = kind.evergreen ? 0 : ramp(day, plan.fall[0] - 8 + autumn, plan.fall[1] - 8 + autumn);
  return {
    leaf, bloom: plan.bloom === undefined ? 0 : max(0, 1 - Math.abs(day - plan.bloom - spring) / (kind.name === 'chestnut' ? 11 : 9)),
    colour: mix(mix(kind.leaf, YOUNG, fresh * .7), kind.autumn || kind.leaf, turned),
    fruit: fruiting, ripe, fruitColour: mix(YOUNG, kind.fruit, ripe),
    bags: bagged ? BAG[kind.name] : null,
    picking,
    film: kind.name === 'apple' && within(into, -26, PICKED),
    net: within(day, 105, 315),
    cover: kind.form === 'roofed' && vineOn(look % 2, day, max(0, spring)).film,
  };
}
