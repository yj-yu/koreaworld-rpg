#!/usr/bin/env node
// Andong and north Gyeongbuk landmarks with close-up detail.
// Usage: node scripts/gen-andong-details.mjs [id ...]
// Plans: OpenStreetMap footprints (ODbL) in public/korea where the building is mapped.
// Facts: Encyclopedia of Korean Culture (encykorea.aks.ac.kr E0034644, E0034626,
// E0019388, E0014719, E0038725), cerik.re.kr/board/debate/1432 (Wolyeonggyo 387 m
// by 3.6 m, 15 piers), imaeil.com 2015-11-20 (provincial office, seven floors).
// Everything else (bay widths, column and roof heights, colours, joinery) is estimated.
import { exportLeveled } from './lib/leveled-kit.mjs';
import { rewind } from './lib/andong/hanok.mjs';

const make = {
  'andong-wolyeonggyo': async () => (await import('./lib/andong/wolyeonggyo.mjs')).wolyeonggyo(),
  'civic-gyeongbuk-office': async () => (await import('./lib/andong/province-office.mjs')).provinceOffice(),
  'fort-mungyeong-juheulgwan': async () => (await import('./lib/andong/juheulgwan.mjs')).juheulgwan(),
  'ancient-andong-seokbinggo': async () => (await import('./lib/andong/seokbinggo.mjs')).seokbinggo(),
  'ruin-andong-beopheungsaji-pagoda': async () => (await import('./lib/andong/brick-pagoda.mjs')).brickPagoda(),
  'station-city-andong': async () => (await import('./lib/andong/station.mjs')).station(),
  'gyeongju-oksanseowon': async () => (await import('./lib/andong/oksan.mjs')).oksan(),
  'npark-juwangsan-daejeonsa': async () => (await import('./lib/andong/daejeonsa.mjs')).daejeonsa(),
};
const ids = process.argv.slice(2);
for (const id of ids.length ? ids : Object.keys(make)) {
  if (!make[id]) throw Error(`unknown id ${id}`);
  const { L } = await make[id]();
  const r = await exportLeveled(rewind(L), id, { finish: L.finish });
  L.register?.(r);
  console.log(JSON.stringify(r));
}
