// Exercise the matrix boundaries between a typical PR and a large train.
// Fixture names have the one-second fallback cost. They require no build.
import assert from 'node:assert/strict';
import { shards, splitChecks, testsFor } from '../scripts/ci-tests.mjs';

const names = Array.from({ length: 6200 }, (_, i) => 'fixture-regional-' + i + '.mjs');
const ceiling = shards(names).length;
let previous = 0;
for (const count of [300, 301, 600, 601, 2160, 2161, 2880, 2881, 3600, 3601, 4320, 4321, 5040, 5041, 6200]) {
  const files = names.slice(0, count);
  const selected = new Map(files.map(name => [name, true]));
  const checks = { selected, render: true, flight: true, ui: true };
  const jobs = splitChecks(checks);
  assert.deepEqual(jobs.slice(0, 3), ['render', 'flight', 'ui']);
  const runners = jobs.slice(3);
  assert.ok(runners.length >= previous && runners.length <= ceiling);
  assert.ok(runners.length <= previous + 1, 'do not skip a runner at a boundary');
  previous = runners.length;
  const groups = runners.map((job, i) => {
    assert.equal(job, 'tests-' + (i + 1));
    return testsFor(job, checks);
  });
  assert.deepEqual(testsFor('build', checks), []);
  assert.deepEqual(groups.flat().sort(), files.sort(), 'exactly once at ' + count);
  const loads = groups.map(g => g.length);
  assert.ok(Math.max(...loads) - Math.min(...loads) <= 1, 'balanced equal-cost tests at ' + count);
  assert.throws(() => testsFor('tests-' + (runners.length + 1), checks), /Unknown/);
}
assert.equal(previous, ceiling);
console.log('[PASS] complete and balanced feature checks through', ceiling, 'runners');
