// Five expressway rest areas of Gyeongsang, one own model each (standard + close-up level).
//   node scripts/gen-r5-expressway-details.mjs [id ...]
// Sources: OpenStreetMap footprints, ramps and place points (ODbL) for plans and positions;
// busan.com 2021042214311932331 and idomin.com 759462 for Jinyeong (round building shaped after
// the six golden eggs of King Suro). Facades, colours and most heights are estimated; the header
// of each file in scripts/lib/r5-expressway/ says what is mapped and what is not.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'rest-chilgok': 'chilgok',
  'rest-gyeongju': 'gyeongju',
  'rest-eonyang': 'eonyang',
  'rest-jinyoung': 'jinyoung',
  'rest-andong': 'andong',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/r5-expressway/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  console.log(JSON.stringify(await exportLeveled((await import(url)).build(), id)));
}
