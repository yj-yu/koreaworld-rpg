import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { culture, extract as sights } from '../scripts/regional-services/culture.mjs';
import { nature, extract as landforms } from '../scripts/regional-services/nature.mjs';

const entity = id => ({ type: 'uri', value: 'http://www.wikidata.org/entity/' + id });
function binding(id, name, lon, lat, type) {
  return {
    item: entity(id), name: { value: name, 'xml:lang': 'ko' },
    coord: { value: `Point(${lon} ${lat})` }, type: entity(type)
  };
}

test('collapse repeated classifications without losing same-name sites in different towns', () => {
  const art = binding('Q90', '미술관', 126.9, 35.1, 'Q207694');
  const museum = { ...art, type: entity('Q33506') };
  const distant = binding('Q8', '미술관', 128, 36, 'Q33506');
  const expected = [
    ['Q8', '미술관', 128, 36, 'Q33506'],
    ['Q90', '미술관', 126.9, 35.1, 'Q33506']
  ];
  assert.deepEqual(sights([art, museum, distant]), expected);
  assert.deepEqual(sights([distant, museum, art]), expected);
});

test('conflicting positions or kinds quarantine an item even if repeated later', () => {
  const first = binding('Q1', '섬마을', 126, 34, 'Q23442');
  const second = binding('Q1', '섬마을', 127, 34, 'Q23442');
  assert.deepEqual(landforms([first, second, first]), []);
  assert.deepEqual(landforms([first, { ...first, type: entity('Q8502') }]), []);
});

test('skip non-regional, unsafe, malformed and non-Korean records', () => {
  const park = binding('Q1', '공원', 128, 36, 'Q22698');
  for (const invalid of [
    { item: { value: 'https://example.org/Q1' } },
    { name: { value: '<b>공원</b>' } },
    { name: { value: '공원', 'xml:lang': 'en' } },
    { type: entity('Q23442') },
    ...['Point(36 128)', 'Point(126.98 37.55)', 'Point(127 39)', 'Point(128 36) extra']
      .map(value => ({ coord: { value } }))
  ]) assert.deepEqual(sights([{ ...park, ...invalid }]), []);
});

test('offline snapshots retain provenance, deterministic order and all categories', async () => {
  for (const [name, provider, extract, kinds] of [
    ['nature', nature, landforms, ['island', 'lighthouse', 'mountain', 'waterfall']],
    ['culture', culture, sights, ['heritage', 'museum', 'park', 'temple']]
  ]) {
    const file = new URL(`../data/places/wikidata-${name}.json`, import.meta.url);
    const { license, query, items } = JSON.parse(readFileSync(file, 'utf8'));
    assert.equal(license, 'CC0');
    assert.match(query, /wdt:P17 wd:Q884/);
    assert.match(query, /FILTER NOT EXISTS \{ \?item wdt:P576/);
    assert.deepEqual(extract(items.map(row => binding(...row)).reverse()), items);
    const rows = await Array.fromAsync(provider());
    assert.equal(rows.length, items.length);
    assert.deepEqual([...new Set(rows.map(p => p.kind))].sort(), kinds);
    assert.ok(rows.every(p => p.source === 'wikidata' && Number.isFinite(p.x + p.z)));
  }
});

test('cultural locations retain island museums and resolve known duplicate park entries', async () => {
  const rows = await Array.fromAsync(culture());
  assert.ok(rows.some(p => p.kind === 'museum' && p.name === '독도박물관' && p.x > 300000));
  assert.equal(rows.filter(p => p.name === '덕유산국립공원').length, 1);
  assert.ok(rows.some(p => p.kind === 'heritage' && p.name === '익산 미륵사지'));
});
