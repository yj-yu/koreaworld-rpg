// Landmark models around Changwon, Miryang, Jinju and Gimhae, built in true world axes (x east, z south).
// node scripts/gen-changwon-details.mjs [id ...]
// Plans: building footprints and road lines of the shipped map (OpenStreetMap and Overture, ODbL; public road address data).
// Facts per place are listed with each recipe below. Heights, bay sizes, colours and lights without a source are estimated.
import { createLeveled, exportLeveled } from './lib/leveled-kit.mjs';
import { wind } from './lib/changwon/giwa.mjs';
import { yeongnamnu } from './lib/changwon/yeongnamnu.mjs';
import { ballpark } from './lib/changwon/ballpark.mjs';
import { writeCeco } from './lib/changwon/ceco.mjs';
import { gyeongnam } from './lib/changwon/civic.mjs';
import { changwonHall } from './lib/r8-coast/changwon-hall.mjs';
import { jeodo } from './lib/changwon/jeodo.mjs';
import { jinju, jinjuLight } from './lib/changwon/jinju.mjs';
import { gimhae } from './lib/changwon/gimhae.mjs';
import { jungang } from './lib/changwon/jungang.mjs';
import { writeArtHall } from './lib/changwon/arthall.mjs';
import { masan } from './lib/changwon/masan.mjs';
import { yongji } from './lib/changwon/yongji.mjs';
import { pnuh } from './lib/changwon/pnuh.mjs';
import { busterm } from './lib/changwon/busterm.mjs';
import { bakeTerminalLight } from './lib/terminal-light.mjs';
import { terminalAngle, writeTerminalWalk } from './lib/changwon/busterm-walk.mjs';
import { court } from './lib/changwon/court.mjs';

const RECIPES = {
  // Two storeys, 5 by 4 bays, double eaves, hipped and gabled roof, a stepped west annex: https://encykorea.aks.ac.kr/Article/E0020424
  'miryang-yeongnamnu': { build: yeongnamnu, opts: { matte: { rough: .82, metal: 0 }, emissive: [1, .74, .42] } },
  // Field 101, 123, 122 m, fence 3.3 m, 22,112 seats, opened 2019: https://en.wikipedia.org/wiki/Changwon_NC_Park
  // The 33.1 by 18 m screen, the axis and the deck layout are estimated.
  'changwon-masan-baseball': { build: ballpark, opts: { matte: { rough: .8, metal: .02 }, emissive: [.95, .95, 1] } },
  // 1F public doors, 3F exhibition halls, 11F west block. Requires Blender 4.3.2.
  // https://www.ceco.co.kr/bbx/content.php?co_id=02_01
  'changwon-ceco': { write: writeCeco },
  // Plan of the long slab, its three forecourts and the rear offices from the map footprints. Storeys and front are estimated.
  'civic-gyeongnam-office': { build: gyeongnam, opts: { emissive: [1, .9, .7] } },
  // 170 m long, 3 m wide, 13.5 m over the sea, 1980s: https://sports.khan.co.kr/article/200610252200183
  // 80 m glass floor with lights, no steel overhead in the middle: https://knnews.co.kr/news/articleView.php?idxno=1210062
  // Truss panels, piers and stair are estimated. The deck climbs 3 percent toward the island to meet the game terrain.
  'sky-changwon-jeodo-bridge': { build: jeodo, opts: { emissive: [.85, .92, 1] } },
  // Three halls in a row after the Jinju guest house, middle hall with side wings: https://m.go.seoul.co.kr/news/2011/03/29/20110329014009
  'station-city-jinju': { build: jinju, finish: jinjuLight, opts: { flat: 'all', matte: { rough: .82, metal: 0 } } },
  // Black brick, one storey below and three above ground: https://m.go.seoul.co.kr/news/2017/01/24/20170124017008
  // Square outline from the map footprint; the drum size, steel ring, entrance side and heights are estimated.
  'gimhae-national-museum': { build: gimhae, opts: { matte: { rough: .85, metal: .04 }, emissive: [1, .84, .58] } },
  // Bent plan from the map footprint, front after a photo on Wikimedia Commons. Heights and rear are estimated.
  'civic-changwon-city-hall': { build: changwonHall, opts: { emissive: [1, .9, .72] } },
  // Two storeys above ground were planned in 2009: https://itwiki.kr/w/%EC%B0%BD%EC%9B%90%EC%A4%91%EC%95%99%EC%97%AD
  // Hall plan from the map footprint. The roof wave, front and heights are estimated.
  'station-ktx-changwon-jungang': { write: jungang },
  // Main hall, small hall, seven exhibition rooms and the position: https://info.koreacharts.com/tour/130244/contents.html
  // About 12,000 pyeong of floor in all, opened 2000: https://knnews.co.kr/news/articleView.php?idxno=240146
  // Outline and top height from the map. Stage tower, roof slope, lobby front and materials are estimated.
  'culture-changwon-seongsan': { write: writeArtHall },
  // L shaped plan, 14.5 m top and the track lines under the rear hall from the map. Fronts, storeys, piers and colours are estimated.
  'station-city-masan': { build: masan, opts: { flat: true, matte: { rough: .7, metal: .05 }, emissive: [.98, .94, .84] } },
  // 1 km waterside path and a summer music fountain: https://www.ktriptips.com/kor/tourspot/2656383
  // The 15 m building on the bank is in the map (4.5 m high). Its front, the decks, shade ring and jet pattern are estimated.
  'lake-yongji-changwon': { build: yongji, opts: { flat: true, matte: { rough: .8, metal: .02 }, emissive: [.96, .93, .84] } },
  // Outlines of the five joined blocks and heights of 40, 26, 18.5 and 15 m from the map; opened 2008: https://medieus.com/sub_detail/hospital_detail.asp?hos_num=22
  // The 33 m street side ward, storeys, fronts, lobby, links, rooftops and colours are estimated.
  'hospital-yangsan-pnu': { build: pnuh, opts: { flat: true, matte: { rough: .72, metal: .04 }, emissive: [1, .94, .8] } },
  // On this site since 1989, about 16,000 m2 for the terminal: https://knnews.co.kr/news/articleView.php?idxno=411540
  // The Blender source cites the avenue view. Bay count, roof structure and heights are estimates.
  'terminal-changwon': { build: busterm, finish: (doc,id) => bakeTerminalLight(doc,id,terminalAngle), afterExport: writeTerminalWalk, opts: { flat: true, matte: { rough: .7, metal: .05 }, emissive: [1, .95, .84] } },
  // Joined plan of the front slab, middle block and rear wing from the map; the avenue side is taken as the front.
  // Storeys, heights, porch, windows and colours are estimated.
  'civic-changwon-district-court': { build: court, opts: { flat: true, matte: { rough: .74, metal: .03 }, emissive: [1, .92, .76] } },
};

const ids = process.argv.slice(2);
for (const id of ids.length ? ids : Object.keys(RECIPES)) {
  if (RECIPES[id].write) { console.log(JSON.stringify(await RECIPES[id].write())); continue; }
  const { build, opts } = RECIPES[id], L = createLeveled(opts);
  build(L); wind(L);
  console.log(JSON.stringify(await exportLeveled(L, id, { finish: RECIPES[id].finish })));
  RECIPES[id].afterExport?.();
}
