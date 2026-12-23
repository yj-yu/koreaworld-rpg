// North Gyeongsang temples, the Homigot hands and an iron bridge: one own model each (standard + close-up level).
//   node scripts/gen-r6-gyeongbuk-details.mjs [id ...]
// Sources: OpenStreetMap footprints (ODbL) and the terrain model for plan, angle and position; published facts
// and what is estimated are named in each scripts/lib/r6-gyeongbuk/*.mjs header.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'gimcheon-jikjisa': 'jikjisa',
  'cheongdo-unmunsa': 'unmunsa',
  'yeongcheon-eunhaesa': 'eunhaesa',
  'uljin-bulyeongsa': 'bulyeongsa',
  'pohang-homigot-hands': 'hands',
  'pohang-bogyeongsa': 'bogyeongsa',
  'chilgok-gasil-church': 'gasil',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/r6-gyeongbuk/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  console.log(JSON.stringify(await exportLeveled((await import(url)).build(), id)));
}
