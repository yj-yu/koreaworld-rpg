// New places of North Gyeongsang, second set, light from the start.
//   node scripts/gen-north11-details.mjs [id ...]
// Each scripts/lib/north11/<place>.mjs names its sources and what is estimated. Outlines were
// compared with aerial views, fronts and colours with public photographs; no image is stored.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'uljin-bulyeongsa': 'bulyeongsa',
  'pohang-canal-hall': 'canal',
  'gumi-chaemijeong': 'chaemijeong',
  'gyeongsan-samseonghyeon-museum': 'samseong',
  'yeongju-seonbichon': 'seonbichon',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/north11/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  console.log(JSON.stringify(await exportLeveled((await import(url)).build(), id)));
}
