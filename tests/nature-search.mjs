import assert from 'node:assert/strict';
import { bake } from '../scripts/nature/pack-camps.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { romanizeKo } from '../src/road-name-roman.js';
import { districts, kinds, districtKey, pageFor, prefix, queryPlan } from '../public/app-ext/nature-query.js';
import { lookupNature, selectNature } from '../public/app-ext/nature-search.js';

const folder = new URL('../public/data/nature-search/', import.meta.url);
const page = id => readFileSync(new URL(id + '.json', folder), 'utf8');
const shore = new Map();
const places = new Map(), regions = new Set(), types = new Set();
const sizes = [], gzip = [];
for (const file of readdirSync(folder)) {
  assert.match(file, /^[0-9a-f]{2}\.json$/);
  const raw = readFileSync(new URL(file, folder), 'utf8');
  sizes.push(Buffer.byteLength(raw));
  gzip.push(gzipSync(raw).length);
  assert.doesNotMatch(raw, /[\u00b7\u2013\u2014]/);
  const [districts, groups] = JSON.parse(raw);
  for (const [key, data] of Object.entries(groups)) {
    assert.equal(pageFor(key) + '.json', file);
    for (const [name, en, index, kind, lat, lon, id] of JSON.parse(data)) {
      const label = districts[index];
      assert.ok(label && !label.startsWith('서울특별시'));
      if (id.startsWith('shore:')) {
        assert.match(id, /^shore:[a-z0-9-]+$/);
        assert.equal(kind, 'beach');
        shore.set(id.slice(6), { name, label, lat, lon });
      } else assert.match(id, /^[nwr]\d+$/);
      assert.ok(lat > 3302000 && lat < 3900000 && lon > 12410000 && lon < 13197000);
      assert.ok(Object.hasOwn(kinds, kind));
      const signature = [name, en, label, kind, lat, lon].join('|');
      const district = label.split(' ').at(-1);
      if (!places.has(id)) {
        const keys = [prefix(name), prefix(romanizeKo(name)), prefix(en), districtKey(district, romanizeKo) + '/' + kind];
        places.set(id, { signature, pending: new Set(keys.filter(Boolean)) });
      }
      const place = places.get(id);
      assert.equal(place.signature, signature);
      assert.ok(place.pending.delete(key), id + ' indexed twice or under wrong key ' + key);
      regions.add(label);
      types.add(kind);
    }
  }
}
for (const [id, place] of places) assert.equal(place.pending.size, 0, id);
assert.equal(sizes.length, 256);
assert.ok(Math.max(...sizes) < 112 * 1024);
assert.ok(Math.max(...gzip) < 32 * 1024);
assert.ok(places.size >= 33000 && regions.size >= 200);
assert.equal(types.size, Object.keys(kinds).length);
const opts = {
  romanizeKo, xz: (a, o) => [o, a],
  distance: i => Math.hypot(i[3] - 128.46, i[4] - 38.12),
};
function search(q) {
  const plan = queryPlan(q, romanizeKo);
  return selectNature(JSON.parse(page(plan.page)), plan, opts).map(hit => hit.row);
}

// Only mapped sand anchors on a baked shore can supplement OSM. Check
// every district-qualified name, including similarly named beaches.
const source = JSON.parse(readFileSync('data/beaches/beaches.json')).beaches;
const scenery = JSON.parse(readFileSync('public/data/country/beaches.json')).beaches;
assert.ok(shore.size > 0);
for (const [id, { name, label, lat, lon }] of shore) {
  const original = source.find(b => b.id === id);
  assert.ok(original && scenery.some(b => b.id === id && b.name === original.name));
  assert.equal(name, original.name + '해변');
  assert.deepEqual([lat, lon], original.at.map(v => Math.round(v * 1e5)));
  const district = label.split(' ').at(-1);
  for (const term of [name, romanizeKo(name)]) {
    assert.ok(search(district + ' ' + term).some(row =>
      row[0] === name && row[1] === label + ', 해변' && row[3] === lon / 1e5 && row[4] === lat / 1e5), id);
  }
}
assert.ok(search('고흥군 해변').some(([name]) => name === '발포해변'));
assert.ok(search('완도군 동고리').some(([name]) => name === '동고리해변'));
assert.ok(!shore.has('myeongpa'), 'do not guess the district for an offshore anchor');
assert.ok(!shore.has('haeundae'), 'a separately drawn beach has no mainland shore geometry');

for (const q of ['대청봉', 'Daecheongbong', '대청봉'.normalize('NFD'), 'Dae-cheong-bong']) {
  const row = search(q)[0];
  assert.equal(row[0], '대청봉');
  assert.match(row[1], /속초시/);
  assert.equal(row[3], 128.46531);
}
assert.equal(search('임실군 국사봉')[0][0], '국사봉');
assert.equal(search('국사봉').length, 14);
// Both directions must lead to the same bounded page, even for a district
// with a stem ending in 구 (양구군) or a one-syllable borough (중구).
assert.deepEqual(districts, [...new Set([...regions].map(r => r.split(' ')[1]))].sort());
for (const district of districts) {
  const short = district.length > 2 ? district.slice(0, -1) : district;
  const key = districtKey(district, romanizeKo);
  for (const q of [short + ' 산', '산 ' + district, 'peaks in ' + key]) {
    const plan = queryPlan(q, romanizeKo);
    assert.equal(plan.key, key + '/peak', q);
    assert.equal(plan.region, district, q);
  }
}
assert.equal(search('안산 옹진군')[0][0], '안산');
assert.equal(search('영주 용마루공원II')[0][0], '용마루공원II');
assert.equal(search('남원시 쉼터/샘')[0][0], '쉼터/샘');
assert.equal(queryPlan('https://example.org/산', romanizeKo), undefined);
assert.equal(search('부산 제1수원지 서구')[0][0], '부산 제1수원지');
assert.equal(search('창원시 (제2금강산)')[0][0], '(제2금강산)');
const summit = search('속초시 대청봉');
assert.equal(summit[0][0], '대청봉');
for (const q of ['속초 대청봉', '강원도 속초 대청봉', '강원특별자치도 대청봉',
  '대청봉 속초시 강원', 'Daecheongbong in Sokcho', 'Sokcho-si Daecheongbong']) {
  assert.deepEqual(search(q), summit, q);
}
assert.deepEqual(search('경상남도 속초 대청봉'), []);
assert.deepEqual(search('전라남도 신안 섬'), search('신안군 섬'));
assert.deepEqual(search('beaches in Jeju-si'), search('제주시 해변'));
assert.deepEqual(search('경주 reservoirs'), search('경주시 저수지'));
assert.equal(queryPlan('Mount Hallasan', romanizeKo).name, 'mounthallasan');
const islands = search('신안군 섬');
assert.equal(islands.length, 14);
for (const query of ['신안 섬', '전남 신안군 섬', 'Sinan islands', 'Sinan-gun island']) {
  assert.deepEqual(search(query), islands);
}
for (const province of ['강원', '경남']) {
  const results = search(province + ' 고성군 산');
  assert.ok(results.length > 0);
  assert.ok(results.every(i => i[1].startsWith(province === '강원' ? '강원특별자치도' : '경상남도')));
}
assert.ok(islands.every(i => i[1].endsWith('신안군, 섬')));
assert.ok(search('울릉군 섬').length);
assert.ok(search('제주시 해변').length);
assert.ok(search('경주시 저수지').length);
for (const q of ['', '산', 'ㄷㅊㅂ', 'https://example.org', 'x'.repeat(100)]) {
  assert.equal(queryPlan(q, romanizeKo), undefined);
}
// Camp locations come from the atlas, independently of the OSM prefix pages.
const camps = bake(true);
assert.equal(camps.pages, 8);
assert.ok(camps.sites >= 1300 && camps.largest <= 32768);
const campFolder = new URL('../public/korea/camp-search/', import.meta.url);
const campOptions = { romanizeKo, distance: i => Math.hypot(i[3], i[4]),
  xz: () => assert.fail('grid coordinates are already projected') };
function camping(q) {
  const plan = queryPlan(q, romanizeKo);
  assert.equal(plan.kind, 'camp', q);
  return selectNature(JSON.parse(readFileSync(new URL(plan.page + '.json', campFolder))), plan, campOptions);
}
const gapyeong = camping('가평군 캠핑장');
for (const q of ['가평군캠핑장', '가평군야영장', '경기도 가평군캠핑장',
  'Gapyeong County campsites', 'camping in Gapyeong County', 'CAMPGROUNDS IN GAPYEONG COUNTY']) {
  assert.deepEqual(camping(q), gapyeong, q);
}
for (const province of ['강원', '경남']) {
  assert.deepEqual(camping(province + ' 고성군야영장'), camping(province + ' 고성군 야영장'));
}
for (const q of ['가평캠핑장', '가평군캠핑장입구', '힐링가평군야영장', '가평군캠핑', '미등록군캠핑장',
  'Gapyeong County campsite cafe', 'Gapyeong County beach', 'Jeju County campsites',
  'Unknown County campsites', 'Campsites near Gapyeong County', 'Gapyeong County']) {
  assert.notEqual(queryPlan(q, romanizeKo)?.kind, 'camp', q);
}
assert.equal(gapyeong.length, 14);
assert.ok(gapyeong.every((item, i) => item.row[1] === '경기도 가평군, 캠핑장' &&
  (!i || item.score >= gapyeong[i - 1].score)));
for (const q of ['가평 야영장', '캠핑장 가평군', 'camping in Gapyeong', 'Gapyeong-gun campsites']) {
  assert.deepEqual(camping(q), gapyeong);
}
for (const [query, prefix] of [['강원 고성군 캠핑장', '강원특별자치도'], ['경남 고성 캠핑', '경상남도']]) {
  const hits = camping(query);
  assert.ok(hits.length && hits.every(item => item.row[1].startsWith(prefix)), query);
}
assert.equal(queryPlan('캠핑장', romanizeKo).key, '캠핑');
assert.equal(queryPlan('가평 캠핑장거리', romanizeKo).key, '캠핑');
const plan = queryPlan('가평 캠핑장', romanizeKo);
const valid = ['숲', '', 0, 'camp', 54000, -18000];
const rows = [null, ['bad', '', 9, 'camp', 0, 0], ['bad', '', 0, 'camp', null, 0], valid];
assert.equal(selectNature([['경기도 가평군'], { [plan.key]: JSON.stringify(rows) }], plan, campOptions).length, 1);
const old = globalThis.fetch;
try {
  let campRequests = 0;
  globalThis.fetch = async (url, init) => {
    campRequests++;
    assert.match(url, /^https:\/\/assets\.test\/korea\/camp-search\/[0-7]\.json$/);
    assert.equal(init.priority, 'low');
    return new Response(readFileSync(new URL(url.split('/').pop(), campFolder)));
  };
  const remote = { ...campOptions, assetUrl: path => 'https://assets.test/' + path };
  assert.deepEqual(await lookupNature('가평 캠핑장', remote, AbortSignal.abort()), []);
  assert.deepEqual(await lookupNature('가평 캠핑장', remote), gapyeong);
  assert.equal(campRequests, 1);
  const controller = new AbortController();
  globalThis.fetch = async () => {
    controller.abort();
    return new Response(readFileSync(new URL(plan.page + '.json', campFolder)));
  };
  assert.deepEqual(await lookupNature('가평 캠핑장', remote, controller.signal), []);
  let requests = 0;
  globalThis.fetch = async url => {
    requests++;
    const file = url.split('/').pop();
    return new Response(readFileSync(new URL(file, folder)));
  };
  await lookupNature('', opts);
  await lookupNature('대청봉', opts, AbortSignal.abort());
  assert.equal(requests, 0);
  assert.deepEqual((await lookupNature('신안군 섬', opts)).map(hit => hit.row), islands);
  assert.equal(requests, 1);
  assert.deepEqual((await lookupNature('대청봉 속초시', opts)).map(hit => hit.row), summit);
  assert.equal(requests, 2, 'one page for a district-qualified name');
  for (const response of [new Response('invalid'), new Response('', { status: 404 })]) {
    globalThis.fetch = async () => response;
    assert.deepEqual(await lookupNature('대청봉', opts), []);
  }
  globalThis.fetch = async () => { throw Error('offline'); };
  assert.deepEqual(await lookupNature('대청봉', opts), []);
} finally {
  globalThis.fetch = old;
}
console.log({ places: places.size, regions: regions.size, maxBytes: Math.max(...sizes),
  maxGzip: Math.max(...gzip), medianGzip: gzip.sort((a,b) => a-b)[128] });
