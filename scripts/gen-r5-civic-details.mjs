// County halls, police and fire stations and a regional emergency centre in Gyeongsang (standard + close-up level).
//   node scripts/gen-r5-civic-details.mjs [id ...]
// Sources: OpenStreetMap footprints (ODbL) and the terrain model for plan, angle and position. Published facts
// and what is estimated are named in each scripts/lib/r5-civic/*.mjs header; most outside details are estimated.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'county-namhae-hall': 'namhae-hall',
  'county-yeongdeok-hall': 'yeongdeok-hall',
  'geochang-police-station': 'geochang-police',
  'miryang-police-station': 'miryang-police',
  'cheongha-fire-station': 'cheongha-fire',
  'hospital-andong-trauma': 'andong-emergency',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/r5-civic/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  console.log(JSON.stringify(await exportLeveled((await import(url)).build(), id)));
}
