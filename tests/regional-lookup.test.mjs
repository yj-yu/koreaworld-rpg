import assert from 'node:assert/strict';
import test from 'node:test';
import { romanizeKo } from '../src/road-name-roman.js';
import { nameLeaves, spatialLeaves } from '../scripts/regional-services/partition.mjs';
import { MAX_PAGES, MAX_ROWS, PAGE_BYTES, boxDistance, compact, namePlan } from '../public/app-ext/regional/indexing.js';
import { loadIndex, lookup } from '../public/app-ext/regional/lookup.js';

function fixture(rows) {
  const pages = [];
  function table(fn) {
    const handles = [];
    const keys = fn((i, items) => {
      assert.ok(items.length <= MAX_ROWS);
      assert.ok(Buffer.byteLength(JSON.stringify(items)) + 1 <= PAGE_BYTES);
      handles[i] = pages.push(items) - 1;
    });
    return keys.map((key, i) => [...key, handles[i]]);
  }
  const index = {
    nearby: { school: table(emit => spatialLeaves(rows, emit)) },
    ko: table(emit => nameLeaves(rows, false, emit)),
    en: table(emit => nameLeaves(rows, true, emit)),
    sources: { school: 'koies' }
  };
  const query = (options, get = async id => pages[id]) => lookup(index, {
    signal: new AbortController().signal,
    pos: { x: 0, z: 0 }, query: '', romanize: romanizeKo, ...options
  }, get);
  return { index, pages, query };
}

test('boxes touching a point have zero lower bound, including offshore and negative positions', () => {
  const box = [-20, -20, 100, 100];
  assert.equal(boxDistance(box, { x: -20, z: -20 }), 0);
  assert.equal(boxDistance(box, { x: 0, z: 0 }), 0);
  assert.equal(boxDistance(box, { x: -23, z: 104 }), 5);
});

test('median partitions do not lose points and pruning agrees with exhaustive distance', async () => {
  const rows = Array.from({ length: 4500 }, (_, i) =>
    ['분교' + i, -100000 + i * 5, (i * 61) % 23, 'school']);
  const { query } = fixture(rows);
  for (const x of [-120000, -95000, -88750, -80000, 0]) {
    const pos = { x, z: 10 };
    const result = await query({ pos, kind: 'school' });
    const d = row => Math.hypot(row[1] - pos.x, row[2] - pos.z);
    assert.deepEqual(result.rows.map(d), rows.map(d).sort((a, b) => a - b).slice(0, 14));
    assert.ok(result.count <= MAX_PAGES);
    assert.equal(result.partial, false);
  }
});

test('long names split on byte ceilings before the row limit', async () => {
  const rows = Array.from({ length: MAX_ROWS }, (_, i) => ['마'.repeat(60) + i, i, i, 'school']);
  const { index, query } = fixture(rows);
  assert.ok(index.ko.length > 1);
  assert.ok(index.nearby.school.length > 1);
  const result = await query({ query: rows.at(-1)[0] });
  assert.deepEqual(result.rows[0], rows.at(-1));
});

test('homonyms spanning more than three pages stop with an explicit partial flag', async () => {
  const rows = Array.from({ length: MAX_ROWS * 5 }, (_, i) => ['동초등학교', i, -i, 'school']);
  const { query } = fixture(rows);
  const result = await query({ query: '동초등학교' });
  assert.equal(result.partial, true);
  assert.equal(result.count, MAX_PAGES);
  assert.equal(result.rows.length, 14);
  assert.equal(result.rows[0][1], 0);
});

test('prefix search preserves spacing, Hangul normalization, digits and romanization', async () => {
  const { query } = fixture([
    ['홍도초등학교', 1, 1, 'school'], ['홍도', 40000, 0, 'school'], ['신안 1분교', 1, 3, 'school']
  ]);
  for (const q of ['홍 도', '홍도'.normalize('NFD'), 'Hong-do']) {
    const result = await query({ query: q });
    assert.deepEqual(result.rows.map(r => r[0]), ['홍도', '홍도초등학교']);
  }
  assert.equal((await query({ query: '신안1' })).rows.length, 1);
  assert.equal(compact('  -- '), '');
  assert.deepEqual(namePlan([['가', '나']], ''), []);
  assert.equal((await query({ query: '!!!' })).count, 0);
});

test('cancellation drops an in-flight reply and blocks the next page', async () => {
  const { query, pages } = fixture([['학교', 0, 0, 'school']]);
  const controller = new AbortController();
  await assert.rejects(query({ kind: 'school', signal: controller.signal }, async id => {
    controller.abort();
    return pages[id];
  }), { name: 'AbortError' });
});

test('a romanized rural name seeks within its page without transliterating every row', async () => {
  const rows = Array.from({ length: MAX_ROWS }, (_, i) =>
    ['신안분교' + String(i).padStart(3, '0'), i, -i, 'school']);
  const { query } = fixture(rows);
  for (const n of [0, 8, 319, 638, 639]) {
    let calls = 0;
    const result = await query({
      query: romanizeKo(rows[n][0]),
      romanize: name => { calls++; return romanizeKo(name); }
    });
    assert.deepEqual(result.rows, [rows[n]]);
    assert.equal(result.count, 1);
    assert(calls <= Math.ceil(Math.log2(MAX_ROWS)) + 2, String(calls));
  }
});

test('both indexes agree with exhaustive prefix ranking across a page split', async () => {
  const rows = Array.from({ length: 2 * MAX_ROWS }, (_, i) =>
    ['신안' + String(i).padStart(4, '0'), i, 0, 'school']);
  for (let i = 632; i < 650; i++) rows[i][0] = '신안0632';
  const { query } = fixture(rows);
  for (const name of ['신안0632', '신안06', '신안000', '신안127', '신안0642']) {
    for (const convert of [s => s, romanizeKo]) {
      const prefix = compact(convert(name));
      const key = row => compact(convert(row[0]));
      const score = row => Math.abs(647 - row[1]) + (key(row) === prefix ? 0 : 1e6);
      const expected = rows.filter(row => key(row).startsWith(prefix))
        .sort((a, b) => score(a) - score(b)).slice(0, 14);
      const result = await query({ query: convert(name), pos: { x: 647, z: 0 } });
      assert.deepEqual(result.rows, expected);
      assert.equal(result.partial, false);
    }
  }
});

test('malformed destinations never reach a preview or history entry', async () => {
  const { query } = fixture([['학교', 0, 0, 'school']]);
  for (const bad of [['<img>', 1, 2, 'school'], ['학교', null, 2, 'school'], ['학교', 1, 2, 'unknown']]) {
    await assert.rejects(query({ kind: 'school' }, async () => [bad]), /Invalid regional/);
  }
});

test('network failures and version changes are recoverable', async t => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  globalThis.fetch = async () => new Response('', { status: 404 });
  await assert.rejects(loadIndex(), /404/);
  globalThis.fetch = async () => Response.json({ version: 2 });
  await assert.rejects(loadIndex(), /version/);
  globalThis.fetch = async () => new Response(' '.repeat(65537));
  await assert.rejects(loadIndex(), /Oversize/);
  globalThis.fetch = async () => Response.json({ version: 1 });
  assert.deepEqual(await loadIndex(), { version: 1 });
});

test('validation still rejects hidden controls outside the shortlist and district', async () => {
  const rows = Array.from({ length: 14 }, (_, i) => ['학교 ' + i, i, 0, 'school', 1]);
  const index = { nearby: { school: [[0, 0, 1000, 1000, 0]] }, sources: { school: 'local' } };
  const options = { kind: 'school', pos: { x: 0, z: 0 }, query: '', signal: new AbortController().signal };
  for (const bad of ['<', '>', '\n', '\x00', '\x85', '\u200d', '\u202e', '\u{e0001}']) {
    const get = async () => [...rows, ['다른 학교' + bad, 1000, 1000, 'school', 2]];
    await assert.rejects(lookup(index, options, get), /Invalid regional destination/);
    await assert.rejects(lookup(index, { ...options, area: 1 }, get), /Invalid regional destination/);
  }
});

test('axis bounds preserve equal-distance order and valid mixed-script labels', async () => {
  const rows = Array.from({ length: 14 }, (_, i) => ['학교-' + i, 3, 4, 'school']);
  rows.push(['東海\u00b7é', 0, -5, 'school'], ['분교(1)', 5, 0, 'school'], ['漢字 별관', 0, 4.999, 'school']);
  const index = { nearby: { school: [[0, -5, 5, 5, 0]] }, sources: { school: 'local' } };
  const result = await lookup(index, {
    kind: 'school', query: '', pos: { x: 0, z: 0 }, signal: new AbortController().signal
  }, async () => rows);
  assert.deepEqual(result.rows, [rows.at(-1), ...rows.slice(0, 13)]);
});
