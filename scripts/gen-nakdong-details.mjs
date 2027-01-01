// Lower Nakdong landmarks (Gimhae, Miryang, Changnyeong), one own model each (standard +
// close-up level).   node scripts/gen-nakdong-details.mjs [id ...]
// Sources: OpenStreetMap footprints (ODbL) for plans and positions, plus the pages named in
// the header of each scripts/lib/nakdong/*.mjs. What those headers do not call published is
// estimated.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'tomb-gimhae-suro-queen': 'queen-tomb',
  'astro-gimhae': 'gimhae-astro',
  'craft-gimhae-buncheong': 'buncheong',
  'astro-miryang-arirang': 'miryang-astro',
  'eco-changnyeong-upo': 'upo',
  'ancient-changnyeong-seokbinggo': 'seokbinggo',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const url = new URL(`./lib/nakdong/${file}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) continue;
  console.log(JSON.stringify(await exportLeveled((await import(url)).build(), id)));
}
