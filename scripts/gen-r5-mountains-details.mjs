// Mountain sites of Gyeongsang, fifth set: one own model each (standard + close-up level).
//   node scripts/gen-r5-mountains-details.mjs [id ...]
// Sources: OpenStreetMap footprints and roads (ODbL) and the terrain model for plan, angle and position;
// published facts and what is estimated are named in each scripts/lib/r5-mountains/*.mjs header.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'cablecar-miryang-eoreumgol': 'eoreumgol',
  'astro-yeongyang-firefly': 'firefly',
  'astro-uiryeong-hanusan': 'hanusan',
  'obs-pohang-gonryunsan': 'gonryunsan',
  'resort-ski-edenvalley': 'ski-base',
  'npark-gayasan-baekundong': 'baekundong',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/r5-mountains/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  console.log(JSON.stringify(await exportLeveled((await import(url)).build().L, id)));
}
