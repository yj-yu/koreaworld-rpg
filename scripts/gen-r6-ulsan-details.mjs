// Ulsan public and heritage places, round 6: one own model each (standard + close-up level).
//   node scripts/gen-r6-ulsan-details.mjs [id ...]
// Sources: OpenStreetMap footprints (ODbL) and the terrain model for plan, angle and position; published
// sizes and what is estimated are named in each scripts/lib/r6-ulsan/*.mjs header.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'ulsan-taehwaru': 'taehwaru',
  'ulsan-daewangam-bridge': 'daewangam-bridge',
  'ulsan-petroglyph-museum': 'petroglyph-museum',
  'ulsan-onggi-museum': 'onggi-museum',
  'ulsan-hyanggyo': 'hyanggyo',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/r6-ulsan/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  console.log(JSON.stringify(await exportLeveled((await import(url)).build(), id)));
}
