// Public and heritage buildings in the south of Busan (standard + close-up level).
//   node scripts/gen-r6-busan-south-details.mjs [id ...]
// Sources: OpenStreetMap footprints (ODbL) and the terrain model for plan, angle and position. Published facts
// and what is estimated are named in each scripts/lib/r6-busan-south/*.mjs header; most outside details are estimated.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'busan-provisional-residence': 'residence',
  'busan-taejongdae-observatory': 'observatory',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/r6-busan-south/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  console.log(JSON.stringify(await exportLeveled((await import(url)).build(), id)));
}
