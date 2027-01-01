// node tests/water-hills.mjs : no pond of Seoul stands on a hill of its own. Water lies under its banks.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { heightAt } from '../scripts/bake-props.mjs';

const out = execFileSync(process.execPath, ['scripts/lower-water-hills.mjs', '--check'], { encoding: 'utf8' });
assert.match(out, /^\[lower-water-hills\] 0 ponds/);
// spots that stood 10 to 16 m in the air: Dorim, Yeouido, the pond of the national museum
for (const [x, z] of [[-10570, 8220], [-5290, 4790], [360, 4910]]) assert.ok(Math.abs(heightAt(x, z) - heightAt(x - 20, z)) < 1.5, 'a hill at ' + x + ', ' + z);
console.log('water-hills ok');
