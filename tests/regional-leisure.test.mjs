import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { culture } from '../scripts/regional-services/culture.mjs';
import { leisure, leisurePlaces } from '../scripts/regional-services/leisure.mjs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { MAX_PAGES, PAGE_BYTES } from '../public/app-ext/regional/indexing.js';
import { romanizeKo } from '../src/road-name-roman.js';

const json = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url)));
const catalog = json('public/app-ext/regional-index.json');
const page = key => json('public/korea/regional-pages/' + key + '.json');
const pins = kind => catalog.nearby[kind].flatMap(b => page(b.at(-1)));
const groups = new Map([['park', []], ['museum', []], ['hamlet', pins('hamlet')]]);
const areas = loadAreas();
for await (const { kind, name, x, z } of culture()) {
  if (kind === 'park' || kind === 'museum') groups.get(kind).push([name, Math.round(x), Math.round(z), kind]);
}

test('public snapshot stores only the projected site data and explicit provenance', () => {
  const data = json('data/places/portal-leisure.json');
  assert.deepEqual(data.fields, ['name', 'lat', 'lon']);
  for (const [kind, id] of [['park', 15012890], ['museum', 15017323]]) {
    const group = data.groups[kind];
    assert.equal(group.url, 'https://www.data.go.kr/data/' + id + '/standard.do');
    assert.equal(group.terms, group.url.replace('standard.do', 'fileData.do'));
    assert.equal(group.license, '이용허락범위 제한 없음');
    assert.ok(group.inputRows >= group.rows.length);
    assert.ok(group.rows.every(row => row.length === 3 && Number.isFinite(row[1] + row[2])));
  }
});

test('existing public pins and gate exclusions survive the reviewed venue layer', async t => {
  const projected = new Map();
  const key = row => JSON.stringify(row.slice(0, 4));
  for (const kind of ['park', 'museum']) {
    const list = pins(kind);
    const ids = new Set(list.map(row => row[4]).filter(Boolean));
    assert.ok(ids.size >= (kind === 'park' ? 230 : 200));
    for (const row of list) projected.set(key(row), row[4]);
    for (const pin of groups.get(kind)) assert.ok(projected.delete(key(pin)), pin[0]);
    t.diagnostic(kind + ' ' + list.length + ' pins across ' + ids.size + ' districts');
  }
  for (const { kind, name, x, z, district } of json('data/places/festival-venues-reviewed.json')) {
    if (kind !== 'park') continue;
    const id = key([name, x, z, kind]);
    assert.equal(catalog.areas[projected.get(id)], district, name);
    assert.ok(projected.delete(id), name);
  }
  const added = projected.size;
  for await (const { kind, name, x, z } of leisure(groups, areas)) {
    const id = key([name, Math.round(x), Math.round(z), kind]);
    assert.ok(projected.get(id), name);
    projected.delete(id);
  }
  assert.equal(projected.size, 0);
  assert.ok(added >= 15000);
});

test('different entrances and same-name sites in other counties', () => {
  const site = (name, x, kind = 'park') => ({ name, x, z: 0, kind });
  const district = { at: x => x > 2000 ? 2 : x >= 0 ? 1 : 0 };
  const existing = [site('큰숲공원', 0), site('지역박물관', 0, 'museum')];
  const places = [site('큰숲 근린공원', 399), site('큰숲공원', 401), site('어린이공원', 510),
    site('마을공원', 510), site('미조성공원', 300), site('바다공원', -1),
    site('지역 박물관', 1500, 'museum'), site('지역박물관', 2100, 'museum')];
  assert.deepEqual([...leisurePlaces(places, existing, district, [['마을', 500, 0]])],
    [places[1], places[7]]);
});

test('island parks and county museums can be found by name or nearby within the existing budget', async () => {
  const signal = new AbortController().signal;
  for (const [kind, name] of [['museum', '땅끝해양자연사박물관'], ['park', '사동근린공원'],
    ['museum', '태백고생대자연사박물관'], ['park', '군강공원']]) {
    const candidates = pins(kind).filter(r => r[0] === name);
    assert.ok(candidates.length, name);
    for (const pin of candidates) {
      const [, x, z] = pin;
      for (const mode of [{ kind, query: '' }, { query: name }, { query: romanizeKo(name) }]) {
        let bytes = 0;
        const result = await lookup(catalog, { ...mode, signal, pos: { x, z }, romanize: romanizeKo }, key => {
          const rows = page(key);
          bytes += Buffer.byteLength(JSON.stringify(rows)) + 1;
          return rows;
        });
        assert.ok(result.count <= MAX_PAGES && bytes <= MAX_PAGES * PAGE_BYTES);
        assert.ok(result.rows.some(row => row.every((value, i) => value === pin[i])), name);
      }
    }
  }
});
