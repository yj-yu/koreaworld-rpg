import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { CITY_DATA } from '../public/journey/city-data.js';
import { PHOTO_DATA } from '../public/journey/photo-data.js';
import { VIEW_DATA } from '../public/journey/view-data.js';
import { VIEW_TOP } from '../public/journey/view-top.js';
import { createViewCore } from '../public/journey/view-core.js';
import { createCityCore } from '../public/journey/city-core.js';
import { createPhotoCore } from '../public/journey/photo-core.js';
import { scenicSpots } from '../public/journey/scenic-core.js';
import { englishSite } from '../public/journey/heritage-directory-core.js';
import {
  albumLocations, albumEnglish, findAlbumLocations, lastPhotoDate,
} from '../public/journey/album-directory-core.js';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url), 'utf8');
const dict = JSON.parse(read('i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' },
  MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(read('i18n/i18n.js'), ctx);
await win.__i18n.enable();
const en = name => englishSite(name, win.__i18n);
const O = JSON.parse(read('chunks/manifest.json')).origin;
const toXZ = (lat, lon) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz];
const core = createCityCore(CITY_DATA, toXZ);
const photo = createPhotoCore(PHOTO_DATA, toXZ, core.saved);
const view = createViewCore(VIEW_DATA, toXZ, core.saved, VIEW_TOP);
const scenic = scenicSpots(CITY_DATA.cities, toXZ, {
  projected: core.cities, skipCities: PHOTO_DATA.cities.map(c => c.id), avoid: [...photo.spots, ...view.views],
});
const cd = { core, photo, scenic };
const origin = scenic[0];
const count = scenic.length + photo.spots.length;
const rows = () => albumLocations(cd, origin);
assert.ok(count > 400);
assert.equal(rows().length, count);
assert.equal(new Set(rows().map(row => row.id)).size, count);
assert.equal(findAlbumLocations(rows(), { status: 'yes' }).length, 0);
const t = Date.parse('2026-12-12T15:00:00Z');
core.saved.album = { ['s:' + origin.id]: { l: t, n: 2 }, unknown: { l: t } };
photo.saved[photo.spots[0].id] = t - 1;
const before = JSON.stringify(core.saved);
const list = rows();
const find = options => findAlbumLocations(list, options, en);
assert.equal(list[0].distance, 0);
const byKey = new Map([
  ...scenic.map(s => ['s:' + s.id, s]),
  ...photo.spots.map(s => ['p:' + s.id, s]),
]);
for (const row of list) {
  const spot = byKey.get(row.id);
  assert.ok(spot);
  for (const field of ['name', 'city', 'x', 'z']) assert.equal(row[field], spot[field]);
}
assert.equal(find({ status: 'no' }).length, count - 2);
const stamped = find({ status: 'yes', recent: true });
assert.deepEqual(stamped.map(lastPhotoDate), ['2026-12-13', '2026-12-12']);
assert.deepEqual(stamped.map(row => row.metro), [false, true]);
assert.equal(find({ status: 'yes', radius: 1, province: list[0].province }).length, 1);
// Distance, recent and province filters should never eagerly normalize
// every name. Text queries fill keys for eligible rows only.
assert.ok(list.every(row => row.search === null));
const region = list[0].province;
assert.ok(find({ province: region, query: list[0].name }).includes(list[0]));
assert.ok(list.every(row => (row.search !== null) === (row.province === region)));
assert.ok(find({ query: '경 주' }).length);
// Initials mixed with punctuation remain literal input, not a pattern.
for (const query of ['ㄱ.*ㄷ', 'ㄱ[', 'ㄱ|ㄹ', 'ㄱ'.repeat(101)]) {
  assert.deepEqual(find({query}), [], query);
}
assert.ok(list.every(row => !row.english));
// A player can paste the district and label together or type initials
// without translating or storing another copy of the catalogue.
const initials = text => text.replace(/[가-힣]/g, c =>
  'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((c.charCodeAt(0) - 0xac00) / 588)]);
for (const row of list) {
  if (row.metro) continue;
  const district = row.city.split(' ').at(-1).replace(/[시군]$/, '');
  for (const query of [initials(row.name), row.city.replaceAll(' ', '') + row.name,
    district + row.name, row.city + ' ' + initials(row.name)]) {
    assert.ok(find({query}).includes(row), query);
  }
}
assert.ok(find({query:'강릉시경포대'}).some(row => row.name === '강릉 경포대'));
const sample = {...list[0], city:'강원 강릉시', province:'강원', search:'강원강릉시|경포대'};
for (const query of ['강릉ㄱㅍㄷ','강릉시경ㅍ대','강원강릉경포대','ㄱㄹㅅ ㄱㅍㄷ']) {
  assert.deepEqual(findAlbumLocations([sample],{query}),[sample]);
}
for (const query of ['릉시경포대','강릉ㄱㅂㄷ','강릉경포대역','강릉시청경포대']) {
  assert.deepEqual(findAlbumLocations([sample],{query}),[]);
}
assert.ok(list.every(row => !row.english));
assert.ok(find({ query: 'GYEONG-JU' }).length);
for (const [i, row] of list.entries()) {
  assert.ok(!i || row.distance >= list[i - 1].distance);
  const { name, city } = albumEnglish(row, en);
  assert.doesNotMatch(name + city, /[가-힣]/);
  assert.ok(find({ query: row.name.normalize('NFD'), province: row.province }).includes(row), row.name);
  assert.ok(find({ query: name, province: row.province }).includes(row), name);
}
assert.equal(JSON.stringify(core.saved), before);
console.log('[PASS] photo directory', { count, regions: new Set(list.map(row => row.province)).size });
