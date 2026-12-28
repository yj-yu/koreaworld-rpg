import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { unpackTrees } from '../scripts/regional-services/heritage-trees.mjs';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { labels, toRow } from '../public/app-ext/regional/place.js';
import { MAX_PAGES, MAX_ROWS, PAGE_BYTES } from '../public/app-ext/regional/indexing.js';
import { romanizeKo } from '../src/road-name-roman.js';

test('a rendered tree model alone cannot confer a national designation or species', () => {
  const index = { classes: ['천연기념물'] };
  const areas = { names: ['', '경기 연천군'], at: (x, z) => x === -4 && z === 1 ? 1 : 0 };
  const row = [3, 0, 0, 12, 300, 300, 1, '느티나무', '연천군 미산면 아미리', -1];
  const unpack = (changes, x = -4.3) =>
    [...unpackTrees(Object.assign([...row], changes), x, 0.9, index, areas)];
  assert.equal(unpack({})[0].name, '미산면 아미리 느티나무');
  assert.deepEqual(unpack({ 5: 0, 8: '마을숲', 9: 0 }), [
    { name: '마을숲', kind: 'monument', source: 'khs', x: -4.3, z: 0.9 }
  ]);
  for (const change of [
    { 5: 299 }, { 5: 0 }, { 7: '' }, { 7: '<나무>' },
    { 8: '연천군 미산면' }, { 8: '다른군 미산면 아미리' }
  ]) assert.deepEqual(unpack(change), []);
  assert.deepEqual(unpack({}, 0), []);
  for (const change of [{ 9: -2 }, { 9: 4 }, { 5: NaN }, { 8: null }]) {
    assert.throws(() => unpack(change));
  }
});

const json = file => JSON.parse(readFileSync(new URL('../public/' + file, import.meta.url)));
const catalog = json('app-ext/regional-index.json');
function page(hash) {
  const rows = json('korea/regional-pages/' + hash + '.json');
  assert.ok(rows.length <= MAX_ROWS && Buffer.byteLength(JSON.stringify(rows)) + 1 <= PAGE_BYTES);
  return rows;
}

test('village tree representatives are unique by district, locality and species', () => {
  const rows = catalog.nearby.tree.flatMap(box => page(box.at(-1)));
  assert.equal(catalog.sources.tree, 'kfs');
  assert.ok(rows.length >= 2000);
  assert.ok(new Set(rows.map(row => row[4])).size >= 69);
  assert.equal(new Set(rows.map(row => row[4] + ':' + row[0])).size, rows.length);
  for (const [name, , , kind, id] of rows) {
    assert.equal(kind, 'tree');
    assert.match(catalog.areas[id], /군$/);
    assert.match(name, /^[가-힣]+[면읍] [가-힣]+리 [가-힣]+$/);
  }
});

test('an estimated KFS location keeps the tree label separate from KHS titles', () => {
  const sharedPoint = catalog.nearby.tree.flatMap(box => page(box.at(-1)))
    .find(([name, x, z]) => name === '교동면 무학리 은행나무' && x === -62905 && z === -27587);
  assert.ok(sharedPoint);
  assert.deepEqual(toRow(sharedPoint, catalog.sources, catalog.areas),
    ['교동면 무학리 은행나무', '보호수, 인천 강화군, 추정 위치', 'p', -62905, -27587]);
  const khs = ['파주 무건리 물푸레나무', -5898, -39046, 'monument', catalog.areas.indexOf('경기 파주시')];
  assert.equal(catalog.sources.monument, 'khs');
  assert.equal(toRow(khs, catalog.sources, catalog.areas)[1], '국가유산, 경기 파주시');
});

test('nearby, Korean and Latin queries all reach the same rendered point within budget', async () => {
  const signal = new AbortController().signal;
  for (const [name, x, z, kind, district] of [
    ['파주 무건리 물푸레나무', -5898, -39046, 'monument', '경기 파주시'],
    ['미산면 아미리 느티나무', -440, -50728, 'tree', '경기 연천군'],
    ['한산면 지현리 느티나무', -15353, 164266, 'tree', '충남 서천군']
  ]) {
    const pos = { x, z };
    for (const plan of [{ kind, query: '' }, { query: name }, { query: romanizeKo(name) }]) {
      const result = await lookup(catalog, { ...plan, pos, signal, romanize: romanizeKo }, page);
      assert.ok(result.count <= MAX_PAGES);
      assert.deepEqual(result.rows[0], [name, x, z, kind, catalog.areas.indexOf(district)]);
      const row = toRow(result.rows[0], catalog.sources, catalog.areas);
      assert.equal(row[1], labels[kind] + ', ' + district + (kind === 'tree' ? ', 추정 위치' : ''));
    }
  }
});
