// Gyeongju heritage sites, one own model each (standard + close-up level).
//   node scripts/gen-gyeongju-heritage-details.mjs [id ...]
// Sources: OpenStreetMap footprints (ODbL) already in the map tiles, Encyclopedia of Korean
// Culture and the other pages named in each scripts/lib/gyeongju-heritage/*.mjs header.
// Sizes named there come from those pages. All else is estimated.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'tomb-gyeongju-heungdeok': 'heungdeok',
  'tomb-gyeongju-seondeok': 'seondeok',
  'ruin-gyeongju-chilbulam': 'chilbulam',
  'ruin-gyeongju-janghangri-saji': 'janghangri',
  'tomb-gyeongju-munmu-igyeondae': 'igyeondae',
  'lake-bomun-gyeongju': 'bomun',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  console.log(JSON.stringify(await exportLeveled((await import(`./lib/gyeongju-heritage/${file}.mjs`)).build(), id)));
}
