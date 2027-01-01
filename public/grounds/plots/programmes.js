// What grows in a bed of an allotment on a day. The crops that are also grown in fields, their dates in the south and the north and their colours come from
// countryside/dryfield (crops.js names the sources, most of them of the Rural Development Administration, RDA). Only what is grown in gardens alone is added:
//   Lettuce: the best time to sow it outdoors is early and middle April, it is picked for some two months (RDA webzine 2020-06).
//   Kimchi cabbage in gardens: set out from the middle of August to early September, lifted in the middle and end of November; against insects it stands under
//     a tunnel of fleece in its first month (RDA webzine 2021-08; RDA press release of 2016-08-26 on autumn gardens).
// ESTIMATED: tomatoes from early May to early August, the shares of the programmes, which beds lie under film.
import { CROPS } from '../../countryside/dryfield/crops.js';
import { northness, stateOf } from '../../countryside/dryfield/calendar.js';
import { dryStand } from '../../countryside/dryfield/look.js';

const TUNNEL = 28; // days
const SRGB = 1 / 2.2;

/** First and last day in the south and the days by which the north is later; the first crop of a programme only */
const OWN = {
  lettuce: { from: 98, to: 172, later: 8, full: 40, tall: .2, cover: .85, colours: [[.47, .6, .27], [.42, .24, .2]], film: .5 },
  tomato: { from: 121, to: 214, later: 6, full: 60, tall: 1.45, cover: .8, colours: [[.27, .41, .2]], film: .9 },
};

/** [programme, share] */
export const PROGRAMMES = [
  ['pepper', 6], ['lettuce+cabbage', 3], ['lettuce+radish', 2], ['potato+cabbage', 2], ['potato+radish', 1], ['potato+perilla', 2], ['sweetPotato', 4],
  ['garlic+soybean', 2], ['garlic+perilla', 1], ['onion+soybean', 2], ['tomato+cabbage', 3], ['scallion', 2], ['maize+cabbage', 1], ['perilla', 2],
];
const ALL = PROGRAMMES.reduce((s, [, w]) => s + w, 0);

/** draw: 0 to 1 */
export function programmeOf(draw) {
  let left = draw * ALL;
  for (const [name, w] of PROGRAMMES) if ((left -= w) < 0) return name;
  return PROGRAMMES[0][0];
}

function own(name, day, k, t) {
  const c = OWN[name];
  const from = c.from + c.later * k + 6 * t;
  if (day < from || day > c.to + c.later * k) return null;
  const grown = Math.max(.15, Math.min(1, (day - from) / c.full));
  return { crop: name, grown, height: c.tall * grown, cover: c.cover * grown, colour: c.colours[Math.floor(t * 97) % c.colours.length], film: c.film };
}

/** { crop or null, grown 0 to 1, height, cover, colour, film (share), tunnel, soil } of a bed. t: draw of the bed between 0 (first of its neighbours) and 1 */
export function bedOn(programme, lat, t, day) {
  const first = programme.split('+')[0];
  const garden = OWN[first];
  const found = garden && own(first, day, northness(lat), t);
  const rest = garden ? programme.split('+')[1] : programme;
  const now = stateOf(rest, lat, t, day);
  const s = dryStand(rest, lat, t, day, 'brown');
  const soil = s.ground.map(v => v ** SRGB);
  if (found) return { ...found, tunnel: false, soil };
  if (!now.crop) return { crop: null, grown: 0, height: 0, cover: 0, colour: null, film: s.film, tunnel: false, soil };
  return {
    crop: now.crop, grown: Math.min(1, s.height / CROPS[now.crop].tall), height: s.height, cover: s.cover, colour: s.plant.map(v => v ** SRGB), film: s.film,
    tunnel: (now.crop === 'cabbage' || now.crop === 'radish') && now.age < TUNNEL, soil,
  };
}
