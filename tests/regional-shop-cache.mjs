import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { SHOPS, appendShopSigns, deferShopPacking } from '../public/app-ext/region-shops.js';
import { tileFiles } from '../src/tile-files.js';

const pending = [], original = globalThis.requestIdleCallback;
const signs = (rows, tx, tz) => {
  const output = [];
  appendShopSigns(rows, tx, tz, (...args) => output.push(args));
  return output;
};

try {
  globalThis.requestIdleCallback = fn => pending.push(fn);
  const dir = new URL('../public/korea/', import.meta.url);
  let slots = 0, names = 0;
  for (const file of readdirSync(dir)) {
    const m = /^sn_(-?\d+)_(-?\d+)\.json$/.exec(file);
    if (!m) continue;
    const tile = JSON.parse(readFileSync(new URL(file, dir)));
    const source = Object.entries(tile);
    deferShopPacking({ peek: () => tile }, file);
    assert.equal(pending.length, 1);
    for (const [slot, rows] of source) assert.equal(tile[slot], rows, 'first frame keeps original rows');
    pending.shift()();
    for (const [slot, rows] of source) {
      const tx = +m[1] * 8 + (slot & 7), tz = +m[2] * 8 + (slot >> 3);
      const expected = rows.map(([x, z, cat, name]) => [tx * 500 + x / 4, tz * 500 + z / 4, cat, name, SHOPS]);
      const pairs = tile[slot];
      assert.equal(pairs.length, rows.length * 2);
      assert.ok(pairs.every(v => !Array.isArray(v)));
      assert.deepEqual(signs(rows, tx, tz), expected, file + ' before idle');
      assert.deepEqual(signs(pairs, tx, tz), expected, file + ' after idle');
      names += rows.length;
      slots++;
    }
  }
  assert.ok(names > 600000);
  console.log({ names, slots });

  // Simulate departing before idle. A deferred callback must neither
  // reload nor promote the evicted key in the shared tile LRU.
  let reads = 0;
  const files = tileFiles(2, async key => {
    reads++;
    deferShopPacking(files, key);
    return { 0: [[0, 0, 0, key], [2000, 2000, 5, '서점']] };
  });
  const [a, b] = await Promise.all([files('a'), files('b')]);
  assert.equal(await files('b'), b);
  await files('c');
  for (const fn of pending.splice(0)) fn();
  assert.equal(reads, 3);
  assert.equal(files.peek('a'), undefined);
  assert.ok(Array.isArray(a[0][0]), 'departed data left alone');
  assert.equal(b[0][0], 0, 'a packed word of zero is a valid shop');
  assert.deepEqual(signs(b[0], -1, -1), [[-500, -500, 0, 'b', SHOPS], [0, 0, 5, '서점', SHOPS]]);
  await files('d');
  assert.equal(files.peek('b'), undefined);
  pending.shift()();
  assert.deepEqual(signs(undefined, 0, 0), []);

  // Mixed or fractional future data should retain its exact offsets.
  const tile = { 10: [[2048, -2, 8, 'A']], 11: [[12, 30.5, 4, 'B']], 12: b[0] };
  const before = structuredClone(tile);
  deferShopPacking({ peek: () => tile }, 'future');
  pending.shift()();
  assert.deepEqual(tile, before);
  assert.deepEqual(signs(tile[11], 0, 0), [[3, 7.625, 4, 'B', SHOPS]]);
} finally {
  if (original === undefined) delete globalThis.requestIdleCallback;
  else globalThis.requestIdleCallback = original;
}
console.log('Regional shop slots preserve names, positions, order and LRU');
