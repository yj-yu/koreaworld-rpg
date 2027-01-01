// Pylons, cables and stays of the sea bridges of Gyeongnam. node scripts/gen-bridges11-details.mjs [id ...]
// Sources and estimates are named in scripts/lib/bridges11/*.mjs. The road itself is drawn by the game.
import { createLeveled, exportLeveled } from './lib/leveled-kit.mjs';
import { RECIPES, frame } from './lib/bridges11/kit.mjs';
import './lib/bridges11/namhae.mjs';
import './lib/bridges11/machang.mjs';
import './lib/bridges11/geoga.mjs';

const ids = process.argv.slice(2);
for (const [id, { build, at }] of Object.entries(RECIPES)) {
  if (ids.length && !ids.includes(id)) continue;
  const L = createLeveled({ seed: 1, flat: 'all' });
  build(L);
  const r = await exportLeveled(L, id);
  console.log(id, 'std', r.standard, 'full', r.full, 'draws', r.drawCalls, 'KB', (r.bytes / 1024).toFixed(0), r.min, r.max, 'origin', frame(...at).O.map(v => +v.toFixed(2)));
}
