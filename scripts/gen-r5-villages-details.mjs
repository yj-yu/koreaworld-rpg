// South and west Gyeongnam villages, a cemetery, a tea hill and Cheongsong's apple market: one own model each (standard + close-up level).
//   node scripts/gen-r5-villages-details.mjs [id ...]
// Sources: OpenStreetMap footprints (ODbL) and the terrain model for plan, angle and position; published
// sizes and what is estimated are named in each scripts/lib/r5-villages/*.mjs header.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'folk-hamyang-gaepyeong-village': 'gaepyeong',
  'lit-hadong-pyeongsari': 'pyeongsari',
  'ancient-miryang-pyochungbi': 'pyochungbi',
  'tea-hadong-wild-tea': 'tea',
  'memorial-sancheong-hogukwon': 'hogukwon',
  'county-cheongsong-farm-market': 'apple-market',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/r5-villages/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  console.log(JSON.stringify(await exportLeveled((await import(url)).build(), id)));
}
