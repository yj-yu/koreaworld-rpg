import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { MAX_PAGES, PAGE_BYTES } from '../public/app-ext/regional/indexing.js';
import { venueLeaves } from '../scripts/regional-services/venue-partition.mjs';

const read = path => JSON.parse(readFileSync('public/' + path, 'utf8'));

test('every venue can find its fourteen closest sites across page boundaries', async () => {
  const index = read('app-ext/regional-index.json');
  const signal = new AbortController().signal;
  for (const kind of ['sport','civic']) {
    const pages = new Map();
    for (const leaf of index.nearby[kind]) {
      const hash = leaf.at(-1);
      pages.set(hash,read('korea/regional-pages/' + hash + '.json'));
    }
    assert.ok(pages.size <= MAX_PAGES);
    const all = [...pages.values()].flat();
    for (const [,x,z] of all) {
      const result = await lookup(index,{kind,query:'',pos:{x,z},signal},hash => pages.get(hash));
      const distance = row => Math.hypot(row[1] - x,row[2] - z);
      const expected = all.map(distance).sort((a,b) => a-b).slice(0,14);
      assert.deepEqual(result.rows.map(distance),expected);
      assert.equal(new Set(result.rows).size,14);
      assert.equal(result.partial,false);
    }
  }
});

test('fallback partition keeps oversized labels within the byte limit', () => {
  const rows = Array.from({length:720},(_,i) => ['가'.repeat(40)+i,i,-i,'sport',1]);
  const pages = [];
  const boxes = venueLeaves(rows,(i,points) => { pages[i] = points; });
  assert.equal(boxes.length,pages.length);
  assert.equal(new Set(pages.flat()).size,rows.length);
  for (const page of pages) assert.ok(Buffer.byteLength(JSON.stringify(page))+1 <= PAGE_BYTES);
});
