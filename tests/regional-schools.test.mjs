import test from 'node:test';
import assert from 'node:assert/strict';
import { schoolPlaces, schools } from '../scripts/regional-services/schools.mjs';

test('a shared school site keeps distinct institutions and same names across towns', () => {
  const rows = [
    ['백령중학교', 37.965147, 124.67853],
    ['백령고등학교', 37.965147, 124.67853],
    [' 백령중학교 '.normalize('NFD'), 37.965147, 124.67853],
    ['중앙초등학교', 35, 127],
    ['중앙초등학교', 37, 128],
  ];
  const places = [...schoolPlaces(rows)];
  assert.deepEqual(places.map(p => p.name),
    ['백령중학교', '백령고등학교', '중앙초등학교', '중앙초등학교']);
  assert.equal(places[0].x, places[1].x);
  assert.notEqual(places[2].z, places[3].z);
});

test('school import rejects swapped axes, nonnumeric coordinates and invalid labels', () => {
  for (const invalid of [
    ['학교', 126, 37],
    ['학교', 37, NaN],
    ['학교', '37', 126],
    ['학교', 40, 127],
    ['학교', 36, 132],
    ['  ', 36, 127],
    ['학교\u0000', 36, 127],
    ['<school>', 36, 127],
    [null, 36, 127],
  ]) {
    assert.throws(() => [...schoolPlaces([invalid])], /Invalid KOIES/);
  }
});

test('offline snapshot preserves island branches, with metre coordinates in the game projection', async () => {
  const places = [];
  for await (const school of schools()) places.push(school);
  assert.ok(places.length > 10000);
  assert.ok(places.every(p => p.source === 'koies' && p.kind === 'school'));
  assert.ok(!places.some(p => p.name === '서울교동초등학교'));
  const examples = [
    ['흑산초등학교홍도분교장', -157557, 319651],
    ['대정초등학교가파분교장', -62482, 487882],
    ['울릉초등학교', 346308, 8914],
  ];
  for (const [name, x, z] of examples) {
    const place = places.find(p => p.name === name);
    assert.ok(place, name);
    assert.ok(Math.hypot(place.x - x, place.z - z) < 1, name);
  }
});
