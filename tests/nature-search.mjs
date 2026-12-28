import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { romanizeKo } from '../src/road-name-roman.js';
import { kinds, districtKey, pageFor, prefix, queryPlan } from '../public/app-ext/nature-query.js';
import { lookupNature, selectNature } from '../public/app-ext/nature-search.js';

const folder = new URL('../public/data/nature-search/', import.meta.url);
const page = id => readFileSync(new URL(id + '.json', folder), 'utf8');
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
      assert.match(id, /^[nwr]\d+$/);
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

for (const q of ['대청봉', 'Daecheongbong', '대청봉'.normalize('NFD'), 'Dae-cheong-bong']) {
  const row = search(q)[0];
  assert.equal(row[0], '대청봉');
  assert.match(row[1], /속초시/);
  assert.equal(row[3], 128.46531);
}
assert.equal(search('임실군 국사봉')[0][0], '국사봉');
assert.equal(search('국사봉').length, 14);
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
const old = globalThis.fetch;
try {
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
