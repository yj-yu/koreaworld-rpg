import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { nameSearch, serviceAreas } from '../public/app-ext/regional/district/query.js';
import { initialKey, MAX_ROWS } from '../public/app-ext/regional/indexing.js';

const index = JSON.parse(readFileSync(new URL('../public/app-ext/regional-index.json', import.meta.url)));
const signal = new AbortController().signal;
const pos = { x: 0, z: 0 };

test('every short city and ward spelling retains its districts, including homonyms', () => {
  const queries = new Map();
  for (const [id, area] of index.areas.entries()) {
    if (!area) continue;
    const [province, ...units] = area.split(' ');
    for (const unit of units.length ? units : [province]) {
      const query = unit + ' 정류장';
      if (!queries.has(query)) queries.set(query, new Set());
      queries.get(query).add(id);
    }
  }
  for (const [query, expected] of queries) {
    const actual = new Set(serviceAreas(index, query).flatMap(item => [...item.ids]));
    for (const id of expected) assert.ok(actual.has(id), query + ' → ' + index.areas[id]);
  }
});

test('scoped names and initials seek in a full nationwide leaf before ranking local matches', async () => {
  const home = index.areas.indexOf('경북 봉화군');
  const other = index.areas.indexOf('경북 영주시');
  assert.ok(home > 0 && other > 0);
  const rows = Array.from({ length: MAX_ROWS }, (_, i) =>
    [i < 300 ? '가람' : i < 340 ? '문단' : '하늘', i, 0, 'bus', i % 2 ? home : other]);
  for (const initials of [undefined, initialKey('문단')]) {
    const key = initials || '문단';
    const catalog = { ...index, [initials ? 'initials' : 'ko']: [[key, key, 'leaf']] };
    let reads = 0;
    const leaf = new Proxy(rows, { get(array, prop) {
      if (typeof prop === 'string' && /^\d+$/.test(prop)) reads++;
      return array[prop];
    } });
    const options = { query: '봉화군 / 문단', initials, signal, pos, nameWindow: { page: 0 } };
    const first = await nameSearch(catalog, options, () => leaf);
    assert.ok(reads < MAX_ROWS / 4, 'avoid a full district filter before the prefix seek');
    assert.equal(first.rows.length, 14);
    const second = await nameSearch(catalog, { ...options, nameWindow: first.next }, () => leaf);
    assert.deepEqual(first.rows.concat(second.rows), rows.slice(300, 340).filter(row => row[4] === home));
    assert.equal(second.next, undefined);
  }
});
