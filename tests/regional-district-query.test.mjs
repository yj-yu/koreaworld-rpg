import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { districtQuery, districtSearch } from '../public/app-ext/regional/district/query.js';
import { labels } from '../public/app-ext/regional/place.js';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { MAX_PAGES } from '../public/app-ext/regional/indexing.js';
import { regionalGuide } from '../public/app-ext/regional/guide.js';
import { romanizeKo } from '../src/road-name-roman.js';

const read = file => JSON.parse(readFileSync(new URL('../public/' + file, import.meta.url)));
const index = read('app-ext/regional-index.json');
const page = hash => read('korea/regional-pages/' + hash + '.json');
const pos = { x: 0, z: 0 };
const signal = new AbortController().signal;

test('short names, disambiguation, province aliases and composed Hangul', () => {
  const names = q => [...districtQuery(index, q).ids].map(id => index.areas[id]);
  assert.deepEqual(names('강원도 고성군 버스 정류장'), ['강원 고성군']);
  assert.deepEqual(names('경상남도 고성 도서관'.normalize('NFD')), ['경남 고성군']);
  assert.deepEqual(names('전라남도 여수 약국'), ['전남광주 여수시']);
  assert.deepEqual(names('광주광역시 북구 서점'), ['전남광주 북구']);
  assert.deepEqual(names('경기도 광주 서점'), ['경기 광주시']);
  assert.deepEqual(names('세종 공원'), ['세종시']);
  assert.deepEqual(names('수원 영통 도서관'), ['경기 수원시 영통구']);
  assert.equal(names('수원시 도서관').length, 4);
  for (const q of ['고성 약국', '광주 서점', '중구 의원', '동구 정류장', '강릉역', '수원', '산 공원', 'Busan park', '강원 고성군 중앙약국']) {
    assert.equal(districtQuery(index, q), undefined, q);
  }
});

test('English and mixed category searches resolve the same district IDs', () => {
  for (const [query, ko] of [
    ['Suwon-si library', '수원 도서관'], ['Gangwon Goseong-gun Bus Stop', '강원 고성 정류장'],
    ['Gyeongnam Goseong pharmacy', '경남 고성 약국'], ['강릉 train station', '강릉 기차역'],
    ['Yeosu 전통시장', '여수 전통시장'], ['Sejong public toilet', '세종 화장실']
  ]) {
    const actual = districtQuery(index, query, romanizeKo);
    assert.ok(actual, query);
    assert.deepEqual(actual, districtQuery(index, ko), query);
  }
  assert.equal(districtQuery(index, 'Goseong bus stop', romanizeKo), undefined);
});

test('name search opens actual district results using the configured asset host', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    if (String(url).endsWith('/regional-index.json')) return Response.json(index);
    const key = String(url).match(/^https:\/\/assets\.example\/korea\/regional-pages\/([a-f0-9]{20})\.json$/);
    assert.ok(key);
    return Response.json(page(key[1]));
  });
  const result = await regionalGuide('names', { pos, signal, query: '강원 고성군 약국',
    assetUrl: path => 'https://assets.example/' + path });
  assert.ok(result.rows.length);
  assert.ok(result.rows.every(row => row[1].includes('약국, 강원 고성군')));
  const calls = fetch.mock.callCount();
  const abbreviated = await regionalGuide('names', { pos, signal, query: '강원 ㄱㅅ 약국',
    assetUrl: path => 'https://assets.example/' + path });
  assert.deepEqual(abbreviated.rows, result.rows);
  assert.equal(fetch.mock.callCount(), 2 * calls, 'no additional page reads for district initials');
});

test('every populated district category returns local results within the directory budget', async () => {
  const pages = new Map();
  const get = hash => {
    if (!pages.has(hash)) pages.set(hash, page(hash));
    return pages.get(hash);
  };
  let count = 0;
  for (const [, , hash] of index.districts) {
    for (const [id, , categories] of get(hash)) {
      for (const [kind, total] of categories) {
        const q = index.areas[id] + ' ' + labels[kind].split(' (')[0];
        const selection = districtQuery(index, q);
        assert.equal(selection?.kind, kind, q);
        assert.deepEqual([...selection.ids], [id], q);
        const requests = [];
        const result = await districtSearch(index, selection, { pos, signal }, {
          lookup, loadPage(key) { requests.push(key); return get(key); }
        });
        assert.equal(requests[0], hash);
        assert.equal(new Set(requests).size, requests.length);
        assert.ok(requests.length <= 1 + MAX_PAGES);
        assert.ok(result.rows.length && result.rows.length <= Math.min(14, total), q);
        if (!result.partial) assert.equal(result.rows.length, Math.min(14, total), q);
        assert.ok(result.rows.every(r => r[4] === id && r[3] === kind), q);
        count++;
      }
    }
  }
  console.log('District / category pairs checked:', count);
});

test('city search combines wards, ranks by distance and reads shared leaves only once', async () => {
  const sel = districtQuery(index, '수원시 도서관');
  const reads = [];
  const { rows, partial } = await districtSearch(index, sel, { pos, signal }, {
    lookup, loadPage(key) { reads.push(key); return page(key); }
  });
  assert.equal(new Set(reads).size, reads.length);
  assert.ok(rows.length && rows.every(r => sel.ids.has(r[4])));
  const distance = r => Math.hypot(r[1], r[2]);
  assert.deepEqual(rows.map(distance), rows.map(distance).sort((a,b) => a-b));
  if (!partial) {
    const all = index.nearby.library.flatMap(box => page(box.at(-1))).filter(r => sel.ids.has(r[4]));
    assert.deepEqual(rows.map(distance), all.map(distance).sort((a,b) => a-b).slice(0,14));
  }
});

test('abort during directory read prevents place downloads', async () => {
  const controller = new AbortController();
  let calls = 0;
  await assert.rejects(districtSearch(index, districtQuery(index, '수원시 학교'),
    { pos, signal: controller.signal }, { lookup, loadPage(key) {
      calls++;
      controller.abort();
      return page(key);
    } }), { name: 'AbortError' });
  assert.equal(calls, 1);
});
