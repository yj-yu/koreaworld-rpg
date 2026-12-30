import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createBuildingLookup, nearestStation } from '../src/hud-proximity.js';

const json = file => JSON.parse(readFileSync(new URL('../public/' + file, import.meta.url)));
const manifest = json('chunks/manifest.json');
const { towns } = json('data/country/towns.json');

// Match the previous HUD scan, including its strict edges, row priority
// and the exact distance used to compare with regional landmarks.
function checkBuilding(find, buildings, x, z) {
  const expected = buildings.find(b => Math.abs(b[0] - x) < 28 && Math.abs(b[1] - z) < 28);
  assert.equal(find(x, z), expected?.[3] || '', 'building at ' + x + ', ' + z);
}

function checkStation(stations, x, z) {
  let expected = null, distance = Infinity;
  for (const p of stations) {
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < distance) { expected = p; distance = d; }
  }
  const result = nearestStation(stations, x, z);
  assert.equal(result.station, expected, 'station at ' + x + ', ' + z);
  assert.equal(result.distance, distance);
}

test('building lookup keeps square corners and the first source match as bounds expand', () => {
  const buildings = [];
  const find = createBuildingLookup(buildings);
  assert.equal(find(0, 0), '');
  for (const [x, z] of [[0, 0], [-12345, 67890], [300000, -65000], [1234, 445000]]) {
    assert.equal(find(x, z), '');
    buildings.push([x, z, 4, '첫 건물']);
    for (const dx of [-28, -27.999, 0, 27.999, 28]) {
      for (const dz of [-28, -27.999, 0, 27.999, 28]) checkBuilding(find, buildings, x + dx, z + dz);
    }
    buildings.push([x + 15, z - 15, 50, '두 번째 건물']);
    assert.equal(find(x + 15, z - 15), '첫 건물');
    assert.equal(find(x + 28, z - 28), '두 번째 건물');
  }
});

test('nearby building queries keep source order across strip boundaries without reading distant rows again', () => {
  let reads = 0;
  const far = [9000, 0, 1, 'far'];
  Object.defineProperty(far, 0, { get() { reads++; return 9000; } });
  for (const edge of [-256, 0, 256]) {
    const rows = [far, [edge + 10, 1, 1, 'first'], [edge - 10, 1, 1, 'second']];
    const find = createBuildingLookup(rows);
    assert.equal(find(edge, 1), 'first');
    reads = 0;
    assert.equal(find(edge - 1, 1), 'first');
    assert.equal(find(edge - 18, 1), 'second');
    assert.equal(find(edge + 38, 1), '');
    rows.push([edge + 38, 1, 1, 'later']);
    assert.equal(find(edge + 38, 1), 'later');
    assert.equal(reads, 0);
  }
});

test('station objects and source order survive exact ties and later extensions', () => {
  const stations = [];
  checkStation(stations, 0, 0);
  const a = { name: '북쪽', x: -3, z: -4 };
  const b = { name: '남쪽', x: 3, z: 4 };
  stations.push(a, b, { ...a });
  assert.equal(nearestStation(stations, 0, 0).station, a);
  checkStation(stations, 0, 0.001);
  stations.push({ name: '환승역', x: 0, z: 0 });
  checkStation(stations, 0, 0);
  assert.equal(nearestStation(stations, 0, 0).distance, 0);
  // Both squares sum to 10201. Math.hypot may round the two differently.
  checkStation([{ x: 101, z: 0 }, { x: 99, z: 20 }], 0, 0);
  checkStation([{ x: 99, z: 20 }, { x: 101, z: 0 }], 0, 0);
});

test('town readings agree with a full scan before and after adding provincial stops and buildings', t => {
  const buildings = manifest.namedBuildings.slice();
  const find = createBuildingLookup(buildings);
  const stations = manifest.places.filter(p => p.kind === 'station');
  const checkTowns = () => {
    for (const [, x, z] of towns) {
      checkStation(stations, x, z);
      checkBuilding(find, buildings, x, z);
    }
  };
  checkTowns();
  for (const [name, , x, z] of json('data/small-stations.json').s) {
    stations.push({ name, x, z, kind: 'station' });
    checkStation(stations, x, z);
  }
  for (const region of ['gangwon', 'jeolla', 'jeju']) {
    for (const { x, z, h, n } of json('data/base-buildings/' + region + '.json').rows) {
      buildings.push([x, z, h, n]);
      checkBuilding(find, buildings, x, z);
    }
  }
  checkTowns();
  // Exercise actual hits inside the original bounds as well as distant misses.
  for (const [x, z] of manifest.namedBuildings) checkBuilding(find, buildings, x, z);
  t.diagnostic(JSON.stringify({ towns: towns.length, buildings: buildings.length, stations: stations.length }));
});
