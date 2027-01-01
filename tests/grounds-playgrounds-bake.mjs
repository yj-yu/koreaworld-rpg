// The bake of the mapped playgrounds answers the committed tiles: every row, and nothing else (node scripts/bake-grounds-playgrounds.mjs writes them)
import assert from 'node:assert/strict';
import { bake } from '../scripts/bake-grounds-playgrounds.mjs';

const { items, count, tiles, differ } = bake({ check: true });
assert.deepEqual(differ.filter(name => name !== 'index.json'), [], 'run node scripts/bake-grounds-playgrounds.mjs');
const left = count.double + count['in Seoul'] + count.small + count.covered + count.crossed;
assert.equal(items.length + left, count.mapped, 'every playground of the map is kept or counted as left out');
assert(left < count.mapped * .1, `${left} left out`);
console.log(`[PASS] ${items.length} playgrounds in ${tiles} tiles as committed`);
