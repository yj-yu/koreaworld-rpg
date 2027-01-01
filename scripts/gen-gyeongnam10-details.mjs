// New places in Gyeongnam. node scripts/gen-gyeongnam10-details.mjs [id ...]
// Plans were read from aerial views and the shipped map footprints; fronts from the tourism pages named with
// each recipe. Pictures were looked at only. Sizes, bays and colours without a source are estimated.
import { createLeveled, exportLeveled } from './lib/leveled-kit.mjs';
import { RECIPES } from './lib/gyeongnam10/index.mjs';

const ids = process.argv.slice(2);
for (const [id, { build, opts }] of Object.entries(RECIPES)) {
  if (ids.length && !ids.includes(id)) continue;
  const L = createLeveled({ seed: 1, ...opts });
  build(L);
  const r = await exportLeveled(L, id);
  console.log(id, 'std', r.standard, 'full', r.full, 'draws', r.drawCalls, 'KB', (r.bytes / 1024).toFixed(0), r.min, r.max);
}
