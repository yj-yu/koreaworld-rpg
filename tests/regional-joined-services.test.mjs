import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { regionalGuide, labels } from '../public/app-ext/regional/guide.js';
import { MAX_PAGES } from '../public/app-ext/regional/indexing.js';
import { joinedServices, serviceAreas } from '../public/app-ext/regional/district/query.js';
import { joinedTable } from '../scripts/regional-services/joined-ambiguity.mjs';

const read = path => JSON.parse(readFileSync(new URL('../public/' + path, import.meta.url)));
const index = read('app-ext/regional-index.json');
const leaf = hash => read('korea/regional-pages/' + hash + '.json');

test('literal exceptions track every published place and prefix', () => {
  function* names() {
    for (const [, , hash] of index.ko) yield* leaf(hash);
  }
  assert.equal(index.joined, joinedTable(names(), index));
});

test('all populated district categories are reachable by joined Korean names', () => {
  for (const [, , hash] of index.districts) {
    for (const [id, , kinds] of leaf(hash)) {
      const area = index.areas[id].replaceAll(' ', '');
      for (const [kind] of kinds) {
        const query = area + labels[kind].split(' (')[0].replaceAll(' ', '');
        const choices = joinedServices(index, query);
        assert.ok(choices?.some(c => c.ids.has(id) && c.kind === kind), query);
        const mixed = index.areas[id] + labels[kind].split(' (')[0];
        const spaced = joinedServices(index, mixed);
        assert.ok(spaced?.some(c => c.ids.has(id) && c.kind === kind), mixed);
      }
    }
  }
});

test('district suffixes disambiguate homonyms without capturing ordinary names', () => {
  for (const query of ['군산', '강릉역', '고성약국', '고성군중앙약국', '완도군/학교', '약국', '산청군']) {
    assert.equal(joinedServices(index, query), undefined);
  }
  const names = q => joinedServices(index, q).map(c => c.name).sort();
  assert.deepEqual(names('고성군약국'), ['강원 고성군', '경남 고성군']);
  assert.deepEqual(names('강원도고성군약국'.normalize('NFD')), ['강원 고성군']);
  assert.deepEqual(names('전라남도해남군정류장'), ['전남광주 해남군']);
  assert.deepEqual(names('울릉군섬'), ['경북 울릉군']);
  assert.deepEqual(names('강원 고성군약국'), ['강원 고성군']);
  assert.deepEqual(names('경남 고성군버스 정류장'.normalize('NFD')), ['경남 고성군']);
  assert.deepEqual(names('고성군버스 정류장'), ['강원 고성군', '경남 고성군']);
  for (const ordinary of ['강진군 도서관', '강원 고성군 약국', '강원 고성군/약국', '고성 약국']) {
    assert.equal(joinedServices(index, ordinary), undefined, ordinary);
  }
});

test('lodging and vehicle repair aliases require a published category', () => {
  for (const [kind, ko, en] of [['homestay', '민박집', 'homestay'], ['garage', '카센터', 'car repair']]) {
    const catalog = { ...index, nearby: { [kind]: [] } };
    assert.equal(joinedServices(catalog, '완도군' + ko)[0].kind, kind);
    assert.equal(serviceAreas(catalog, '완도군 ' + en)[0].kind, kind);
    assert.equal(joinedServices({ ...index, nearby: {} }, '완도군' + ko), undefined);
  }
});

test('literal names stay visible and unambiguous services skip the nationwide lookup', async t => {
  const directories = new Set(index.districts.map(d => d[2]));
  let catalogs = 0, opened = 0, pages = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    if (String(url).endsWith('/regional-index.json')) {
      catalogs++;
      return Response.json(index);
    }
    const hash = /regional-pages\/([0-9a-f]{20})\.json$/.exec(String(url))[1];
    if (directories.has(hash)) opened++;
    else pages++;
    return Response.json(leaf(hash));
  });
  const options = { pos: { x: 0, z: 0 }, signal: new AbortController().signal };
  async function search(action) {
    pages = 0;
    const result = await regionalGuide(action, options);
    assert.ok(pages <= MAX_PAGES && result.rows.length <= 14);
    options.previous = result;
    return result;
  }
  options.query = '강진군도서관';
  const exact = await search('names');
  assert.equal(exact.rows[0][0], options.query);
  assert.match(exact.head, /data-region="scope:0"/);
  for (const query of ['전남 강진군도서관', '강진군도서 관']) {
    options.query = query;
    const mixed = await search('names');
    assert.equal(mixed.rows[0][0], '강진군도서관', query);
    assert.match(mixed.head, /data-region="scope:0"/);
  }
  options.query = '영양군산'.normalize('NFD');
  const prefix = await search('names');
  assert.ok(prefix.rows.some(row => row[0].startsWith('영양군산촌')));
  assert.match(prefix.head, /data-region="scope:0"/);
  options.query = '고성군약국';
  const choices = await search('names');
  assert.match(choices.head, /data-region="scope:1"/);
  assert.equal(opened, 0);
  options.query = '완도군버스정류장';
  const first = await search('names');
  assert.equal(opened, 1);
  const joinedReads = pages;
  assert.equal(first.rows.length, 14);
  assert.ok(first.rows.every(row => row[1].includes('완도군')));
  const reads = catalogs;
  const second = await search('scope:0:next');
  assert.notDeepEqual(second.rows, first.rows);
  assert.deepEqual((await search('scope:0:prev')).rows, first.rows);
  assert.equal(catalogs, reads);
  assert.equal(opened, 1);
  options.query = '완도군 버스정류장';
  assert.deepEqual((await search('names')).rows, first.rows);
  assert.equal(pages, joinedReads);
  options.query = '전남 완도군버스 정류장';
  assert.deepEqual((await search('names')).rows, first.rows);
  assert.equal(pages, joinedReads);
  assert.deepEqual((await search('scope:0:next')).rows, second.rows);
});
