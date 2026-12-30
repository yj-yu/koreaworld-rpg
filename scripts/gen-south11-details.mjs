// New places in Busan and Gyeongnam, south coast. node scripts/gen-south11-details.mjs [id ...]
// Plans were read from aerial views and the shipped map footprints; fronts from the tourism pages named with
// each recipe. Pictures were looked at only. Sizes, bays, backs and colours without a source are estimated.
import { createLeveled, exportLeveled } from './lib/leveled-kit.mjs';
import { RECIPES } from './lib/south11/index.mjs';

const ids = process.argv.slice(2);
for (const [id, { build, opts }] of Object.entries(RECIPES)) {
  if (ids.length && !ids.includes(id)) continue;
  const L = createLeveled({ seed: 1, flat: 'all', ...opts });
  build(L);
  const r = await (L.write ?? exportLeveled)(L, id);
  console.log(id, 'std', r.standard, 'full', r.full, 'draws', r.drawCalls, 'KB', (r.bytes / 1024).toFixed(0), r.min, r.max);
}
