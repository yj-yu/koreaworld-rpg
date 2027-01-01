import assert from 'node:assert/strict';
import test from 'node:test';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { MAX_ROWS } from '../public/app-ext/regional/indexing.js';
import { romanizeKo } from '../src/road-name-roman.js';

const pos = { x: 0, z: 0 };
const signal = new AbortController().signal;
const index = { sources: { bus: 'busStops' }, en: [['ga', 'ga{', 'stops']] };

test('pages entirely inside a romanized prefix only need their two endpoints', async () => {
  for (const allExact of [true, false]) {
    const rows = Array.from({ length: MAX_ROWS }, (_, i) => [
      allExact ? '가' : '가압장' + (1000 + i), i % 2, 0, 'bus', i % 3,
    ]);
    let calls = 0;
    const options = { query: 'ga', pos, signal, area: 1, romanize(s) { calls++; return romanizeKo(s); } };
    const expected = rows.filter(row => row[4] === 1).sort((a, b) => a[1] - b[1]);
    let nameWindow = { page: 0 };
    for (const start of [0, 14, 28]) {
      const result = await lookup(index, { ...options, nameWindow }, () => rows);
      assert.deepEqual(result.rows, expected.slice(start, start + 14));
      assert.equal(result.count, 1);
      nameWindow = result.next;
    }
    assert.equal(calls, 6);
  }
});

test('exact stops precede nearer longer names across the entire leaf', async () => {
  for (const split of [1, 7, 14, 15, 31]) {
    const rows = Array.from({ length: 32 }, (_, i) =>
      i < split ? ['가', 1000, 0, 'bus', 1] : ['가압장', 0, 0, 'bus', 1]);
    let nameWindow = { page: 0 };
    for (const start of [0, 14, 28]) {
      const page = await lookup(index, { pos, signal, query: 'ga', romanize: romanizeKo, nameWindow }, () => rows);
      assert.deepEqual(page.rows, rows.slice(start, start + 14));
      nameWindow = page.next;
    }
    assert.equal(nameWindow, undefined);
  }
});

test('endpoint mismatch falls back to the real range and every matching row is validated', async () => {
  const options = { query: 'ga', pos, signal, romanize: romanizeKo };
  const rows = Array.from({ length: 30 }, (_, i) => ['가압장', i, 0, 'bus', 1]);
  const result = await lookup(index, options, () => [['아', 0, 0, 'bus'], ...rows, ['나', 0, 0, 'bus']]);
  assert.deepEqual(result.rows, rows.slice(0, 14));
  rows[19][0] += '\u200b';
  await assert.rejects(lookup(index, options, () => rows), /Invalid regional destination/);
});
