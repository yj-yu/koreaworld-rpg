import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { supplement } from '../scripts/build-school-approaches.mjs';
import { decodeZones, regionalZones, watchZones, zoneIds, zonesNear } from '../public/lib/school-zones.js';
import { boundaryTowns } from '../scripts/lib/country/town-boundaries.mjs';
import { roadsRound } from '../scripts/lib/country/ground.mjs';
import { seoulChunk, xz } from '../scripts/lib/korea-cells.mjs';

const bytes = readFileSync('public/data/school-zones-korea.bin');
const base = bytes.readUInt32LE(4), end = 8 + 14 * base;
const buffer = Uint8Array.from(bytes).buffer;
const seoul = JSON.parse(readFileSync('public/data/school-zones.json'));
const points = JSON.parse(readFileSync('data/places/school-approaches.json')).points;
const regions = decodeZones(buffer), all = seoul.concat(regions);
const additions = regions.slice(base);

test('road approaches preserve the ground prefix and have a same-town source', t => {
  assert.deepEqual(supplement(bytes.subarray(0, end)), bytes);
  assert.deepEqual(decodeZones(buffer.slice(0, end)), regions.slice(0, base));
  assert.equal(bytes.toString('ascii', end, end + 4), 'KSA1');
  assert.ok(additions.length >= 300 && bytes.length - end <= 8192);
  const locate = boundaryTowns(), districts = new Set(), counties = new Set();
  const sources = points.map(([lon, lat]) => xz(lon, lat));
  const reserved = all.slice(0, seoul.length + base);
  for (const zone of additions) {
    const [x, z, u, v, hx, hz] = zone;
    const town = locate(x, z);
    assert.ok(town && !seoulChunk(Math.floor(x / 500), Math.floor(z / 500)));
    const district = town.split('|').slice(0, 2).join(' ');
    districts.add(district);
    if (district.endsWith('군')) counties.add(district);
    assert.ok(sources.some(([a, b]) => Math.hypot(a - x, b - z) <= 75 && locate(a, b) === town));
    assert.ok([...roadsRound(x, z, 1)].some(({ bridge, half, c, d, ax, az, bx, bz }) => {
      const length = Math.hypot(bx - ax, bz - az);
      return !bridge && c >= 3 && c <= 4 && d + half < 0.1 &&
        Math.abs((bx - ax) * u + (bz - az) * v) > length * 0.998;
    }));
    for (const [a, b, , , p, q] of reserved) {
      if (Math.abs(a - x) < 1000) assert.ok(Math.hypot(a - x, b - z) > Math.hypot(p, q) + Math.hypot(hx, hz));
    }
    reserved.push(zone);
  }
  t.diagnostic(JSON.stringify({ base, additions: additions.length, districts: districts.size, counties: counties.size }));
});

test('local decoding matches an eager scan across cells and at exact boundaries', () => {
  const index = regionalZones(seoul, buffer);
  const queries = additions.concat(all.filter((_, i) => i % 101 === 0), [[0, 0], [-2000, 2000]]);
  for (const [x, z] of queries) {
    for (const r of [450, 650, 3000]) {
      const ids = zoneIds(index, x, z, r);
      assert.deepEqual(ids, zoneIds(all, x, z, r));
      assert.deepEqual(zonesNear(index, x, z, r), zonesNear(all, x, z, r));
    }
  }
  const [x, z] = additions[0];
  assert.deepEqual(zonesNear(index, x, z, 650, true), zonesNear(all.slice(0, seoul.length + base), x, z, 650));
  assert.ok(zoneIds(index, x + 450, z, 450).includes(seoul.length + base));
  assert.ok(!zonesNear(index, x + 450, z, 450).some(q => q[0] === x && q[1] === z));
  assert.deepEqual(zonesNear(index, x, z, 1e7), all);
  for (const length of [0, 7, end - 1, end + 2, bytes.length - 1])
    assert.throws(() => regionalZones([], buffer.slice(0, length)));
});

test('staying in Seoul, cancelling in flight, revisiting and stopping the final observer', async t => {
  const settle = () => new Promise(resolve => setImmediate(resolve));
  const pos = { x: 0, z: 0 };
  const ticks = new Set(), published = [], requests = [], delivered = [];
  t.mock.method(globalThis, 'setInterval', fn => { ticks.add(fn); return fn; });
  t.mock.method(globalThis, 'clearInterval', fn => ticks.delete(fn));
  const tick = () => ticks.forEach(fn => fn());
  globalThis.document = { baseURI: 'https://assets.invalid/' };
  globalThis.__game = { st: { pos }, manifest: { chunks: { '0,0': 1 } }, streamer: {
    schoolZones: rows => delivered.push(rows)
  } };
  t.after(() => { delete globalThis.document; delete globalThis.__game; });
  let finish;
  t.mock.method(globalThis, 'fetch', async (url, { signal }) => {
    if (url.pathname.endsWith('.json')) return Response.json(seoul);
    requests.push(signal);
    if (requests.length === 1) return new Promise(resolve => { finish = () => resolve(new Response(bytes)); });
    return new Response(bytes);
  });
  const one = watchZones(rows => published.push(rows)), two = watchZones(() => {});
  await settle();
  tick();
  assert.equal(requests.length, 0);
  [pos.x, pos.z] = additions[0];
  tick();
  one();
  assert.ok(!requests[0].aborted);
  two();
  assert.ok(requests[0].aborted);
  assert.equal(ticks.size, 0);
  const stop = watchZones(rows => published.push(rows));
  finish();
  await settle();
  tick();
  await settle();
  tick();
  assert.deepEqual(published.map(row => row.length), [seoul.length, seoul.length, all.length]);
  assert.deepEqual(delivered[0], zonesNear(all, pos.x, pos.z));
  for (const zone of additions.slice(1, 20)) {
    [pos.x, pos.z] = zone;
    tick();
  }
  assert.equal(requests.length, 2);
  stop();
  assert.equal(ticks.size, 0);
});
