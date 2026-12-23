// West Gyeongnam landmarks, sixth set: one own model each (standard + close-up level).
//   node scripts/gen-r6-west-gyeongnam-details.mjs [id ...]
// Sources: OpenStreetMap footprints (ODbL) and the terrain model for plan, angle and position;
// published facts and what is estimated are named in each scripts/lib/r6-west-gyeongnam/*.mjs header.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'hapcheon-haeinsa-daejeokgwangjeon': 'haeinsa',
  'hadong-ssanggyesa-daeungjeon': 'ssanggyesa',
  'sancheong-guhyeong-tomb': 'guhyeong-tomb',
  'geochang-suseungdae-gwansuru': 'gwansuru',
  'hamyang-sangnim-hamhwaru': 'hamhwaru',
  'hamyang-anui-gwangpungnu': 'gwangpungnu',
  'sancheong-daewonsa-pagoda': 'daewonsa',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/r6-west-gyeongnam/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  console.log(JSON.stringify(await exportLeveled((await import(url)).build().L, id)));
}
