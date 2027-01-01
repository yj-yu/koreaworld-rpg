import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { boundaryTowns } from '../scripts/lib/country/town-boundaries.mjs';
import { labelServices } from '../scripts/lib/country/town-labels.mjs';

const before = '전남|담양군|용면';
const after = '전북|순창군|복흥면';
const group = {
  name: before,
  places: [
    { role: 'notice', x: 0.7, z: -1.8, yaw: 1 },
    { role: 'clinic', x: 3.2, z: 2.1, yaw: 0 }
  ]
};

test('use the rounded centre and each displayed location without moving the group', () => {
  const probes = [];
  const [fixed] = labelServices([group], new Set([after]), (x, z) => {
    probes.push([x, z]);
    return after;
  });
  assert.deepEqual(probes, [[2, 0], [1, -2], [3, 2]]);
  assert.equal(fixed.name, after);
  assert.equal(fixed.places, group.places);
  assert.equal(group.name, before);
});

test('keep the anchor for split groups, uncertain centres and unknown spellings', () => {
  const registry = new Set([before, after]);
  for (const lookup of [
    x => x === 3 ? before : after,
    x => x === 2 ? null : after,
    x => x === 1 ? null : after,
    () => '전북|순창군|미등록면'
  ]) assert.equal(labelServices([group], registry, lookup)[0], group);
});

test('a dong may contain independent sites but cannot replace a township centre', () => {
  const dong = '경남|창원시 마산합포구|현동';
  const standalone = { name: before, places: [{ ...group.places[0], role: 'rental' }] };
  const mixed = { name: before, places: [...standalone.places, ...group.places] };
  const result = labelServices([standalone, mixed], new Set([dong]), () => dong);
  assert.deepEqual(result.map(t => t.name), [dong, before]);
});

test('published labels agree with the stored SGIS polygons at border sites and islands', () => {
  const locate = boundaryTowns();
  const { towns } = JSON.parse(readFileSync(new URL('../public/data/country/towns.json', import.meta.url)));
  // The wider road moved the Bokheung group by 6.4 m within the same district.
  assert.equal(locate(1137, 234892), after);
  for (const [x, z, expected] of [
    [1141, 234897, after],
    [62972, 271041, '전남|광양시|다압면'],
    [132402, -90055, '강원|고성군|간성읍'],
    [138667, 269855, '경남|창원시 마산합포구|현동'],
    [65621, 331805, '전남|여수시|화정면'],
    [-32786, 474709, '제주|서귀포시|남원읍']
  ]) {
    const row = towns.find(([, a, b]) => x === a && z === b);
    assert.equal(row?.[0], expected);
    assert.equal(locate(x, z), expected);
    const steps = row[3];
    for (let i = 0; i < steps.length; i += 3) {
      assert.equal(locate(x + steps[i], z + steps[i + 1]), expected);
    }
  }
});
