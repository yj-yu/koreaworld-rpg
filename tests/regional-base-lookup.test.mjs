import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nearbyBases, REGIONS } from '../public/traffic-ext/bases.js';

function sorted(db, kinds, x, z, max, island, available) {
  const here = island(x, z);
  return [kinds].flat().flatMap(kind => db[kind] || [])
    .filter(b => island(b.x, b.z) === here)
    .map(b => [Math.hypot(b.x - x, b.z - z), b])
    .filter(([d, b]) => d <= max && (!available || available(b)))
    .sort((a, b) => a[0] - b[0]);
}

test('mixed services preserve source order at equal distances and ignore unreachable islands', () => {
  const db = {
    police: [{ x: 3, z: 4 }, { x: -3, z: 4 }, { x: -5, z: 0 }],
    box: [{ x: 0, z: -5 }, { x: 1, z: 0 }, { x: 2, z: 0 }]
  };
  const island = x => x === 1;
  const kinds = ['box', 'police'];
  for (const max of [-1, 0, 4.99, 5, Infinity]) {
    for (const available of [undefined, b => b.x < 0, () => false]) {
      const expected = sorted(db, kinds, 0, 0, max, island, available);
      for (const limit of [0, 1, 3, Infinity]) {
        const result = nearbyBases(db, kinds, 0, 0, max, island, limit, available);
        assert.deepEqual(result, expected.slice(0, limit));
        result.forEach(([, b], i) => assert.equal(b, expected[i][1]));
      }
    }
  }
  assert.deepEqual(nearbyBases(null, 'fire', 0, 0, 50, island), []);
  assert.equal(nearbyBases(db, 'box', 1, 0, 0, island, 1)[0][0], 0);
});

test('regional destinations match a full distance sort at every town', () => {
  const read = file => JSON.parse(readFileSync('public/data/' + file + '.json'));
  const db = { police: [], box: [], fire: [], hospital: [] }, boxes = [];
  for (const { id } of REGIONS) {
    const pack = read('bases/' + id);
    boxes.push(...(pack.islands || []));
    for (const k of Object.keys(db)) {
      for (const [name, x, z] of pack[k] || []) db[k].push({ name, x, z, kind: k });
    }
  }
  const island = (x, z) => boxes.find(([a, b, c, d]) => x > a && x < c && z > b && z < d);
  const towns = read('country/towns').towns;
  assert.ok(towns.length > 1500 && boxes.length > 100);
  const requests = [['box', 'police'], 'hospital', 'fire'];
  for (const [i, [name, x, z]] of towns.entries()) {
    const kinds = requests[i % requests.length];
    const expected = sorted(db, kinds, x, z, 60000, island);
    for (const count of [1, 3, Infinity]) {
      const actual = nearbyBases(db, kinds, x, z, 60000, island, count);
      assert.equal(actual.length, Math.min(count, expected.length), name);
      actual.forEach(([d, b], j) => {
        assert.equal(b, expected[j][1], name);
        assert.equal(d, expected[j][0], name);
      });
    }
  }
  console.log({ towns: towns.length, islandBoxes: boxes.length, bases: Object.values(db).flat().length });
});
