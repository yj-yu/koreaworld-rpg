// The bake of driving schools and dog parks answers the committed tiles, and a course is one that a school may have (node scripts/bake-grounds-training.mjs)
import assert from 'node:assert/strict';
import { bake } from '../scripts/bake-grounds-training.mjs';
import { HILL } from '../public/grounds/training/format.js';

const { things, courses, count, tiles, differ } = bake({ check: true });
assert.deepEqual(differ.filter(name => name !== 'index.json'), [], 'run node scripts/bake-grounds-training.mjs');
for (const [kind, c] of Object.entries(count)) assert.equal(c.kept + c.small + c['mapped in parts'] + c['in tiles of Seoul'] + c['nothing free'], c.mapped, `every ${kind} is kept or counted as left out`);
assert(count.driving_school['with a course'] > 80 && count.dog_park.kept >= 28);
for (const { pieces, b } of courses) {
  const n = kind => pieces.filter(p => p.kind === kind).length;
  assert(n('hill') === 1 && n('bend') === 4, 'one hill, four corners');
  if (b >= 41) assert(n('core') >= 2 && n('arm') === n('signal') && n('bay') > 0, 'signals at every crossing, a bay');
}
assert(courses.filter(c => c.long >= 300).length > courses.length * .6, 'most have the 300 m of road the rules ask for');
assert.equal(things.filter(t => t.kind === 'hill').length, courses.length);
assert(HILL.long > 24 && HILL.long < 26);
console.log(`[PASS] ${things.length} things of ${count.driving_school.kept} driving schools with ${courses.length} courses and ${count.dog_park.kept} dog parks in ${tiles} tiles as committed`);
