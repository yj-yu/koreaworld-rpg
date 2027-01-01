// node --test tests/countryside-animal-texture.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { coatNumbers } from '../public/countryside/animals/coats.js';
import { KIND_NAMES, KINDS } from '../public/countryside/animals/species.js';
import { CORNERS, kindNumbers, prepare, shapes, shapeTexels, shareOf } from '../public/countryside/animals/shapes.js';

test('interrupted preparation resumes one shape at a time without retaining the vertex arrays', () => {
  // A trip can end between the fine geometry and the grazing calculation.
  const first = prepare();
  assert.equal(first.next().done, false);
  assert.equal(first.next().done, false);
  first.return();
  const rest = Array.from(prepare());
  assert.equal(rest.length, (KIND_NAMES.length - 1) * 3);
  assert.ok(prepare().next().done);
  const { rows, row } = shapes();
  assert.equal(rows.length, 2 * KIND_NAMES.length + 1);
  for (const kind of KIND_NAMES) for (const fine of [false, true]) {
    const entry = rows[row(kind, fine)];
    assert.equal(entry.kind, kind);
    assert.equal(entry.share, shareOf(entry.tris));
    const inspected = entry.corners;
    assert.equal(inspected.length, entry.tris * 3);
    assert.notEqual(inspected, entry.corners, 'debug geometry is generated only on request');
  }
});

test('the animal texture matches every original vertex and empty texel for both levels of detail', () => {
  const { width, height, data } = shapeTexels();
  assert.equal(width, CORNERS);
  assert.equal(height, 2 * (1 + 2 * KIND_NAMES.length) + 2);
  const expected = new Float32Array(width * height * 4);
  let line = 2; // the empty slot
  for (const kind of KIND_NAMES) for (const level of ['far', 'near']) {
    const points = KINDS[kind][level]();
    points.forEach(({ p, part, n, colour }, i) => {
      expected.set([...p, part], (line * width + i) * 4);
      expected.set([...n, colour], ((line + 1) * width + i) * 4);
    });
    line += 2;
  }
  expected.set(kindNumbers(), line * width * 4);
  expected.set(coatNumbers(), (line + 1) * width * 4);
  assert.deepEqual(data, expected);

  // New scenes may replace or release their texture without corrupting the
  // prepared rows used by a later visit to the same farm.
  data.fill(0);
  assert.deepEqual(shapeTexels().data, expected);
});
