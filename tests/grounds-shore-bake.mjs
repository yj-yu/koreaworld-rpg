// The tiles of breakwaters, piers and quays are what their bake writes
import assert from 'node:assert/strict';
import { bake } from '../scripts/bake-grounds-shore.mjs';

const { differ, runs, things } = bake({ check: true });
assert.deepEqual(differ, [], 'run node --max-old-space-size=3000 scripts/bake-grounds-shore.mjs');
assert(runs.length > 2800 && things.length > 900);
console.log(`[PASS] ${runs.length} runs and ${things.length} things as baked`);
