import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { CITY_DATA } from '../public/journey/city-data.js';
import { FOOD_DATA } from '../public/journey/food-data.js';
import { createCityCore } from '../public/journey/city-core.js';
import { latitudeIndex } from '../public/journey/city-index.js';

const read = name => readFileSync(new URL('../' + name, import.meta.url));
const source = JSON.parse(read('data/journey/heritage.json'));
const origin = JSON.parse(read('public/chunks/manifest.json')).origin;
const toXZ = (lat, lon) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz];
const core = createCityCore(CITY_DATA, toXZ, {}, FOOD_DATA);
const ids = new Set(core.cities.map(c => c.id));
for (const id of Object.keys(source)) assert.ok(ids.has(id), id);
assert.ok(ids.size >= 159);
assert.ok(gzipSync(read('public/journey/city-data.js')).length < 18000);
const names = new Set();
for (const c of core.cities) {
  assert.ok(!names.has(c.name), 'ambiguous destination ' + c.name);
  names.add(c.name);
  for (const spot of c.spots) {
    assert.equal(core.cityAt(spot.x, spot.z)?.id, c.id, spot.id);
    assert.doesNotMatch(spot.name, /매장해역|해저유물/);
  }
}
for (const id of ['경북 영양군', '충남 청양군', '전남 함평군', '강원 양구군', '전남 신안군']) {
  const c = core.cities.find(c => c.id === id);
  const home = c.regions[0];
  const arrival = core.step(home.x, home.z, 10);
  assert.equal(arrival.arrive?.id, id);
  assert.equal(arrival.found.length, 0, 'travel does not award a site');
  for (const p of c.spots) {
    assert.ok(core.step(p.x, p.z, 20).found.includes(p), p.id);
    assert.equal(core.step(p.x, p.z, 30).found.length, 0);
  }
  assert.equal(core.progress(c).got, c.spots.length);
}
const restored = createCityCore(CITY_DATA, toXZ, JSON.parse(JSON.stringify(core.saved)));
assert.equal(restored.completeCount(), 5);

// Compare against exhaustive scans, including ties, out-of-range nearest towns,
// and the exact edges of the lookup window.
let seed = 700;
const sample = () => (seed = seed * 16807 % 2147483647) % 20000 - 10000;
for (const places of [false, true]) {
  const rows = Array.from({ length: 320 }, () => ({ x: sample(), z: sample(), r: Math.abs(sample()) % 900 + 1 }));
  rows.push({ x: 0, z: 20001, r: 40 }, { x: 0, z: 19999, r: 60 });
  const index = latitudeIndex(rows.slice(), places);
  assert.equal(index(0, 20000), rows.at(-2));
  const compare = (x, z) => {
    let best = null, min = Infinity;
    for (const p of rows) {
      const d = (x - p.x) ** 2 + (z - p.z) ** 2;
      if (d < min && (!places || d < p.r ** 2)) { best = p; min = d; }
    }
    assert.equal(index(x, z), best && min < best.r ** 2 ? best : null);
  };
  for (const p of rows) {
    compare(p.x, p.z - p.r);
    compare(p.x, p.z + p.r);
  }
  for (let i = 0; i < 5000; i++) compare(sample(), sample());
}
console.log('[PASS] regional heritage, saved stamps and indexed proximity');
