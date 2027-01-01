// The tiles of the pitches are what scripts/bake-grounds-pitches.mjs makes of the mapped rings
import assert from 'node:assert/strict';
import { bake } from '../scripts/bake-grounds-pitches.mjs';
import { writeGroup } from '../scripts/lib/grounds/pack.mjs';

const { items, left, read, meta } = bake();
assert(items.length > 17000 && left['taken by the game'] < 2000 && read > 21000);
assert.deepEqual(writeGroup('pitches', items, meta, { check: true }).differ, [], 'run node scripts/bake-grounds-pitches.mjs');
console.log(`[OK] ${items.length} pitches of ${read} rings, the same bytes as baked`);
