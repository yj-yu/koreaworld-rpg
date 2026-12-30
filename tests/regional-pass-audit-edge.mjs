import assert from 'node:assert/strict';
import { audit, geojson } from '../scripts/regional-pass/audit-report.mjs';
import { intersections } from '../scripts/regional-pass/audit-overlap.mjs';

const a = ['시청', 'City Hall', 36, 127];
const b = ['시장', 'Market', 36.01, 127];
const c = ['공원', 'Park', 36.02, 127];
function sample(id, ...stops) {
  return {id, category: 'bus', name: '시내', en: 'Town', area: '충북 청주시', source: 'fixture', stops};
}
const run = (...routes) => audit({routes, reach: 120}, {thresholdM: 100, expected: ['강원 고성군']});
const first = sample('one', a, b);
const second = sample('two', b, c);
const pair = run(first, second);
assert.deepEqual(pair.routes[0].connection.next, ['two']);
assert.deepEqual(pair.routes[1].connection.next, []);
assert.deepEqual(pair.routes[1].connection.previous, ['one']);
assert.deepEqual(pair.components, [['one', 'two']]);
assert.equal(pair.names.aliases.length, 0);
assert.equal(pair.names.korean.length, 0);
assert.equal(pair.overlaps.length, 1);
assert.equal(pair.problems.length, 0);
assert.deepEqual(pair.districts[0].flags, ['uncovered']);
assert.deepEqual(pair.districts[1].flags, ['single-category']);
assert.deepEqual(pair, run(second, first));
assert.equal(run(first).routes[0].connection.nearestNext, null);
assert.throws(() => geojson(pair, 'absent'), /Unknown/);
assert.throws(() => run(first, first), /duplicate/);
assert.throws(() => run(sample('invalid', a, ['장터', 'Market', 127, 36])), /invalid#1/);
assert.throws(() => run(sample('bad', a, ['시장', '시장', 36, 127])), /labels/);
assert.throws(() => run({...first, category: 'delivery'}), /market day/);
assert.throws(() => audit({routes: [first], reach: 0}), /radius/);
assert.throws(() => audit({routes: [first], reach: 50}, {thresholdM: NaN}), /distance/);

const alternate = sample('three', ['시청', 'City Office', 36, 127], ['장터', 'Market', 36.03, 127]);
const conflicts = run(first, alternate);
assert.equal(conflicts.names.aliases.length, 1);
assert.equal(conflicts.names.korean[0].translations.length, 2);
assert.equal(conflicts.names.english[0].coordinates, 2);
assert.ok(conflicts.names.english[0].spreadM > 2000);
const transfer = sample('four', ['시청, 12번 환승', 'City Hall, change to 12', 36, 127], c);
assert.equal(run(first, transfer).names.aliases.length, 0);

const reversed = run(first, sample('back', b, a));
assert.equal(reversed.problems[0].type, 'duplicate-path');
assert.equal(reversed.problems[0].reversed, true);
const folded = run(sample('fold', a, b, a));
assert.equal(folded.problems[0].type, 'visit-overlap');
assert.equal(folded.overlaps[0].adjacent, false);
const adjacent = run(sample('close', a, ['입구', 'Gate', 36.00001, 127]));
assert.equal(adjacent.overlaps[0].adjacent, true);
assert.equal(adjacent.overlaps[0].samePosition, false);

// Compare the spatial index against an exhaustive oracle at cell boundaries,
// across negative axes, and at exactly two visit radii.
const coords = [-481, -480, -241, -240, -1, 0, 1, 239, 240, 241, 480];
const points = coords.flatMap(x => coords.map(z => ({id: 't', x, z, ref: [x, z].join(), lat: x, lon: z})));
const expected = [];
for (const [i, p] of points.entries()) {
  for (const q of points.slice(0, i)) {
    if (Math.hypot(p.x - q.x, p.z - q.z) <= 240) expected.push(q.ref + '/' + p.ref);
  }
}
assert.deepEqual(intersections(points, 120).map(p => p.refs.join('/')).sort(), expected.sort());
console.log('Journey audit edge cases passed');
