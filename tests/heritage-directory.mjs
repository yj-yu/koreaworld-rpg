import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gzipSync } from 'node:zlib';
import { CITY_DATA } from '../public/journey/city-data.js';
import { createCityCore } from '../public/journey/city-core.js';
import {
  englishSite, findHeritage, heritageRows, nearestProvince, provinceLoader, provinces, types,
} from '../public/journey/heritage-directory-core.js';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url), 'utf8');
const dict = JSON.parse(read('i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' },
  MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(read('i18n/i18n.js'), ctx);
await win.__i18n.enable();
for (const key of Object.values(types)) assert.ok(dict[key], key);
for (const file of ['journey/heritage-directory.js', 'journey/directory-controls.js']) {
  for (const [, key] of read(file).matchAll(/'([가-힣][^']+)'/g)) assert.ok(dict[key], key);
}

const O = JSON.parse(read('chunks/manifest.json')).origin;
const toXZ = (lat, lon) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz];
const [x, z] = toXZ(33.32272, 126.83038);
const { cities, cityAt } = createCityCore(CITY_DATA, toXZ);
for (const [lat, lon, expected] of [
  [38.094, 127.2339, '경기'], // Pocheon stamp near Gangwon
  [37.05216, 127.48925, '충북'], // Eumseong side of Mangi fortress
  [37.05387, 127.48935, '경기'], // Anseong side, within the same stamp radius
  [36.7205, 127.2751, '충남'], // Cheonan township, protected tree
]) {
  const [x, z] = toXZ(lat, lon);
  assert.equal(nearestProvince(cities, { x, z }, cityAt), expected);
}
assert.equal(nearestProvince(cities, { x, z }), '제주');
assert.equal(nearestProvince(cities, { x: 0, z: 0 }), '경기');
const ids = new Set();
let total = 0, stamp = 0, largest = 0;
assert.equal(provinces.length, 9);
for (const [province, , address] of provinces) {
  const src = readFileSync(address);
  largest = Math.max(largest, gzipSync(src).length);
  const payload = JSON.parse(src);
  let translations = 0;
  const rows = heritageRows(payload, province, { x, z }, toXZ, s => {
    translations++;
    return englishSite(s, win.__i18n);
  });
  const districts = new Set(payload.rows.map(row => row[1]));
  assert.equal(translations, 0, 'opening a province does not translate the directory');
  for (const query of ['', '산성', 'ㅅㅅ', '경주 향교', '고령군ㅈㅅㅅ']) findHeritage(rows, { query });
  assert.equal(translations, 0, 'Korean and initial searches stay on published names');
  const page = rows.slice(0, 6);
  for (const row of page) {
    assert.equal(row.enName, englishSite(row.name, win.__i18n));
    assert.equal(row.enDistrict, englishSite(row.district, win.__i18n));
  }
  assert.equal(translations, page.length + new Set(page.map(r => r.district)).size, 'only visible English labels');
  // A district filter must not populate labels outside its results.
  findHeritage(rows, { district: page[0].district, query: 'temple' });
  const warmed = new Set([...page, ...rows.filter(r => r.district === page[0].district)]);
  assert.equal(translations, warmed.size + new Set(page.map(r => r.district)).size);
  // Numbers can occur in a translated label as well as a registry ID.
  findHeritage(rows, { query: '0' });
  findHeritage(rows, { query: 'temple' });
  for (const row of rows) assert.equal(row.enDistrict, englishSite(row.district, win.__i18n));
  assert.equal(translations, rows.length + districts.size, province);
  assert.throws(() => heritageRows(payload, 'Other', { x, z }, toXZ));
  for (const [i, site] of rows.entries()) {
    assert.ok(!ids.has(site.id), site.id);
    ids.add(site.id);
    assert.doesNotMatch(site.enName, /[가-힣]/, site.name);
    assert.doesNotMatch(site.enDistrict, /[가-힣]/, site.district);
    assert.ok(i === 0 || rows[i - 1].distance <= site.distance);
    assert.ok(findHeritage(rows, { query: site.id })[0] === site);
    if (site.stamp) {
      assert.equal(nearestProvince(cities, site, cityAt), province, site.name);
      assert.ok(cities.some(c => c.spots.some(p => Math.hypot(p.x - site.x, p.z - site.z) < 2)), site.name);
      stamp++;
    }
    total++;
  }
  // Keep the displayed county even when the formal title repeats its stem,
  // such as 고령군 + 고령 주산성. Search results retain proximity order.
  for (const row of rows) {
    const stem = row.district.slice(0, -1);
    const site = row.name.startsWith(stem + ' ') ? row.name.slice(stem.length + 1) : row.name;
    const query = (row.district + site).replaceAll(' ', '');
    const short = (stem + site).replaceAll(' ', '');
    assert.ok(findHeritage(rows, { query: short }).includes(row), short);
    const matches = findHeritage(rows, { query });
    assert.ok(matches.includes(row), query);
    assert.ok(matches.every(m => m.district === row.district), query);
    assert.ok(matches.every((m, i) => !i || m.distance >= matches[i - 1].distance), query);
  }
  const first = rows[0];
  for (const query of [first.enName, first.name, first.enDistrict + ' ' + first.id]) {
    assert.equal(findHeritage(rows, { query, district: first.district, type: first.type })[0], first);
  }
  const joined = (first.enDistrict + first.enName).replaceAll(' ', '').toUpperCase();
  assert.ok(findHeritage(rows, { query: joined, type: first.type }).includes(first));
  assert.deepEqual(findHeritage(rows, { stamp: true }), rows.filter(r => r.stamp));
  if (province === '경북') {
    const match = rows.find(r => r.id === '1333700610000');
    assert.ok(match?.stamp);
    const filters = { stamp: true, type: 'fort', district: '고령군' };
    for (const query of ['고령주산성', '고령ㅈㅅㅅ', '고령군주산성', '고령군 고령 주산성', 'ㄱㄹㄱㅈㅅㅅ', '고령군ㅈㅅㅅ', 'ㄱㄹㄱ 주산성 700610000']) {
      assert.deepEqual(findHeritage(rows, { query: query.normalize('NFD'), ...filters }), [match], query);
    }
    assert.deepEqual(findHeritage(rows, { query: '고령군주산성', type: 'temple' }), []);
    assert.deepEqual(findHeritage(rows, { query: '고령군주산성', district: '영덕군' }), []);
    assert.deepEqual(findHeritage(rows, { query: '영덕군주산성' }), []);
  }
  assert.deepEqual(findHeritage(rows, { query: 'no such name 99999999999' }), []);
  // A single query can match three different fields. Keep ID fragments
  // searchable without embedding each 13-digit ID in a bilingual string.
  for (const district of districts) {
    const site = rows.find(row => row.district === district);
    const suffix = site.id.slice(-5);
    const query = [site.enDistrict, site.name.normalize('NFD'), suffix].join(' ');
    assert.ok(findHeritage(rows, { query }).includes(site), query);
    const bySuffix = findHeritage(rows, { district, query: suffix });
    assert.ok(bySuffix.every(r => r.district === district));
    assert.ok(bySuffix.includes(site));
  }
  assert.equal(translations, rows.length + districts.size, 'typing must not trigger translation');
}
// Exercise the cold numeric fallback before any page or English search.
{
  const sample = heritageRows({ v: 1, province: '경북', rows: [
    ['1111111111111', '경주시', '제2탑', 'pagoda', 35.8, 129.2],
    ['2222222222222', '경주시', '신라탑', 'pagoda', 35.8, 129.2],
  ] }, '경북', { x, z }, toXZ, s => ({ '경주시': 'Gyeongju', '제2탑': 'Tower 2', '신라탑': 'Silla tower' })[s]);
  for (const query of ['2', '경주 tower 2', 'GYEONGJUTOWER 2']) {
    assert.deepEqual(findHeritage(sample, { query }), sample, query);
  }
  assert.deepEqual(findHeritage(sample, { query: '제2 ㅌ tower' }), [sample[0]]);
}

assert.ok(total >= 2000 && stamp > 150 && largest <= 30000);
assert.throws(() => heritageRows({ v: 1, province: 'x', rows: [['bad']] }, 'x', { x, z }, toXZ));

// Simulate two unanswered requests and then a close. Late data must never replace the active page.
const requests = [], seen = [], errors = [];
const controller = new AbortController();
const load = provinceLoader(controller.signal, (url, { signal }) => new Promise(resolve => requests.push({
  url, signal, answer: body => resolve({ ok: true, json: async () => body }),
})));
assert.equal(requests.length, 0);
const open = key => load(key, value => seen.push(value), error => errors.push(error));
const a = open('경기'), b = open('강원');
assert.equal(requests.length, 2);
assert.ok(requests[0].signal.aborted);
assert.equal(requests[1].url, provinces[1][2]);
requests[1].answer('current');
requests[0].answer('stale');
await Promise.all([a, b]);
const c = open('전남');
controller.abort();
requests[2].answer('closed');
await c;
await open('경북');
assert.deepEqual(seen, ['current']);
assert.equal(requests.length, 3);
assert.deepEqual(errors, []);
console.log('[PASS] Heritage directory', { total, stamp, largest });
