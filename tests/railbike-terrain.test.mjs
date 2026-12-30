import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCourse, TOP, BED } from '../public/cableways/rails/course.js';

test('rail height samples are shared within a pass, never across terrain updates', () => {
  const course = createCourse({ pts: Array.from({ length: 30 }, () => [100, 0, 0]).flat() });
  const visits = new Map();
  course.lay((x, z) => {
    if (z === 0) visits.set(x, (visits.get(x) || 0) + 1);
    return x * x;
  });
  assert.equal(visits.size, course.n);
  for (const count of visits.values()) assert.equal(count, 1);
  // The mean of x² over the seven samples from 70 to 130 exceeds the centre.
  assert.equal(course.Y[9], 10400 + BED + TOP);
  const old = course.Y.slice();
  course.lay((x, z) => z < 0 ? 55 : 40, 8, 12);
  for (let i = 0; i < course.n; i++) {
    assert.equal(course.Y[i], i >= 8 && i <= 12 ? 55 + BED + TOP : old[i]);
  }
});

const { lines } = JSON.parse(readFileSync(new URL('../public/data/cableways/rail-bikes.json', import.meta.url)));
for (const line of lines) {
  test(line.id + ' incremental track heights match a full terrain refresh', () => {
    const course = createCourse(line);
    const terrain = (x, z) => Math.sin(x / 91) * Math.cos(z / 52) * 10 + 50;
    course.lay(terrain);
    const expected = course.Y.slice();
    course.lay(() => 20);
    for (let i = course.n - 1; i >= -45; i -= 40) course.lay(terrain, i - 45, i + 45);
    assert.deepEqual(course.Y, expected);
  });
}
