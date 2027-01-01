import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import * as THREE from 'three';
import { fuelGrid } from '../public/traffic-ext/fuel-grid.js';
import { createOsmFuelStations, D } from '../public/traffic-ext/fuel-stations.js';
import * as EVC from '../public/lib/ev-charge.js';

const src = readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8');
const J = JSON.parse(readFileSync(new URL('../public/data/phone.json', import.meta.url)));
const data = rows => fuelGrid({
  n: rows.length, s: rows.flatMap(([x, z, type = 0]) => [x, z, 0, 0, 1, 1, type])
}, D);

// Drive the actual phone callbacks, without starting the rest of the apps.
function phone(G, car, P = { x: 0, z: 0 }) {
  const previews = [];
  G.map = { preview: pin => previews.push(pin) };
  const context = {
    G, P, st: { mode: 'drive', car }, EVC, J, T: J.t, window: {},
    R: Math.round, H: Math.hypot, atan2: Math.atan2, PI: Math.PI,
    row: (icon, label, detail, distance, choose) => ({ icon, label, detail, distance, choose, toString: () => label }),
    dist: n => n, card: (_, body) => body, f: k => k, note: x => x, esc: x => x, close() {},
    airfields: [{ name: '공항', terminals: [{ x: 30, z: 100 }] }]
  };
  const math = src.match(/const dd = [^;]+;/)[0];
  const cards = src.slice(src.indexOf('const pinEstimate ='), src.indexOf('const restCard ='));
  return { previews, ...runInNewContext(math + cards + '\n({evCard, fuelCard, dir})', context) };
}

test('phone bearings distinguish all eight directions around an off-origin town', () => {
  const { dir } = phone({}, {}, { x: 84235, z: -5286 });
  const offsets = [[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]];
  assert.deepEqual(offsets.map(([x, z]) => dir({ x: 84235 + 800 * x, z: -5286 + 800 * z })), J.dir);
});

test('strict outer radius, inclusive render seam, stable ties, and no rescue of rejected nearby sites', () => {
  const grid = data([[0, 0], [1499, 0], [0, -1500], [-1500, 0], [3000, 0, 3]]);
  assert.deepEqual(grid.direction(0, 0, false, []), { x: 0, z: -1500, d: 1500, bays: 0, estimated: true });
  assert.equal(grid.direction(0, 0, true, []), null);
  assert.equal(grid.direction(1, 0, true, []).bays, 3);
  assert.equal(grid.direction(NaN, 0, true, []), null);
  assert.equal(grid.direction(0, Infinity, false, []), null);
  assert.equal(grid.direction(0, 0, false, [[0, 1], [100, 0]]).d, 0);
  assert.equal(grid.direction(0, 0, false, [[0, 1]]).estimated, false);
  assert.equal(grid.nearest(0, 0, 1500, 3500), null, 'towing still skips EV bays and the strict lower limit');
});

test('petrol, diesel and LPG cars preview pump coordinates while an EV sees only the charger', () => {
  const mixed = data([[0, 2200], [0, 1800, 2]]);
  const G = { fuelStationsOsm: { direction: (x, z, ev = false) => mixed.direction(x, z, ev, []) } };
  for (const vid of ['compact', 'truck_1t', 'sedan_mid']) {
    const { fuelCard, evCard, previews } = phone(G, { vid, tank: 45, fuel: 3 });
    assert.equal(evCard(), '');
    const row = fuelCard();
    assert.equal(row.distance, 2200);
    assert.match(row.detail, /남.*지도상 추정 위치/);
    assert.equal(previews.length, 0);
    row.choose();
    assert.equal(previews[0].label, J.t.fuelSpot);
    assert.deepEqual([previews[0].x, previews[0].z], [0, 2200]);
  }
  const { fuelCard, evCard, previews } = phone(G, { ev: true, cap: 80, batt: 12 });
  assert.equal(fuelCard(), '');
  const row = evCard();
  assert.doesNotMatch(row.detail, /kW/);
  row.choose();
  assert.deepEqual([previews[0].label, previews[0].x, previews[0].z], [J.t.evSpot, 0, 1800]);
  assert.equal(EVC.evNearest(G, 0, 0, 3000), null, 'an estimated pin is not a working charger');
});

test('nearer signs, rest facilities and previous renderer versions remain usable', () => {
  const G = { fuelStations: { drawn: () => [{ x: 500, z: 0 }] },
    streamer: { root: { children: [{ children: [{ userData: { signInfo: [[100, 0, 0, '산골주유소']] } }] }] } },
    fuelStationsOsm: { evNear: () => ({ x: 250, z: 0, bays: 3, d: 250 }) } };
  const petrol = phone(G, { tank: 50, fuel: 20 });
  assert.equal(petrol.fuelCard().label, '산골주유소');
  G.streamer = null;
  assert.equal(petrol.fuelCard().distance, 500);
  const electric = phone(G, { ev: true, batt: 40 });
  assert.match(electric.evCard().detail, /100 kW/);
  G.scene = { userData: { restLots: new Map([[1, { survey: true, evAt: [30, 0, 2] }]]) } };
  assert.equal(electric.evCard().label, J.t.evRest);
  assert.equal(petrol.fuelCard().label, J.t.restFuelPh);
  G.fleet = { isBoat: true };
  assert.equal(petrol.fuelCard(), J.t.fuelPort);
  G.fleet = { isAircraft: true };
  assert.match(petrol.fuelCard(), /^공항/);
  G.fleet = { phoneTaxi: true };
  assert.equal(petrol.fuelCard(), '');
});

test('the live renderer can guide beyond view without drawing, charging, or requesting more data', async t => {
  const bytes = readFileSync(new URL('../public/data/fuel-osm.bin', import.meta.url));
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(bytes));
  const scene = new THREE.Scene();
  const sites = createOsmFuelStations({ THREE, scene, assetUrl: path => path });
  t.after(() => sites.dispose());
  await new Promise(resolve => setImmediate(resolve));
  const i = Array.from({ length: bytes.readUInt32LE(8) }, (_, i) => 12 + i * 11).find(i => bytes[i + 10] & 8);
  const x = bytes.readInt32LE(i) / 10 + 2200, z = bytes.readInt32LE(i + 4) / 10;
  assert.ok(sites.direction(x, z, true).estimated);
  assert.equal(sites.evNear(x, z, 3000), null);
  assert.equal(sites.mesh.count, 0);
  assert.equal(fetch.mock.callCount(), 1);
  sites.dispose();
  assert.equal(sites.direction(x, z, true), null);
});
