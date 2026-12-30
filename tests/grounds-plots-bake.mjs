// The bake of the plots answers the committed tiles: every row, and nothing else (node scripts/bake-grounds-plots.mjs writes them)
import assert from 'node:assert/strict';
import { bake } from '../scripts/bake-grounds-plots.mjs';

const { plots, left, mapped, tiles, differ } = bake({ check: true });
assert.deepEqual(differ.filter(name => name !== 'index.json'), [], 'run node scripts/bake-grounds-plots.mjs');
const sum = of => Object.values(of).reduce((a, b) => a + b, 0);
assert.equal(sum(plots) + sum(left), mapped, 'every plot of the map is laid out or counted as left out');
assert(sum(left) < mapped * .15, `${sum(left)} left out`);
console.log(`[PASS] ${sum(plots)} plots in ${tiles} tiles as committed`);
