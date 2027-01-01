// Landmarks of Andong, Yeongju and Bonghwa, one own model each (standard + close-up level).
//   node scripts/gen-r6-andong-details.mjs [id ...]
// Sources: OpenStreetMap footprints and roads (ODbL) for plans and places; the header of each file
// in scripts/lib/r6-andong/ names the published facts used and what is estimated.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'andong-bongjeongsa-daeungjeon': 'daeungjeon',
  'yeongju-buseoksa-anyangnu': 'anyangnu',
  'yeongju-buseoksa-beomjonggak': 'beomjonggak',
  'andong-imcheonggak': 'imcheonggak',
  'bonghwa-buncheon-station': 'buncheon',
  'andong-bongjeongsa-manseru': 'manseru',
  'andong-chehwajeong': 'chehwajeong',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/r6-andong/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  console.log(JSON.stringify(await exportLeveled((await import(url)).build(), id)));
}
