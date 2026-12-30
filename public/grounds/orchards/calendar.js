// The year of the orchards: blossom, leaves, bags, colour, harvest, bare wood. Pure rules. Days of the year, 0 to 365, for 36.5 degrees north.
// Sources
//   Full bloom: apple 18 to 24 April by variety, Fuji about the 20th (Rural Development Administration, rda.go.kr middlePopOpenPopNongsaroDBView.do?no=2038);
//     pear in Ulsan, Naju and Sangju in the week of 8 to 14 April 2024, apple in Geochang, Gunwi and Chungju in that of the 15th to 21st (National Institute of Horticultural
//     and Herbal Science, newsseoul.co.kr/news/view/1065583818441961); peach in Cheongdo 2 to 4 April 2024, 7 to 9 days early (kbmaeil.com/article/202403100387054).
//   Colour of late apples: leaves are picked off round the fruit from late September, a last time 5 to 7 days before the harvest (rda.go.kr, same page, no=1445).
//   Harvest of apple, pear, peach and persimmon: ripe() of public/nature/farmland-plan.js, which the pickers of public/countryside/people follow too.
//   Citrus: early satsumas are cut in November and December (Jeju agricultural service, agri.jeju.go.kr hardship.htm seq=53104). Yuja: 11 November to early
//     December (Wando, news.tf.co.kr/read/ogmeta/1980686.htm).
//   Grapes: ../plots/vines.js.
// ESTIMATED: all days not named here, four days later in spring and three earlier in autumn for each degree north, the days of bags, film and nets, that an orchard is picked in 16 days.
import { mix } from '../../nature/kit.js';
import { latitude } from '../../countryside/field/calendar.js';
import { SORTS, vineOn } from '../plots/vines.js';
import { FRUITS } from './fruits.js';

const PICKED = 16;  // days from the first to the last picking of one orchard
const COLOURS = 28; // days in which a fruit takes its colour
const YOUNG = [.42, .52, .24]; // unripe fruit, and leaves that have just come out
const BAG = { apple: [.62, .6, .55], pear: [.79, .7, .5], peach: [.86, .83, .66], grape: [.88, .87, .8] };

// bloom: full bloom, leaf: from bud to full leaf, fall: from the first yellow leaf to the last, bags: from, to (or to the harvest), pick: first and last day of the season
const YEAR = {
  apple: { bloom: 109, leaf: [100, 140], fall: [295, 325], pick: [255, 312] },
  pear: { bloom: 103, leaf: [102, 140], fall: [290, 322], bags: [152], pick: [245, 295] },
  peach: { bloom: 101, leaf: [104, 140], fall: [285, 316], bags: [148], pick: [185, 240] },
  persimmon: { leaf: [108, 146], fall: [295, 324], pick: [280, 335] },
  grape: { leaf: [106, 160], fall: [285, 320], bags: [168], pick: [225, 280] },
  citrus: { pick: [300, 392] },
  yuja: { pick: [311, 345] },
  chestnut: { bloom: 164, leaf: [106, 142], fall: [288, 326], pick: [248, 290] },
  plum: { bloom: 76, leaf: [92, 130], fall: [285, 318], pick: [150, 178] },
  jujube: { leaf: [122, 158], fall: [280, 308], pick: [265, 296] },
  mulberry: { leaf: [106, 142], fall: [292, 322], pick: [152, 176] },
  kiwi: { leaf: [104, 146], fall: [305, 330], pick: [290, 318] },
  fig: { leaf: [108, 146], fall: [298, 326], pick: [226, 300] },
  berry: { bloom: 112, leaf: [104, 138], fall: [290, 326], pick: [160, 205] },
};

const { max, min } = Math;
const ramp = (day, a, b) => max(0, min(1, (day - a) / (b - a)));
const within = (day, a, b) => day >= a && day < b;

/** First day of the picking of one orchard. look: 0 to 15, the same for a whole orchard */
export function pickingOf(fruit, look) {
  const { name } = FRUITS[fruit];
  const [from, to] = YEAR[name].pick;
  if (name === 'grape') return SORTS[look % 2].cut;
  // most apples are Fuji, which is cut last, a few are sorts for Chuseok
  const draw = name === 'apple' ? (look < 4 ? look / 3 * .2 : .85 + (look - 4) / 11 * .15) : look / 15;
  return Math.round(from + draw * max(0, to - from - PICKED));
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
