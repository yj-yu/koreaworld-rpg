#!/usr/bin/env node
// Pohang, Yeongdeok and Mungyeong landmarks with close-up detail.
// Usage: node scripts/gen-r4-pohang-details.mjs [id ...]
// Plans and positions: OpenStreetMap footprints (ODbL) in public/korea.
// Facts: encykorea.aks.ac.kr E0037646 (Janggi walls 3.7 to 4.2 m high, rough stones
// about 1 m long, half round gate enclosures, 12 bastions, no parapet left) and
// E0037544 (Goesi head house: square court plan, bays, roof forms).
// The theatre uses the foundation plans in gen_hero_culture_pohang_hall.py.
// ktriptips.com/kor/culture/2609839 (ceramic museum: two floors, kiln behind).
// Heights, facades, colours, roof details, the boat, the crab and the exact
// line of the fortress wall are estimated.
import { exportLeveled } from './lib/leveled-kit.mjs';

const make = {
  'fport-pohang-guryongpo': async () => (await import('./lib/r4-pohang/guryongpo.mjs')).guryongpo(),
  'fport-yeongdeok-ganggu': async () => (await import('./lib/r4-pohang/ganggu.mjs')).ganggu(),
  'fort-pohang-janggi-eupseong': async () => (await import('./lib/r4-pohang/janggi.mjs')).janggi(),
  'folk-yeongdeok-goesi-village': async () => (await import('./lib/r4-pohang/goesi.mjs')).goesi(),
  'culture-pohang-hall': { write: async () => (await import('./lib/r4-pohang/hall.mjs')).hall() },
  'craft-mungyeong-ceramic': async () => (await import('./lib/r4-pohang/ceramic.mjs')).ceramic(),
};
const ids = process.argv.slice(2);
for (const id of ids.length ? ids : Object.keys(make)) {
  if (!make[id]) throw Error(`unknown id ${id}`);
  if (make[id].write) await make[id].write();
  else console.log(JSON.stringify(await exportLeveled(await make[id](), id)));
}
