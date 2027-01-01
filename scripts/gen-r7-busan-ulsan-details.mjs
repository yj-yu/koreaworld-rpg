// Busan and Ulsan public and heritage places, round 7: rebuilt from aerial outlines and official visitor photos.
//   node scripts/gen-r7-busan-ulsan-details.mjs [id ...]
// Sources and what is estimated are named in each scripts/lib/r7-busan-ulsan/*.mjs header.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'busan-samgwangsa': 'samgwangsa',
  'busan-museum': 'busan-museum',
  'ulsan-museum': 'ulsan-museum',
  'busan-jukseong-church': 'jukseong',
  'ulsan-dongheon': 'dongheon',
  'busan-40-steps': 'stairs40',
  'busan-citizens-hall': 'citizens-hall',
  'ulsan-art-museum': 'ulsan-art-museum',
  'ulsan-whale-museum': 'whale-museum',
};
// The old town of Ulsan holds several models in one view, so these draw in one call.
const ONE_DRAW = new Set(['ulsan-art-museum', 'ulsan-dongheon']);
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/r7-busan-ulsan/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  const levels = (await import(url)).build();
  if (ONE_DRAW.has(id)) levels.b.flat = 'all';
  const stats = await exportLeveled(levels, id, { finish: levels.finish });
  levels.register?.();
  console.log(JSON.stringify(stats));
}
