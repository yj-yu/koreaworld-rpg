// A museum, an old house, a post office and a temple in Changwon, Gimhae and Miryang (standard + close-up level).
//   node scripts/gen-r6-changwon-details.mjs [id ...]
// Sources: OpenStreetMap footprints (ODbL) and the terrain model for plan, angle and position. Published facts
// and what is estimated are named in each scripts/lib/r6-changwon/*.mjs header; most outside details are estimated.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'gimhae-clayarch-museum': 'clayarch',
  'changwon-house': 'changwon-house',
  'jinhae-old-post-office': 'jinhae-post',
  'miryang-pyochungsa': 'pyochungsa',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/r6-changwon/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  console.log(JSON.stringify(await exportLeveled((await import(url)).build(), id)));
}
