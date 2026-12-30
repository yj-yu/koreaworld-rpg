// Corrected heights of Dongseongno, Daegu (data/dongseongno/heights.json): all applied to the building tile, each one plausible for its storeys and on a building whose wall was seen. Run: node tests/dongseongno-heights.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { heights } from '../scripts/regional-streets/heights.mjs';
import { near } from '../scripts/regional-streets/buildings.mjs';
import { encodeH8 } from '../scripts/patch-korea-buildings-overture.mjs';
import { AREAS } from '../scripts/dongseongno/areas.mjs';
const read = p => JSON.parse(fs.readFileSync(new URL('../data/dongseongno/' + p, import.meta.url))), walls = AREAS.flatMap(a => read(a + '.json').buildings), { records } = read('heights.json'), seen = new Set();
for (const r of records) {
  const [{ b, d }] = near(r.at), id = r.at.join();
  assert.ok(!seen.has(id), `${id} twice`); seen.add(id);
  assert.ok(d < .3 && b.h8 === encodeH8(r.to), `${id}: run node scripts/regional-streets/heights.mjs dongseongno`);
  const each = (r.to - .8) / r.storeys; assert.ok(each > 3.3 && each < 4.3, `${id}: ${each.toFixed(1)} m a storey`);
  assert.ok(Math.abs(r.to - r.was) > 2.5 && /road view/.test(r.source), `${id}: why was it changed?`);
  assert.ok(walls.some(w => Math.hypot(w.at[0] - r.at[0], w.at[1] - r.at[1]) < .3), `${id}: its wall was not looked at`);
}
assert.deepEqual(heights('dongseongno', { check: true }), { rows: records.length, open: 0 });
console.log(`dongseongno heights ok: ${records.length}`);
