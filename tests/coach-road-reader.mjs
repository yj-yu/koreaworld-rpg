import assert from 'node:assert/strict';
import { cellOf, roadReader } from '../scripts/lib/korea-cells.mjs';

const read = roadReader();
let total = 0;
for (const [tx, tz] of [[0, 0], [-119, 664], [-114, 589], [-48, 347], [32, 96], [-32, 192]]) {
  for (let x = tx - 1; x <= tx + 1; x++) {
    for (let z = tz - 1; z <= tz + 1; z++) {
      const expected = cellOf(x, z).r;
      assert.deepEqual(read(x, z), expected, 'Road order and width at ' + x + ',' + z);
      total += expected.length;
    }
  }
}
assert.ok(total > 0);
assert.deepEqual(read(-299, 989), []);
console.log('[PASS] coach road reader, Seoul and coastal cells:', total);
