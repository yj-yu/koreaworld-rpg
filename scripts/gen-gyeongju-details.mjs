// Gyeongju landmarks, one own model each (standard + close-up level).
//   node scripts/gen-gyeongju-details.mjs [id ...]
// Sources: OpenStreetMap footprints (ODbL) for plan, angle and position; Encyclopedia of
// Korean Culture (encykorea.aks.ac.kr) entries E0000807, E0000802, E0002894, E0010087,
// E0002826, E0069158, E0006748, E0081098; mapcarta.com/W566064609 for the tower.
// Verified sizes are named in each scripts/lib/gyeongju/*.mjs header. All else is estimated.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'gyeongju-tower': 'tower',
  'ruin-gyeongju-gameunsaji': 'gameunsaji',
  'ancient-gyeongju-seokbinggo': 'seokbinggo',
  'gyeongju-national-museum': 'museum',
  'tomb-gyeongju-kimyusin': 'kimyusin',
  'tomb-gyeongju-wonseong': 'wonseong',
  'ruin-gyeongju-gulbulsaji': 'gulbulsaji',
  'station-ktx-gyeongju': 'station',
  'culture-gyeongju-arts': 'arts-center',
  'tomb-gyeongju-muyeol': 'muyeol',
  'hyanggyo-gyeongju': 'hyanggyo',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/gyeongju/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  console.log(JSON.stringify(await exportLeveled((await import(url)).build(), id)));
}
