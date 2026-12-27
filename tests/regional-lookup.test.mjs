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
