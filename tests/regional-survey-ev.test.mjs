import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as THREE from 'three';
import { createOsmFuelStations, D, decodeFuel } from '../public/traffic-ext/fuel-stations.js';
import { fuelGrid } from '../public/traffic-ext/fuel-grid.js';
import { evNearest } from '../public/lib/ev-charge.js';
import { evParkingCheck } from '../scripts/lib/ev-parking.mjs';
import { preservedRows } from '../scripts/lib/standard-ev.mjs';
import { boundaryTowns } from '../scripts/lib/country/town-boundaries.mjs';
import { xz } from '../scripts/lib/korea-cells.mjs';

const file = 'public/data/fuel-osm.bin';
const bytes = readFileSync(file);
const { n, s } = decodeFuel(Uint8Array.from(bytes).buffer);
const base = preservedRows(bytes);
const added = Array.from({length: n - base.length}, (_, i) => {
  const offset = 12 + (base.length + i) * 11;
  const x = bytes.readInt32LE(offset) / 10, z = bytes.readInt32LE(offset + 4) / 10;
  return { x, z, offset, slot: (base.length + i) * D };
});

test('supplement only adds survey EV bays near distinct non-Seoul public data points', t => {
  const clear = evParkingCheck();
  const places = boundaryTowns(), districts = new Set(), counties = new Set(), used = new Set();
  const source = JSON.parse(readFileSync('data/places/ev-standard.json'));
  const stations = source.rows.map(([lon, lat, province, year, cap]) => ({ point: xz(lon, lat), province, year, cap }));
  assert.ok(added.length >= 300 && added.length * 11 <= 5000);
  assert.ok(base.length >= 1500);
  let countyRows = 0, bays = 0;
  for (const { x, z, offset } of added) {
    const kind = bytes[offset + 10];
    assert.ok(clear(x, z, kind === 25 ? Math.hypot(5.5, 3.75) : Math.hypot(3, 3.5)));
    assert.ok(kind === 24 || kind === 25);
    assert.equal(bytes[offset + 9], 0, 'no extra parked cars');
    const area = places(x, z);
    const [province, district] = area.split('|');
    assert.notEqual(province, '서울');
    districts.add(province + district);
    if (district.endsWith('군')) {
      counties.add(province + district);
      countyRows++;
    }
    const match = stations.find(({ point: [u, v], province: p, cap, year }) =>
      province === p && year >= 2015 && year <= 2020 && (!(kind & 1) || cap === 4) &&
      Math.hypot(u - x, v - z) <= 40 && places(u, v) === area);
    assert.ok(match && !used.has(match));
    used.add(match);
    bays += kind & 1 ? 4 : 2;
  }
  assert.ok(countyRows >= 90 && districts.size >= 100);
  t.diagnostic(JSON.stringify({ sites: added.length, bays, districts: districts.size,
    counties: counties.size, countyRows, bytes: added.length * 11 }));
});

test('only loaded charging bays participate in the EV interaction, never towing', async t => {
  const scene = new THREE.Scene();
  let loaded = false;
  const game = globalThis.__game = { streamer: { hasTerrainAt: () => loaded }, heightAt: () => 5 };
  t.after(() => { delete globalThis.__game; });
  const mock = t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync('public/' + url)));
  const api = createOsmFuelStations({ THREE, scene, assetUrl: path => path });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(api.stations, n);
  api.update(2, added[0], 'day');
  assert.equal(api.mesh.count, 0);
  loaded = true;
  for (const { x, z, slot } of added) {
    for (const time of ['day', 'night']) {
      api.update(2, { x, z }, time);
      const hit = evNearest(game, x, z, 4);
      assert.ok(hit && hit.d < 0.05);
      assert.equal(hit.bays, s[slot + 6]);
      assert.equal(api.nearest(x, z, -1, 1), null);
      assert.ok(api.shown[0] <= 40 && api.mesh.count <= 120);
    }
  }
  assert.equal(mock.mock.callCount(), 1);
  api.dispose();
  assert.equal(game.fuelStationsOsm, undefined);
  assert.equal(scene.children.length, 0);
  assert.equal(api.stations, 0);
});

test('bucket collisions preserve tile boundaries, iteration order and 32-bit links', () => {
  for (const size of [0, 3, 65535, 65536]) {
    const data = new Float32Array(D * size);
    for (let i = 0; i < size; i++) {
      data[i * D] = i % 2 ? 0 : -65536000;
      data[i * D + 1] = -1;
    }
    const grid = fuelGrid({s: data, n: size}, D);
    let next = 1;
    grid.nearby(0, -1, id => {
      assert.equal(id, next);
      next += 2;
    }, 0);
    assert.equal((next - 1) / 2, Math.floor(size / 2));
  }
});
