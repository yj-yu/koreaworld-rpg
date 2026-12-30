import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { createFuelStations, decodeFuel, D } from '../public/traffic-ext/fuel-stations.js';
import { towStation } from '../public/jobs/tow.js';

async function stations(bytes) {
  const scene = new THREE.Scene(), old = globalThis.fetch;
  try {
    globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => bytes });
    const api = createFuelStations({ scene, THREE, assetUrl: path => path });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(api.stations, decodeFuel(bytes).n);
    return api;
  } finally {
    globalThis.fetch = old;
  }
}

// Same distance in different grid cells uses source order. The EV site
// and the station at the breakdown must never hide an eligible garage.
const sample = [[0, 0], [250, 0], [3500, 0], [-260, 0, 8], [300, 0], [-300, 0]];
const buffer = new ArrayBuffer(12 + 11 * sample.length), view = new DataView(buffer);
view.setUint32(0, 0x4c455546, true);
view.setUint32(8, sample.length, true);
sample.forEach(([x, z, flag = 0], i) => {
  const at = 12 + i * 11;
  view.setInt32(at, x * 10, true);
  view.setInt32(at + 4, z * 10, true);
  view.setUint8(at + 10, flag);
});
const fixture = await stations(buffer);
assert.deepEqual(fixture.nearest(0, 0), { x: 0, z: 0, d: 0 });
assert.equal(fixture.nearest(0, 0, 300, 3500), null);
assert.deepEqual(towStation({ fuelStations: fixture }, 0, 0), { x: 300, z: 0, d: 300 });
assert.equal(towStation({}, 0, 0), undefined);
fixture.dispose();

const game = {}, points = [];
for (const [key, name] of [['fuelStations', 'fuel-stations'], ['fuelStationsOsm', 'fuel-osm']]) {
  const bytes = Uint8Array.from(readFileSync(new URL('../public/data/' + name + '.bin', import.meta.url))).buffer;
  game[key] = await stations(bytes);
  const { n, s } = decodeFuel(bytes);
  for (let i = 0; i < n * D; i += D) if (!s[i + 6]) points.push([s[i], s[i + 1]]);
}
for (const [x, z] of points) {
  let expected;
  for (const [a, b] of points) {
    if (Math.abs(a - x) >= 3500 || Math.abs(b - z) >= 3500) continue;
    const d = Math.hypot(a - x, b - z);
    if (d > 250 && d < (expected?.d ?? 3500)) expected = { x: a, z: b, d };
  }
  assert.deepEqual(towStation(game, x, z), expected);
}
for (const api of Object.values(game)) api.dispose();
console.log('[PASS] tow garage selection at', points.length, 'regional fuel sites');
