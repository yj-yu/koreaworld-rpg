// Walk-up stair entrances stand on homes along back streets, never on a shop front, where the brick tower cut through the signs.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { stairEntryFits } from '../scripts/lib/entry-fit.mjs';

const lane = [{ ax: -50, az: 6, bx: 50, bz: 6, w: 5, c: 5 }], main = [{ ax: -50, az: 12, bx: 50, bz: 12, w: 14, c: 2 }];
assert.ok(stairEntryFits(2, 0, 0, 0, 1, lane), 'a villa on a lane keeps its entrance');
assert.ok(!stairEntryFits(2, 0, 0, 0, 1, main), 'no entrance tower facing a main road');
assert.ok(stairEntryFits(2, 0, 0, 0, -1, main), 'the back of the same house may have one');
for (const k of [3, 4, 5, 6, 7]) assert.ok(!stairEntryFits(k, 0, 0, 0, 1, lane), 'kind ' + k + ' has no villa entrance');

// The baked rows follow the rule: the two shop buildings where the towers were seen are clear, homes still have theirs.
const rows = JSON.parse(fs.readFileSync(new URL('../public/chunks/bake.json', import.meta.url))).filter(r => r[0] === 17);
for (const [x, z] of [[-4789.1, 1241.7], [3969.9, 6165.6]]) assert.ok(!rows.some(r => Math.hypot(r[1] - x, r[3] - z) < 1), 'tower on the shop front at ' + x);
assert.ok(rows.length > 150000, rows.length + ' entrances on homes');
console.log('[PASS] stair entrances', rows.length);
