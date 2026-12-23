// Five expressway toll plazas and the Gyeongnam arboretum, one own model each.
//   node scripts/gen-r5-tollgates-details.mjs [id ...]
// Sources: OpenStreetMap canopy outlines, booths and roads (ODbL) for plans and places; the
// Busan TG, Ulsan TG and Gyeongju IC pages of namu.moe for lanes, years and boards; segye.com
// 20250930519274 for the Gyeongju hanok gate; Encyclopedia of Korean Culture E0075257 for the
// arboretum. No drawing was found: heights, facades, colours and island places are estimated.
// Islands, booths and columns stand only between the mapped carriageways.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'toll-busan-nopo': 'nopo',
  'toll-daegu-buk': 'bukdaegu',
  'toll-ulsan-main': 'ulsan',
  'toll-gyeongju-ic': 'gyeongju',
  'toll-andong-ic': 'andong',
  'arboretum-gyeongnam': 'arboretum',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/r5-tollgates/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  console.log(JSON.stringify(await exportLeveled((await import(url)).build(), id)));
}
