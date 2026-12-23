#!/usr/bin/env node
/**
 * Ulsan landmarks, each with its own model (standard version plus close-up detail).
 * Use: node scripts/gen-ulsan-details.mjs [id ...]
 *
 * Plans and positions: OpenStreetMap footprints (ODbL) as held in public/korea and
 * public/props-ext/station-halls.json. Ground: Terrarium elevation tiles.
 *  ulsan-bridge-observatory   63 m, 4 floors, terrace on 2, glass ring on 3, open deck on 4:
 *    https://www.sidae.com/article/2019110115248031046 ; place: https://info.koreacharts.com/tour/2612976/contents.html
 *    Estimated: place of the shaft on the plan, shaft width, head profile, colours.
 *  ulsan-munsu-stadium        opened 2001, 43,544 seats. Estimated: roof and mast heights, bay count, seat colours.
 *  ulsan-ganjeolgot-lighthouse 17 m octagonal tower of 2001, grey lantern roof; 5 m old lantern on an octagonal base just south:
 *    https://ibiblio.org/lighthouse/krulsa.htm . Estimated: tower place on the hall, hall heights, postbox place and colours.
 *  ulsan-ulgi-lighthouse      old tower 1906, 6 m, two stage octagon with double gallery; new tower 24 m, octagon, candlestick form:
 *    https://en.wikipedia.org/wiki/Ulgi_Lighthouse , https://ibiblio.org/lighthouse/krulsa.htm . Estimated: profiles, porch, yard wall.
 *  civic-ulsan-city-hall      footprint and 47.5 m from the map data. Estimated: massing above the plan, facade grid.
 *  station-ktx-ulsan          two floors, crane form: https://encykorea.aks.ac.kr/Article/E0081099 . Estimated: heights, roof curve.
 *  airport-ulsan-terminal     8,886 m2, December 1997: https://encykorea.aks.ac.kr/Article/E0068324 . Estimated: heights, facade, roof curve.
 */
import { createLeveled, exportLeveled } from './lib/leveled-kit.mjs';
import { observatory } from './lib/ulsan/observatory.mjs';
import { ganjeolgot, ulgi } from './lib/ulsan/lighthouses.mjs';
import { munsu } from './lib/ulsan/munsu.mjs';
import { cityHall } from './lib/ulsan/city-hall.mjs';
import { station } from './lib/ulsan/station.mjs';
import { airport } from './lib/ulsan/airport.mjs';

const MODELS = {
  'ulsan-bridge-observatory': [observatory, { emissive: [.75, .88, 1], seed: 11 }],
  'ulsan-munsu-stadium': [munsu, { emissive: [1, .95, .82], seed: 12, matte: { rough: .62 } }],
  'ulsan-ganjeolgot-lighthouse': [ganjeolgot, { emissive: [1, .86, .58], seed: 13 }],
  'ulsan-ulgi-lighthouse': [ulgi, { emissive: [1, .86, .58], seed: 14 }],
  'civic-ulsan-city-hall': [cityHall, { emissive: [1, .87, .64], seed: 15 }],
  'station-ktx-ulsan': [station, { emissive: [1, .9, .72], seed: 16, matte: { rough: .5 } }],
  'airport-ulsan-terminal': [airport, { emissive: [1, .9, .72], seed: 17, matte: { rough: .55 } }],
};

const pick = process.argv.slice(2);
for (const id of pick.length ? pick : Object.keys(MODELS)) {
  const [build, opts] = MODELS[id], L = createLeveled(opts);
  build(L);
  console.log(JSON.stringify(await exportLeveled(L, id)));
}
