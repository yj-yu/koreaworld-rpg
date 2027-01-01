// Public, civic and heritage places in eastern Busan, one own model each (standard + close-up level).
//   node scripts/gen-r6-busan-east-details.mjs [id ...]
// Sources: OpenStreetMap footprints and roads (ODbL) for plans and places, Encyclopedia of Korean
// Culture (encykorea.aks.ac.kr). The header of each file in scripts/lib/r6-busan-east/ names the
// published facts and what is estimated.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'busan-haedong-yonggungsa': 'yonggungsa',
  'busan-chungnyeolsa': 'chungnyeolsa',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/r6-busan-east/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  console.log(JSON.stringify(await exportLeveled((await import(url)).build(), id)));
}
