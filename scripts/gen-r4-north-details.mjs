// North Gyeongbuk landmarks, fourth set: one own model each (standard + close-up level).
//   node scripts/gen-r4-north-details.mjs [id ...]
// Sources: OpenStreetMap footprints (ODbL) and the terrain model for plan, angle and position; published
// sizes and what is estimated are named in each scripts/lib/r4-north/*.mjs header.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'folk-cheongsong-songso-gotaek': 'songso',
  'garden-yecheon-choganjeong': 'choganjeong',
  'pavilion-yecheon-seonmongdae': 'seonmongdae',
  'station-branch-yeongju': 'yeongju-station',
  'yeongju-station-link': 'yeongju-link',
  'yeongju-seonbichon-outer': 'seonbichon-outer',
  'yeongju-seonbichon-okgye': 'okgye',
  'yeongju-buseoksa-halls': 'buseoksa',
  'yeongju-sosuseowon-yard': 'sosu-yard',
  'yeongju-sosu-museum': 'sosu-museum',
  'folk-yeongju-museom-houses': 'museom-houses',
  'ruin-uiseong-bingsansaji': 'bingsansa',
  'folk-seongju-hangae-village': 'hangae',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/r4-north/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  console.log(JSON.stringify(await exportLeveled((await import(url)).build(), id)));
}
