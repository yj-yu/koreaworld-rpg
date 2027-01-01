// Gyeongju heritage places, one own model each (standard + close-up level).
//   node scripts/gen-r6-gyeongju-details.mjs [id ...]
// Sources and estimates are named in the header of each file in scripts/lib/r6-gyeongju/.
// Building outlines and roads: OpenStreetMap (ODbL). Ground heights: open terrain tiles.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'gyeongju-woljeonggyo': 'woljeonggyo',
  'gyeongju-girimsa': 'girimsa',
  'gyeongju-geumjangdae': 'geumjangdae',
  'gyeongju-golgulsa': 'golgulsa',
  'gyeongju-poseokjeong': 'poseokjeong',
  'gyeongju-hwangryongsa-site': 'hwangnyongsa-site',
  'gyeongju-daereungwon-cheonmachong': 'cheonmachong',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/r6-gyeongju/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  console.log(JSON.stringify(await exportLeveled((await import(url)).build(), id)));
}
