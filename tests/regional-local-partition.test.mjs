import assert from 'node:assert/strict';
import test from 'node:test';
import { localLeaves } from '../scripts/regional-services/local-partition.mjs';
import { boxDistance, MAX_PAGES, MAX_ROWS, PAGE_BYTES, spatialPlan } from '../public/app-ext/regional/indexing.js';
import { lookup } from '../public/app-ext/regional/lookup.js';

const pos = { x: 0, z: 0 };

test('limited plan preserves exhaustive stable order across repeated ties', () => {
  const boxes = [];
  for (let i = 0; i < 320; i++) {
    const x = i * 37 % 59 - 28, z = i * 17 % 41 - 22;
    boxes.push([x, z, x + i % 3, z + i % 7, i]);
    const expected = boxes.map((b, page) => ({ page, distance: boxDistance(b, pos) }))
      .sort((a, b) => a.distance - b.distance);
    for (const budget of [1, MAX_PAGES + 1, 15]) {
      assert.deepEqual(spatialPlan(boxes, pos, budget), expected.slice(0, budget));
    }
  }
});

test('a fourth box reports truncation only if it could improve the nearest results', async () => {
  const signal = new AbortController().signal;
  for (const x of [2, 14, 19]) {
    const rows = Array.from({ length: 14 }, (_, i) => ['학교' + i, i + 1, 0, 'school', 1]);
    const boxes = [[x, 0, 19, 0, 'extra'], ...[0, 1, 2].map(i => [0, 0, 40, 0, i])];
    const reads = [];
    const result = await lookup({ nearby: { school: boxes }, sources: { school: 'koies' } },
      { kind: 'school', pos, signal, query: '' }, async page => {
        reads.push(page);
        return rows.filter((_, i) => i % 3 === page);
      });
    assert.deepEqual(reads, [0, 1, 2]);
    assert.equal(result.partial, x < 14);
    assert.deepEqual(result.rows, rows);
  }
});

test('duplicate coordinates, unassigned districts and long Korean names never lose rows', () => {
  const rows = Array.from({ length: 2500 }, (_, i) => [
    '면사무소'.repeat(i % 19 + 1) + i, i % 3 ? -18 : 750, 205, 'bus', i % 4,
  ]);
  const pages = [];
  const boxes = localLeaves(rows, (i, r) => { pages[i] = r; }, 'bus');
  assert.ok(boxes.length > 1);
  for (const [i, page] of pages.entries()) {
    assert.ok(page.length > 0 && page.length <= MAX_ROWS);
    assert.ok(Buffer.byteLength(JSON.stringify(page)) + 1 <= PAGE_BYTES);
    for (const [, x, z] of page) assert.equal(boxDistance(boxes[i], { x, z }), 0);
  }
  assert.deepEqual(new Set(pages.flat()), new Set(rows));
  assert.equal(pages.flat().length, rows.length);
  assert.deepEqual(localLeaves(rows, (i, page) => assert.deepEqual(page, pages[i]), 'bus'), boxes);
  assert.deepEqual(localLeaves([], () => assert.fail(), 'bus'), []);
  assert.throws(() => localLeaves([['가'.repeat(PAGE_BYTES), 0, 0, 'bus', 1]], () => {}, 'bus'), /Oversize/);
});
