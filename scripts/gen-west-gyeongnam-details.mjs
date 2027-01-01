#!/usr/bin/env node
// West Gyeongnam landmarks with close-up detail.
// Plans: OpenStreetMap footprints (ODbL) in public/korea for the hospital, water museum, airport and market.
// Facts: encykorea.aks.ac.kr E0037517 (lion lantern 2.31 m) and E0037516 (pagoda 3.8 m),
// koreascience.kr JAKO201020733098169 (hall podium 16.16 x 15.45 m, column plan), khan.co.kr 201603310912001
// (market of tiled and thatched halls), knnews.co.kr 539449 (Jeongamnu, 1935, three by two bays),
// ktriptips.com 2554550 (water museum, two floors and terrace).
// Estimated: all facades, roof shapes, colours and storey heights, hospital massing on its plot, airport roof,
// temple terraces and axis angle, which market plot has which roof, pavilion sizes and the river rock.
// Usage: node scripts/gen-west-gyeongnam-details.mjs [id ...]
import { createLeveled, exportLeveled } from './lib/leveled-kit.mjs';

const wall = { flat: true, matte: { rough: .7, metal: .05 }, emissive: [1, .86, .62] };
const make = {
  'hospital-gnuh-jinju': [wall, async L => (await import('./lib/west-gyeongnam/hospital.mjs')).hospital(L)],
  'dam-namgang': [{ ...wall, matte: { rough: .68, metal: .06 } }, async L => (await import('./lib/west-gyeongnam/water-museum.mjs')).waterMuseum(L)],
  'airport-sacheon-terminal': [{ ...wall, matte: { rough: .62, metal: .08 } }, async L => (await import('./lib/west-gyeongnam/airport.mjs')).airport(L)],
  'ruin-hapcheon-yeongamsaji': [{ flat: true, matte: { rough: .9, metal: 0 } }, async L => (await import('./lib/west-gyeongnam/yeongamsaji.mjs')).yeongamsaji(L)],
  'county-hadong-hwagae-market': [{ flat: true, matte: { rough: .86, metal: 0 }, emissive: [1, .8, .5] }, async L => (await import('./lib/west-gyeongnam/hwagae-market.mjs')).hwagaeMarket(L)],
  'pavilion-uiryeong-jeongamnu': [{ flat: true, matte: { rough: .82, metal: 0 }, emissive: [1, .8, .5] }, async L => (await import('./lib/west-gyeongnam/jeongamnu.mjs')).jeongamnu(L)],
};
const ids = process.argv.slice(2);
for (const id of ids.length ? ids : Object.keys(make)) {
  if (!make[id]) throw Error(`unknown id ${id}`);
  const [opt, build] = make[id], L = createLeveled({ seed: 7, ...opt });
  await build(L);
  console.log(JSON.stringify(await exportLeveled(L, id)));
}
