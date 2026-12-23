// Landmark models around Changwon, Miryang, Jinju and Gimhae, built in true world axes (x east, z south).
// node scripts/gen-changwon-details.mjs [id ...]
// Plans: building footprints and road lines of the shipped map (OpenStreetMap and Overture, ODbL; public road address data).
// Facts per place are listed with each recipe below. Heights, bay sizes, colours and lights without a source are estimated.
import { createLeveled, exportLeveled } from './lib/leveled-kit.mjs';
import { wind } from './lib/changwon/giwa.mjs';
import { yeongnamnu } from './lib/changwon/yeongnamnu.mjs';
import { ballpark } from './lib/changwon/ballpark.mjs';
import { ceco } from './lib/changwon/ceco.mjs';
import { gyeongnam, changwon } from './lib/changwon/civic.mjs';
import { jeodo } from './lib/changwon/jeodo.mjs';
import { jinju } from './lib/changwon/jinju.mjs';
import { gimhae } from './lib/changwon/gimhae.mjs';
import { jungang } from './lib/changwon/jungang.mjs';

const RECIPES = {
  // Two storeys, 5 by 4 bays, double eaves, hipped and gabled roof, a stepped west annex: https://encykorea.aks.ac.kr/Article/E0020424
  'miryang-yeongnamnu': { build: yeongnamnu, opts: { matte: { rough: .82, metal: 0 }, emissive: [1, .74, .42] } },
  // Field 101, 123, 122 m, fence 3.3 m, 22,112 seats, opened 2019: https://en.wikipedia.org/wiki/Changwon_NC_Park
  // The 33.1 by 18 m screen, the axis and the deck layout are estimated.
  'changwon-masan-baseball': { build: ballpark, opts: { matte: { rough: .8, metal: .02 }, emissive: [.95, .95, 1] } },
  // Opened 2005, 7,827 m2 of exhibition space with a 10 m ceiling, 8 m convention hall, third floor conference hall:
  // https://www.cvent.com/venues/ko-KR/changwon/convention-center/changwon-exhibition-and-convention-center/venue-002f82d1-d4bc-47c5-aa38-ce8ed24a5fa2
  'changwon-ceco': { build: ceco, opts: { emissive: [1, .88, .68] } },
  // Plan of the long slab, its three forecourts and the rear offices from the map footprints. Storeys and front are estimated.
  'civic-gyeongnam-office': { build: gyeongnam, opts: { emissive: [1, .9, .7] } },
  // 170 m long, 3 m wide, 13.5 m over the sea, 1980s: https://sports.khan.co.kr/article/200610252200183
  // 80 m glass floor with lights, no steel overhead in the middle: https://knnews.co.kr/news/articleView.php?idxno=1210062
  // Truss panels, piers and stair are estimated. The deck climbs 3 percent toward the island to meet the game terrain.
  'sky-changwon-jeodo-bridge': { build: jeodo, opts: { emissive: [.85, .92, 1] } },
  // Three halls in a row after the Jinju guest house, middle hall with side wings: https://m.go.seoul.co.kr/news/2011/03/29/20110329014009
  'station-city-jinju': { build: jinju, opts: { matte: { rough: .82, metal: 0 }, emissive: [1, .86, .62] } },
  // Black brick, one storey below and three above ground: https://m.go.seoul.co.kr/news/2017/01/24/20170124017008
  // Square outline from the map footprint; the drum size, steel ring, entrance side and heights are estimated.
  'gimhae-national-museum': { build: gimhae, opts: { matte: { rough: .85, metal: .04 }, emissive: [1, .84, .58] } },
  // Bent plan open to the round plaza from the map footprint. Storeys, front and porch are estimated.
  'civic-changwon-city-hall': { build: changwon, opts: { emissive: [1, .9, .72] } },
  // Two storeys above ground were planned in 2009: https://itwiki.kr/w/%EC%B0%BD%EC%9B%90%EC%A4%91%EC%95%99%EC%97%AD
  // Hall plan from the map footprint. The roof wave, front and heights are estimated.
  'station-ktx-changwon-jungang': { build: jungang, opts: { emissive: [.96, .95, .86] } },
};

const ids = process.argv.slice(2);
for (const id of ids.length ? ids : Object.keys(RECIPES)) {
  const { build, opts } = RECIPES[id], L = createLeveled(opts);
  build(L); wind(L);
  console.log(JSON.stringify(await exportLeveled(L, id)));
}
