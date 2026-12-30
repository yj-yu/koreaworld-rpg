// Offline integrity test. Does not require a KHS API cache, credentials,
// network, Python, or any extra client-side resources.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync, inflateRawSync } from 'node:zlib';
import { readCsv } from '../scripts/heritage-kr/csv.mjs';
import { pointGrid, toWorld } from '../scripts/heritage-kr/ground.mjs';
import { CITY_DATA } from '../public/journey/city-data.js';

const file = path => new URL('../' + path, import.meta.url);
const read = path => readFileSync(file(path));
const provinces = {
  gg: '경기', gw: '강원', cb: '충북', cn: '충남', jb: '전북',
  jn: '전남', gb: '경북', gn: '경남', jeju: '제주',
};
const directory = 'public/data/heritage-local/';
assert.deepEqual(readdirSync(file(directory)).sort(), Object.keys(provinces).map(k => k + '.json').sort());
const types = new Set([
  'fort', 'tomb', 'school', 'temple', 'pagoda', 'tower', 'pavilion', 'archaeology',
  'garden', 'landscape', 'shrine', 'bridge', 'monument',
]);
const provinceName = name => name === '전남광주' ? '전남' : name;
const normalized = name => name.replace(/[\s\u00b7\u2013\u2014\u2027]/g, '');
const siteKey = (province, county, title) => [province, county, normalized(title)].join('/');
const known = new Set(JSON.parse(read('public/data/gov/korea-gov.json')).units
  .filter(u => /[시군]$/.test(u.name)).map(u => provinceName(u.short) + '/' + u.name));
const register = new Map();
for (const r of readCsv(file('data/heritage/khs-sites.csv'))) {
  const key = siteKey(provinceName(r.province), r.county, r.name);
  if (!register.has(key)) register.set(key, []);
  register.get(key).push([Number(r.lat), Number(r.lon)]);
}
const labels = new Set(), ids = new Set(), areas = new Set(), observed = new Set();
const tiles = new Map(), sites = pointGrid(125);
const stamps = new Set(CITY_DATA.cities.flatMap(c => c.spots.map(s => s[2] + '/' + s[3])));
let largest = 0, matched = 0;
for (const [code, province] of Object.entries(provinces)) {
  const data = read(directory + code + '.json');
  const compressed = gzipSync(data).length;
  assert.ok(compressed <= 30 * 1024, code + ' gzip bytes ' + compressed);
  largest = Math.max(largest, compressed);
  const doc = JSON.parse(data);
  assert.equal(doc.v, 1);
  assert.equal(doc.province, province);
  assert.ok(doc.rows.length, code + ' is empty');
  let last = '';
  for (const row of doc.rows) {
    assert.ok(Array.isArray(row) && (row.length === 6 || row.length === 7));
    const [id, county, name, type, lat, lon, stamp] = row;
    assert.match(id, /^\d{13}$/);
    assert.ok(!ids.has(id), 'duplicate register ID ' + id);
    ids.add(id);
    const area = province + '/' + county, key = siteKey(province, county, name);
    assert.ok(known.has(area), area + ' missing in government directory');
    assert.ok(county >= last, code + ' county order changed');
    last = county;
    assert.ok(!labels.has(key), 'repeated label ' + key);
    labels.add(key);
    areas.add(area);
    assert.ok(types.has(type), 'untranslated category ' + type);
    observed.add(type);
    assert.match(name, /^[가-힣0-9A-Za-z ()-]{2,45}$/);
    assert.doesNotMatch(name, /사리장엄|보살|영정|초조본|십왕도|출입|비무장|군사|소장품|민통|번식지|수중|바닷길|사유지/);
    assert.ok(Number.isFinite(lat) && Number.isFinite(lon));
    assert.ok(lat > 33 && lat < 38.7 && lon > 124.5 && lon < 132, key);
    const match = (register.get(key) || []).some(([la, lo]) =>
      Math.abs(la - lat) <= 0.0000051 && Math.abs(lo - lon) <= 0.0000051);
    assert.ok(match, key + ' position does not match its county in the KHS snapshot');
    const isStamp = stamps.has(lat + '/' + lon);
    assert.equal(stamp, isStamp ? 1 : undefined, 'stamp flag for ' + key);
    if (isStamp) matched++;
    // Test across province borders, using the same approximate local metres.
    const east = lon * 89000, north = lat * 111000;
    for (const [distance, other] of sites.near(east, north, 125)) {
      assert.ok(distance >= 125, key + ' duplicates ' + other);
    }
    sites.add(east, north, key);
    const [x, z] = toWorld(lat, lon);
    const tx = Math.floor(x / 16000), tz = Math.floor(z / 16000), tile = tx + '_' + tz;
    if (!tiles.has(tile)) tiles.set(tile, []);
    const column = Math.floor(x / 40) - 400 * tx, line = Math.floor(z / 40) - 400 * tz;
    tiles.get(tile).push([line * 400 + column, key]);
  }
}
for (const [key, positions] of tiles) {
  const bytes = inflateRawSync(read('public/korea/lc_' + key + '.bin'));
  assert.equal(bytes.readUInt32LE(0), 0x434c4b53);
  assert.equal(bytes.readUInt16LE(4), 400);
  assert.equal(bytes.readUInt16LE(6), 40);
  assert.ok(bytes.length >= 160008);
  for (const [cell, name] of positions) {
    assert.ok(cell >= 0 && cell < 160000);
    assert.notEqual(bytes[8 + cell], 13, 'destination in a water cell: ' + name);
  }
}
assert.deepEqual(observed, types);
assert.ok(!ids.has('3413702200000'), 'Gyeongsan point needs independent verification');
assert.ok(ids.size >= 2400 && areas.size >= 145 && matched >= 220, 'regional coverage regressed');
for (const area of ['강원/고성군', '경남/고성군', '전남/신안군', '경북/울릉군', '제주/서귀포시']) {
  assert.ok(areas.has(area), 'lost island or namesake county ' + area);
}
console.log('[PASS] Local heritage directory:', ids.size, 'sites,', areas.size, 'municipalities,',
  matched, 'city stamps,', tiles.size, 'land tiles, largest province', largest, 'gzip bytes');
