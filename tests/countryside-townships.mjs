import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeVillages, encodeVillages } from '../public/countryside/village-format.js';
import { membership, joinTownships } from '../scripts/lib/country/village-membership.mjs';
import { registryName, boundaryTowns } from '../scripts/lib/country/town-boundaries.mjs';

const sample = (x, id, yards) => ({
  x, z: 100, r: 50, houses: 18, town: id,
  gate: { x: x - 10, z: 110, yaw: 0.2, half: 2 },
  yards: Array.from({ length: yards }, (_, i) => ({ x: x + i, z: 90, yaw: -1.1, half: 3 }))
});
const names = ['강원|고성군|현내면', '경남|고성군|거류면', '강원|고성군|거진읍'];

test('only the existing two-byte town field may change, including references to ID zero', () => {
  const bytes = encodeVillages(0, 0, [sample(50, 2, 2), sample(100, 1, 5), sample(150, 0, 1)]);
  const original = Buffer.from(bytes);
  const join = membership(names, x => x < 75 ? names[0] : names[2]);
  const result = join.tile(0, 0, bytes);
  const expected = Buffer.from(bytes);
  expected.writeUInt16LE(0, 8);
  expected.writeUInt16LE(2, 8 + 15 + 12);
  expected.writeUInt16LE(2, 8 + 15 + 12 + 15 + 30);
  assert.deepEqual(Buffer.from(bytes), original);
  assert.deepEqual(result, expected);
  assert.equal(join.stats.corrected, 3);
  assert.equal(join.stats.countyChanged, 1);
  assert.equal(join.stats.provinceChanged, 1);
  assert.equal(join.tile(0, 0, result), result);
});

test('a missing name, unknown boundary, or ambiguous homonym never creates a registry entry', () => {
  const bytes = encodeVillages(0, 0, [sample(40, 1, 0), sample(100, 2, 1)]);
  const join = membership(names, x => x < 50 ? '경남|고성군|현내면' : null);
  assert.equal(join.tile(0, 0, bytes), bytes);
  assert.equal(join.stats.outside, 1);
  assert.equal(join.stats.absent, 1);
  assert.throws(() => membership([...names, names[1]]), /registry/);
  assert.throws(() => join.tile(0, 0, encodeVillages(0, 0, [sample(1, 4, 1)])), /registry/);
  assert.throws(() => joinTownships({ v: 2 }, new Map()), /format/);
});

test('the current administrative release maps back to the village registry spellings', () => {
  assert.equal(registryName('전남광주 해남군', '해남읍'), '전남|해남군|해남읍');
  assert.equal(registryName('전남광주 광산구', '평동'), '광주|광산구|평동');
  assert.equal(registryName('세종시', '소정면'), '세종|세종시|소정면');
  assert.equal(registryName('경남 창원시 마산회원구', '내서읍'), '경남|창원시 마산회원구|내서읍');
  assert.throws(() => boundaryTowns({ digest: 'x' }, { digest: 'y' }), /release/);
});

test('every supported village resolves to its packed town, with geometry and yard counts preserved', () => {
  const root = new URL('../public/data/country/', import.meta.url);
  const index = JSON.parse(readFileSync(new URL('index.json', root)));
  const locate = boundaryTowns();
  const ids = new Map(index.towns.map((name, i) => [name, i]));
  let matched = 0, total = 0, yards = 0;
  for (const tile of index.tiles) {
    const data = readFileSync(new URL('v_' + tile + '.bin', root));
    const [gx, gz] = tile.split('_').map(Number);
    for (const village of decodeVillages(gx, gz, data)) {
      total++;
      yards += village.yards.length;
      const name = locate(village.x, village.z);
      if (ids.has(name)) {
        matched++;
        assert.equal(village.town, ids.get(name), tile + ' ' + village.key);
      }
    }
  }
  assert.equal(total, index.villages);
  assert.equal(yards, index.yards);
  assert.ok(matched > total * 0.9);
});
