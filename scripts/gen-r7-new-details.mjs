// New Gyeongsang places: temples, a church, a grotto shrine, an arch bridge, a museum and a concert hall.
//   node scripts/gen-r7-new-details.mjs [id ...]
// Each scripts/lib/r7-new/<place>.mjs names its sources and what is estimated. Outlines and angles were
// compared with aerial views, shapes and colours with public photographs; no image is stored.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'chilgok-songnimsa': 'songnimsa',
  'jinju-munsan-church': 'munsan',
  'daegu-seongmodang': 'seongmodang',
  'changnyeong-mannyeongyo': 'mannyeongyo',
  'jinju-national-museum': 'jinju-museum',
  'tongyeong-concert-hall': 'concert-hall',
  'changnyeong-gwallyongsa': 'gwallyongsa',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/r7-new/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  const levels = (await import(url)).build();
  // The old town of Daegu holds many models in one view, so this one draws in one call.
  if (id === 'daegu-seongmodang') levels.b.flat = 'all';
  const stats = await exportLeveled(levels, id, levels.output);
  levels.register?.(stats);
  console.log(JSON.stringify(stats));
}
