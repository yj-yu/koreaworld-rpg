// Six Gyeongju and Andong landmarks, one own model each (standard + close-up level).
//   node scripts/gen-r4-gyeongju-andong-details.mjs [id ...]
// Sources: OpenStreetMap footprints and roads (ODbL) for plans and places; Encyclopedia of Korean
// Culture (encykorea.aks.ac.kr) entries E0032856, E0026028, E0021864, E0034690; dapsa.kr for the
// halls of Andong Hyanggyo; kyongbuk.co.kr 2003588 for the market lanes. The header of each file
// in scripts/lib/r4-gyeongju-andong/ names the published sizes and what is estimated.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'tomb-gyeongju-jindeok': 'jindeok',
  'ruin-gyeongju-sacheonwangsaji': 'sacheonwangsa',
  'npark-gyeongju-namsan-samneung': 'samneung',
  'hyanggyo-andong': 'hyanggyo',
  'dam-andong': 'water-museum',
  'andong-gu-market': 'market',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/r4-gyeongju-andong/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  console.log(JSON.stringify(await exportLeveled((await import(url)).build(), id)));
}
