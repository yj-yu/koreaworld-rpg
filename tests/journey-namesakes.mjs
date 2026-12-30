import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { CITY_DATA } from '../public/journey/city-data.js';
import { PHOTO_DATA } from '../public/journey/photo-data.js';
import { journeyRows } from '../public/journey/search-index.js';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url), 'utf8');
const { origin } = JSON.parse(read('chunks/manifest.json'));
const project = (lat, lon) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz];
const live = journeyRows(project);

// Even sites whose official names omit their district can be found by a
// province and county query, including both Goseongs and both Gwangjus.
for (const city of CITY_DATA.cities) {
  for (const [name, , lat, lon] of city.spots) {
    const [x, z] = project(lat, lon);
    assert.ok(live.some(([n, subtitle, , a, b]) =>
      n === name && subtitle.includes(city.id + ' 🎫') && Math.hypot(x - a, z - b) < 400
    ), city.id + ' / ' + name);
  }
}

const dict = JSON.parse(read('i18n/en.json'));
const win = { __i18nStrict: false };
const ctx = vm.createContext({
  window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' },
  MutationObserver: class { observe() {} disconnect() {} takeRecords() {} },
  URL, fetch: async () => ({ ok: true, json: async () => dict }),
});
vm.runInContext(read('i18n/i18n.js'), ctx);
await win.__i18n.enable();
for (const [id, province] of [['강원 고성군', 'Gangwon'], ['경남 고성군', 'Gyeongnam'], ['경기 광주시', 'Gyeonggi']]) {
  const row = live.find(r => r[1].startsWith(id + ' 🎫'));
  const subtitle = win.__i18n.tr(row[1]);
  assert.ok(subtitle.includes(province) && subtitle.includes('city stamp'), subtitle);
}

// Synthetic walkable distances in metres. Do not persist any fixture in
// the game register. A photo and stamp may share the same nearby pin.
const label = '동명 시험 지점';
const fixture = (id, kind, x) => ({ id, spots: [[label, kind, x, 0]] });
const n = CITY_DATA.cities.length, p = PHOTO_DATA.cities.length;
try {
  PHOTO_DATA.cities.push(fixture('강원 고성군', 'p', 0), fixture('경남 고성군', 'p', 300000));
  CITY_DATA.cities.push(fixture('강원 고성군', 'l', 399.99), fixture('경남 고성군', 'l', 300001), fixture('경기 광주시', 's', 400));
  const rows = journeyRows((x, z) => [x, z]).filter(row => row[0] === label);
  assert.deepEqual(rows, [
    [label, '강원 고성군 📸 사진 명소, 강원 고성군 🎫 도시 도장', 'p', 0, 0],
    [label, '경남 고성군 📸 사진 명소, 경남 고성군 🎫 도시 도장', 'p', 300000, 0],
    [label, '경기 광주시 🎫 도시 도장', 's', 400, 0],
  ]);
} finally {
  CITY_DATA.cities.length = n;
  PHOTO_DATA.cities.length = p;
}
assert.deepEqual(journeyRows(project), live);
console.log('[PASS] Province-qualified journey search, English, distant namesakes and the 400 m boundary');
