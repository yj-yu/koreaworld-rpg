import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { villageTile } from '../public/countryside/village-tile.js';
import { encodeVillages, decodeVillages, TILE } from '../public/countryside/village-format.js';

const near = (tile, x, z, r) => {
  const out = [];
  tile.collect(x, z, r, out);
  return out;
};

function settlement(x, z, yards = 1) {
  const spot = { x: x - 5.25, z: z + 7.75, yaw: Math.PI, half: 2.25 };
  return { x, z, r: 80, houses: 25, town: 510, gate: spot, yards: Array(yards).fill(spot) };
}

test('signed yard offsets and strict reach across a tile edge', () => {
  const bytes = encodeVillages(-1, 0, [settlement(-0.25, 1.5), settlement(-1234, 30, 0)]);
  const padded = new Uint8Array(bytes.length + 20);
  padded.set(bytes, 10);
  const tile = villageTile(-1, 0, padded.subarray(10, -10));
  assert.equal(tile.length, 2);
  assert.deepEqual(near(tile, 99.75, 1.5, 20), []);
  assert.equal(tile.resident, 0);
  const [first] = near(tile, 99.5, 1.5, 20);
  assert.deepEqual(first, { ...settlement(-0.25, 1.5), key: '0,2' });
  assert.strictEqual(near(tile, 1, 1, 5)[0], first);
  assert.equal(tile.resident, 1);
  assert.deepEqual(near(tile, -1234, 30, 1)[0].yards, []);
});

test('a drive releases old records and keeps order on a revisit', () => {
  const data = Array.from({ length: 128 }, (_, i) => settlement(i * 100, 200, i % 9));
  const tile = villageTile(0, 0, encodeVillages(0, 0, data));
  const [first] = near(tile, 0, 200, 10);
  for (const v of data) assert.equal(near(tile, v.x, v.z, 10)[0].x, v.x);
  assert.ok(tile.resident <= 48);
  const again = near(tile, 0, 200, 10)[0];
  assert.notStrictEqual(first, again);
  assert.deepEqual(first, again);
  assert.deepEqual(near(tile, 0, 200, TILE).map(v => v.x), data.map(v => v.x));
});

test('offsets can cross 64 KiB and incomplete records fail early', () => {
  const data = Array.from({ length: 50 }, (_, i) => settlement(i * 200, 200, 255));
  const bytes = encodeVillages(0, 0, data);
  assert.ok(bytes.length > 65535);
  const tile = villageTile(0, 0, bytes);
  assert.equal(near(tile, 9800, 200, 1)[0].yards.length, 255);
  for (const cut of [0, 1, 2, 3, 10, bytes.length - 1]) {
    assert.throws(() => villageTile(0, 0, bytes.subarray(0, cut)));
  }
  assert.throws(() => villageTile(0, 0, Uint8Array.of(0, 0, 1)));
  assert.deepEqual(near(villageTile(0, 0, Uint8Array.of(0, 0)), 0, 0, 1), []);
});

test('local candidates include village edges and survive distant, wide and returning probes', () => {
  const records = Array.from({ length: 100 }, (_, i) => settlement(-100 - i * 150, 1000));
  // Keep file order for unsorted villages, including a centre outside
  // the local square whose edge overlaps a later query near its boundary.
  records.push(settlement(-2279.75, 1000), settlement(-2280, 1000));
  const bytes = encodeVillages(-1, 0, records);
  const tile = villageTile(-1, 0, bytes);
  const all = decodeVillages(-1, 0, bytes);
  for (const [x, z, r] of [
    [0, 1000, 10], [-700, 1000, 1500], [-701, 1000, 1500],
    [-9000, 1000, 12000], [-15000, 1500, 600], [-700, 1000, 1500],
    [-4400, 8000, 2200], [0, 1000, 2201], [-200, 900, 200],
  ]) {
    const expected = all.filter(v => Math.hypot(v.x - x, v.z - z) < r + v.r);
    assert.deepEqual(near(tile, x, z, r), expected);
    assert(tile.resident <= 48);
  }
});

test('packed and whole-tile queries agree on coastal and inland journeys', () => {
  const dir = new URL('../public/data/country/', import.meta.url);
  const { tiles } = JSON.parse(readFileSync(new URL('index.json', dir)));
  for (const key of tiles.filter((_, i) => i % 27 === 0 || process.env.ALL_VILLAGES === '1')) {
    const bytes = readFileSync(new URL('v_' + key + '.bin', dir));
    const [gx, gz] = key.split('_').map(Number);
    const tile = villageTile(gx, gz, bytes);
    const flat = decodeVillages(gx, gz, bytes);
    assert.deepEqual(encodeVillages(gx, gz, flat), new Uint8Array(bytes));
    assert.equal(tile.length, flat.length);
    for (let i = 0; i < flat.length; i += 11) {
      const { x, z } = flat[i];
      for (const r of [120, 300, 1500]) {
        const expected = flat.filter(v => Math.hypot(x - v.x, z - v.z) < r + v.r);
        assert.deepEqual(near(tile, x, z, r), expected);
      }
    }
    assert.ok(tile.resident <= 48);
  }
});
