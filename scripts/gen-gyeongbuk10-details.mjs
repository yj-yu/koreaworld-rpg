// New places of North Gyeongsang, light from the start.
//   node scripts/gen-gyeongbuk10-details.mjs [id ...]
// Each scripts/lib/gyeongbuk10/<place>.mjs names its sources and what is estimated. Outlines were
// compared with aerial views, fronts and colours with public photographs; no image is stored.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'gyeongju-hwabaek-convention': 'hwabaek',
  'gyeongju-donggungwon': 'donggungwon',
  'andong-hahoe-mask-museum': 'masks',
  'mungyeong-coal-museum': 'coal',
  'sangju-gyeongcheondae-observatory': 'gyeongcheon',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/gyeongbuk10/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  const source = await import(url);
  const model = source.build();
  console.log(JSON.stringify(await exportLeveled(model, id)));
  source.writeWalk?.(id, model);
}
