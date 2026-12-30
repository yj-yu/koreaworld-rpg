import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { romanizeKo } from '../src/road-name-roman.js';
import { compact, initialKey, namePlan, MAX_PAGES, MAX_ROWS } from '../public/app-ext/regional/indexing.js';
import { lookup } from '../public/app-ext/regional/lookup.js';

const read = file => JSON.parse(readFileSync(new URL('../public/' + file, import.meta.url)));
const signal = new AbortController().signal;
const pos = { x: 124867, z: 22188 };

// Reference scan deliberately projects every key. Equal scores stay in
// source order and an exact name outranks a closer prefix match.
function exhaustive(rows, prefix, key) {
  const matches = [];
  for (const row of rows) {
    const name = key(row[0]);
    if (name.startsWith(prefix)) matches.push({
      row, score: Math.hypot(row[1] - pos.x, row[2] - pos.z) + (name === prefix ? 0 : 1e6)
    });
  }
  return matches.sort((a, b) => a.score - b.score).map(item => item.row);
}

test('the boundary between exact names and longer names can fall on either side of the seek', async () => {
  const index = { sources: { bus: 'busStops' }, en: [['ga', 'pa', 'leaf']] };
  for (const exact of [0, 1, 7, 8, 9, 16, 27, 32]) {
    const rows = [['가', 0, 0, 'bus', 1]];
    for (let i = 0; i < 32; i++) {
      // Coordinates form many equal-distance pairs across result pages.
      const x = i < exact ? 10000 : 1;
      rows.push([i < exact ? '남' : '남' + (100 + i), pos.x + (i % 2 ? x : -x), pos.z, 'bus', i + 1]);
    }
    while (rows.length < MAX_ROWS) rows.push(['파', pos.x, pos.z, 'bus', 1]);
    const actual = [];
    let nameWindow = { page: 0 };
    while (nameWindow) {
      const result = await lookup(index, { pos, signal, query: 'nam', romanize: romanizeKo, nameWindow }, () => rows);
      assert.equal(result.count, 1);
      actual.push(...result.rows);
      assert.ok(actual.length <= 32);
      nameWindow = result.next;
    }
    assert.deepEqual(actual, rows.slice(1, 33), 'exact count ' + exact);
  }
});

test('dense Hangul, initial and Latin search pages agree with exhaustive ranking', async t => {
  const regular = read('app-ext/regional-index.json');
  const alternate = read('app-ext/regional-initials.json');
  let conversions = 0, scanned = 0;
  for (const [index, field, key, names] of [
    [regular, 'en', name => compact(romanizeKo(name)), ['j', 'ga', 'jungang', 'cheong', 'sang', 'nam']],
    [regular, 'ko', compact, ['중앙', '청', '상', '동', '남']],
    [alternate, 'initials', initialKey, ['강', '남', '중앙', '포항']]
  ]) {
    for (const name of names) {
      const query = field === 'initials' ? initialKey(name) : name;
      const table = index[field];
      const plan = namePlan(table, query).slice(0, MAX_PAGES);
      const hashes = plan.map(p => table[p.page].at(-1));
      const pages = new Map(hashes.map(hash => [hash, read('korea/regional-pages/' + hash + '.json')]));
      const rows = [...pages.values()].flat();
      const expected = exhaustive(rows, query, key);
      assert.ok(expected.length > 28, name);
      let nameWindow = { page: 0 };
      for (const start of [0, 14]) {
        const requests = [];
        const result = await lookup(index, {
          query, pos, signal, nameWindow, initials: field === 'initials' ? query : undefined,
          romanize(s) { conversions++; return romanizeKo(s); }
        }, hash => { requests.push(hash); return pages.get(hash); });
        assert.deepEqual(requests, hashes);
        assert.deepEqual(result.rows, expected.slice(start, start + 14), name);
        if (field === 'en') scanned += rows.length;
        nameWindow = result.next;
      }
    }
  }
  assert.ok(conversions < scanned / 10);
  t.diagnostic(JSON.stringify({ conversions, scanned }));
});

test('skipping conversions still validates every matching row, including unranked controls', async () => {
  const rows = Array.from({ length: MAX_ROWS }, (_, i) => ['신안' + (1000 + i), i, 0, 'bus', 1]);
  rows[321][0] += '\u200b';
  const index = { sources: { bus: 'busStops' }, en: [['s', 't', 'leaf']] };
  await assert.rejects(lookup(index, { query: 'sin', romanize: romanizeKo, pos, signal }, () => rows),
    /Invalid regional destination/);
});
