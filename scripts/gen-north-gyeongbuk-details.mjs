// North Gyeongbuk landmarks (Andong, Yeongju, Bonghwa), one own model each (standard + close-up level).
//   node scripts/gen-north-gyeongbuk-details.mjs [id ...]
// Sources: OpenStreetMap footprints (ODbL) and the terrain model for plan, angle and position where a
// building is mapped; Encyclopedia of Korean Culture (encykorea.aks.ac.kr) entries E0034659, E0012484
// and E0069835. Published sizes and what is estimated are named in each scripts/lib/north-gyeongbuk/*.mjs header.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'ruin-andong-icheondong-buddha': 'icheondong-buddha',
  'lit-andong-yiyuksa': 'yiyuksa',
  'garden-andong-manhyujeong': 'manhyujeong',
  'folk-yeongju-museom-village': 'museom',
  'folk-bonghwa-daksil-village': 'cheongamjeong',
  'arboretum-baekdudaegan': 'baekdudaegan',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/north-gyeongbuk/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  console.log(JSON.stringify(await exportLeveled((await import(url)).build(), id)));
}
