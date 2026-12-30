import test from 'node:test';
import assert from 'node:assert/strict';
import { nameBounds } from '../scripts/regional-services/name-bounds.mjs';
import { nameLeaves } from '../scripts/regional-services/partition.mjs';
import { compact, namePlan, MAX_ROWS, PAGE_BYTES } from '../public/app-ext/regional/indexing.js';
import { romanizeKo } from '../src/road-name-roman.js';

test('shared boundaries, proper prefixes and homonyms keep all original pages', () => {
  const exact = [
    ['a', 'ab'], ['abc', 'abcdefg'], ['abcdefg', 'abcdefg'], ['abcdefg', 'baaa'],
    ['가', '가곡'], ['가곡1', '가곡분교'], ['가곡분교장', '하늘공원전망대']
  ];
  const bounds = nameBounds(exact);
  for (const key of exact.flat()) {
    for (let i = 1; i <= key.length; i++) {
      const prefix = key.slice(0, i);
      assert.deepEqual(namePlan(bounds, prefix), namePlan(exact, prefix), prefix);
    }
  }
  assert.deepEqual(nameBounds([]), []);
  assert.throws(() => nameBounds([['b', 'a']]), /Unsorted/);
  assert.throws(() => nameBounds([['a', 'c'], ['b', 'c']]), /Unsorted/);
});

test('packed pages honour the UTF-8 byte ceiling, including commas and newline', () => {
  const rows = Array.from({ length: 3900 }, (_, i) => [
    ['홍도', '군위', '울릉', '울릉도'][i % 4] + '바다'.repeat(i % 16) + i, i, -i, 'island', 2
  ]);
  for (const latin of [false, true]) {
    const pages = [];
    const bounds = nameLeaves(rows, latin, (i, page) => { pages[i] = page; });
    const key = ([name]) => compact(latin ? romanizeKo(name) : name);
    const exact = pages.map(page => [key(page[0]), key(page.at(-1))]);
    assert.ok(Buffer.byteLength(JSON.stringify(bounds)) < Buffer.byteLength(JSON.stringify(exact)));
    // Greedy packing establishes the minimum count for this fixed order.
    let count = 0, size = 2, used = 0;
    for (const row of pages.flat()) {
      const next = Buffer.byteLength(JSON.stringify(row)) + 1;
      if (used === MAX_ROWS || size + next > PAGE_BYTES) {
        count++;
        size = 2;
        used = 0;
      }
      size += next;
      used++;
    }
    assert.equal(pages.length, count + 1);
    assert.equal(pages.flat().length, rows.length);
    for (const [i, page] of pages.entries()) {
      const bytes = Buffer.byteLength(JSON.stringify(page)) + 1;
      assert.ok(bytes <= PAGE_BYTES && page.length <= MAX_ROWS);
      for (const row of page) {
        const name = key(row);
        assert.deepEqual(namePlan(bounds, name), namePlan(exact, name));
      }
    }
  }
});
