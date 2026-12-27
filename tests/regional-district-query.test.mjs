import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseDistrictQuery, districtSearch } from '../public/app-ext/regional/district/query.js';
import { MAX_PAGES } from '../public/app-ext/regional/indexing.js';
import { labels } from '../public/app-ext/regional/place.js';
import { regionalGuide } from '../public/app-ext/regional/guide.js';

const read = file => JSON.parse(readFileSync(new URL('../public/' + file, import.meta.url)));
const index = read('app-ext/regional-index.json');
const parse = query => parseDistrictQuery(index, query);
const areas = query => parse(query).ids.map(id => index.areas[id]);

test('search manager keeps the normal preview rows and nearby action', async t => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  const urls = [];
  globalThis.fetch = async url => {
    urls.push(url);
    return new Response(readFileSync(url));
  };
  const options = {
    query: '강원 고성 약국', pos: { x: 0, z: 0 }, signal: new AbortController().signal,
    assetUrl: name => new URL('../public/' + name, import.meta.url)
  };
  const result = await regionalGuide('names', options);
  assert.match(result.head, /access:choose/);
  assert.ok(result.rows.length && result.rows.every(row => row[1].includes('강원 고성군') && row[2] === 'p'));
  assert.ok(urls.length <= MAX_PAGES + 2);
  const ordinary = await regionalGuide('names', { ...options, query: '강릉' });
  assert.ok(ordinary.rows.length && ordinary.rows.every(row => row[0].startsWith('강릉')));
});

test('the directory’s own labels round-trip without a second address database', () => {
  for (const [id, area] of index.areas.entries()) {
    if (id) assert.deepEqual(areas(area + ' 약국'), [area]);
  }
  for (const [kind, label] of Object.entries(labels)) {
    if (index.nearby[kind]) assert.equal(parse('강릉 ' + label.split(' (')[0]).kind, kind);
  }
});

test('scope follows administrative boundaries, including duplicate county names', () => {
  assert.equal(parse('고성 약국'), undefined);
  assert.equal(parse('중구 공원'), undefined);
  assert.deepEqual(areas('강원특별자치도 고성군 약국'), ['강원 고성군']);
  assert.deepEqual(areas('경남 고성 약국'), ['경남 고성군']);
  assert.deepEqual(areas('전라남도 여수시 기차역'), ['전남광주 여수시']);
  assert.deepEqual(areas('광주광역시 북구 박물관'), ['전남광주 북구']);
  assert.deepEqual(areas('경기 광주 약국'), ['경기 광주시']);
  assert.deepEqual(areas('광주시 약국'), ['경기 광주시']);
  assert.ok(areas('광주 약국').every(name => name.endsWith('구')));
  assert.ok(areas('전남 약국').every(name => !name.endsWith('구')));
  assert.deepEqual(areas('경기도 성남 분당 버스 정류장'), ['경기 성남시 분당구']);
  assert.deepEqual(areas('부산광역시   해운대구 정류장'), ['부산 해운대구']);
  assert.deepEqual(areas('세종특별자치시 공원'), ['세종시']);
  assert.deepEqual(areas('제주도 서귀포 공원'.normalize('NFD')), ['제주 서귀포시']);
  assert.equal(areas('수원 도서관').length, 4);
  for (const q of ['약국', '강릉역', '새 마을', 'Jeju Park', '없는군 약국', '속초 중앙시장', '중 약국']) {
    assert.equal(parse(q), undefined);
  }
});

test('one directory and bounded unique pages even across wards, with no leakage', async () => {
  for (const query of ['수원 약국', '부산 해운대 정류장', '강원 고성 약국', '광주 학교', '전남 학교']) {
    const scope = parse(query), calls = new Set();
    const signal = new AbortController().signal;
    const pos = { x: 0, z: 0 };
    const result = await districtSearch(index, scope, { signal, pos }, async hash => {
      assert.ok(!calls.has(hash));
      calls.add(hash);
      return read('korea/regional-pages/' + hash + '.json');
    });
    assert.ok(calls.size <= 1 + MAX_PAGES);
    assert.ok(result.rows.length > 0 && result.rows.length <= 14, query);
    let distance = 0;
    for (const [, x, z, kind, id] of result.rows) {
      assert.equal(kind, scope.kind);
      assert.ok(scope.ids.includes(id));
      assert.ok(Math.hypot(x, z) >= distance);
      distance = Math.hypot(x, z);
    }
  }
});

test('a new search cancels the current directory request before reading leaves', async () => {
  const controller = new AbortController();
  let reads = 0;
  await assert.rejects(districtSearch(index, parse('수원 약국'), { signal: controller.signal }, async () => {
    reads++;
    controller.abort();
    return [];
  }), { name: 'AbortError' });
  assert.equal(reads, 1);
});
