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
 *  civic-ulsan-ueco           Korea Tourism Organization photos in the Blender source. Heights, roof, entrance and lights are estimates.
 *  arts-ulsan-culture         1,484 and 472 seat halls, central steps between two plazas (ko.wikipedia). Estimated: heights, roofs, facade, columns.
 *  terminal-ulsan             see the Blender source for the front entrance. Bay spacing, apron and lighting estimated.
 *  hospital-ulsan-univ        footprints and 34.5 m, 41 m from the map data. Estimated: floors, facade, canopy, helipad place, bridges.
 *  ulsan-sinjeong-market      two storey shop building and a 170 m arcade of 2010 (en.wikipedia). Estimated: which street and block, all forms.
 *  beach-ulsan-jinha          a stand-in for the beach front: every form and its exact place are estimated.
 */
import { createLeveled, exportLeveled } from './lib/leveled-kit.mjs';
import { observatory } from './lib/ulsan/observatory.mjs';
import { ganjeolgot, ulgi } from './lib/ulsan/lighthouses.mjs';
import { munsu } from './lib/ulsan/munsu.mjs';
import { cityHall, writeCityHall } from './lib/ulsan/city-hall.mjs';
import { station } from './lib/ulsan/station.mjs';
import { airport } from './lib/ulsan/airport.mjs';
import { ueco } from './lib/ulsan/ueco.mjs';
import { lightUeco } from './lib/ulsan/ueco-light.mjs';
import { registerFiles } from './watermark-assets.mjs';
import { writeUecoWalk } from './lib/ulsan/ueco-walk.mjs';
import { arts } from './lib/ulsan/arts.mjs';
import { terminal, lightTerminal, registerTerminal } from './lib/ulsan/bus-terminal.mjs';
import { hospital } from './lib/ulsan/hospital.mjs';
import { market } from './lib/ulsan/market.mjs';
import { jinha } from './lib/ulsan/jinha.mjs';

const MODELS = {
  'ulsan-bridge-observatory': [observatory, { emissive: [.75, .88, 1], seed: 11 }],
  'ulsan-munsu-stadium': [munsu, { emissive: [1, .95, .82], seed: 12, flat: true, matte: { rough: .62 } }],
  'ulsan-ganjeolgot-lighthouse': [ganjeolgot, { emissive: [1, .86, .58], seed: 13 }],
  'ulsan-ulgi-lighthouse': [ulgi, { emissive: [1, .86, .58], seed: 14 }],
  'civic-ulsan-city-hall': [cityHall, { emissive: [1, .87, .64], seed: 15 }],
  'station-ktx-ulsan': [station, { emissive: [1, .9, .72], seed: 16, matte: { rough: .5 } }],
  'airport-ulsan-terminal': [airport, { emissive: [1, .9, .72], seed: 17, flat: true, matte: { rough: .55 } }],
  'civic-ulsan-ueco': [ueco, { emissive: [1, .9, .72], seed: 18, flat: true, matte: { rough: .5 } }],
  'arts-ulsan-culture': [arts, { emissive: [1, .87, .64], seed: 19, flat: true }],
  'terminal-ulsan': [terminal, { emissive: [1, .93, .8], seed: 20, flat: 'all', matte: { rough: .6 } }],
  'hospital-ulsan-univ': [hospital, { emissive: [1, .93, .8], seed: 21, flat: true, matte: { rough: .6 } }],
  'ulsan-sinjeong-market': [market, { emissive: [1, .9, .68], seed: 22, flat: true }],
  'beach-ulsan-jinha': [jinha, { emissive: [1, .9, .68], seed: 23, flat: true }],
};

const pick = process.argv.slice(2);
for (const id of pick.length ? pick : Object.keys(MODELS)) {
  const [build, opts] = MODELS[id], L = createLeveled(opts);
  build(L);
  if (id === 'civic-ulsan-city-hall') {
    const result = await writeCityHall(L);
    registerFiles(['public/models/heroes/'+id+'.glb']);
    console.log(JSON.stringify(result));
    continue;
  }
  console.log(JSON.stringify(await exportLeveled(L, id, { finish: id === 'civic-ulsan-ueco' ? lightUeco : id === 'terminal-ulsan' ? lightTerminal : undefined })));
  if (id === 'terminal-ulsan') registerTerminal();
  if (id === 'civic-ulsan-ueco' || id === 'terminal-ulsan') {
    if (id === 'civic-ulsan-ueco') writeUecoWalk();
    registerFiles(['public/models/heroes/'+id+'.glb']);
  }
}
