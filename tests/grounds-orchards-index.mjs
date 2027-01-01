// Run with --expose-gc for the retained heap of a first visit. Timing is diagnostic only.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { TILE, encodeTile, tileName, tileRows } from '../public/grounds/format.js';
import { createStore } from '../public/grounds/store.js';
import { unpack } from '../public/grounds/orchards/format.js';
import { indexTile } from '../public/grounds/orchards/index-tile.js';
import { xz } from '../scripts/lib/korea-cells.mjs';

const read = name => readFileSync(new URL('../public/data/grounds/' + name, import.meta.url));
const index = JSON.parse(read('index.json'));
const file = async name => name === 'index.json' ? index : read(name);
const square = (x, z) => Math.floor(x / 500) + ',' + Math.floor(z / 500);
const here = () => true;
const [x, z] = xz(128.591, 34.851); // Geoje, the tile with the most sites
const radius = 230;

async function ready(store, x, z) {
  for (let n = 0; !store.ready(x, z); n++) {
    assert(n < 2000, 'store did not become ready');
    await delay(2);
  }
  for (const tile of store.tiles.values()) assert(!tile.failed);
}

const memory = () => {
  global.gc?.();
  const { heapUsed, arrayBuffers } = process.memoryUsage();
  return heapUsed + arrayBuffers;
};

async function visit(lazy) {
  let decoded = 0;
  const store = createStore('orchards', (...args) => {
    decoded++;
    return unpack(...args);
  }, { get: file, indexTile: lazy ? indexTile : undefined });
  const base = memory();
  const start = performance.now();
  await ready(store, x, z);
  const list = store.near(x, z, radius);
  const elapsed = performance.now() - start;
  const bytes = memory() - base;
  assert(list.length);
  const first = decoded;
  for (let i = 0; i < 100; i++) {
    const next = store.near(x, z, radius);
    assert.equal(next.length, list.length);
    assert(next.every((s, j) => s === list[j]));
  }
  assert.equal(decoded, first);
  console.log(lazy ? 'indexed' : 'eager', first, 'decoded,', list.length, 'visible,', Math.round(elapsed), 'ms',
    global.gc ? Math.round(bytes / 1024) + ' KiB retained' : '');
  return { store, first };
}

const eager = await visit(false);
const lazy = await visit(true);
assert(lazy.first * 20 < eager.first);

// Walk, travel across a seam in both directions and return to the same objects.
const first = lazy.store.near(x, z, radius);
for (const step of [...Array.from({ length: 200 }, (_, i) => i * 2), 1100, 1570, 1672, 1750, 2100, 1580, 0]) {
  const at = x + step;
  await Promise.all([eager, lazy].map(({ store }) => ready(store, at, z)));
  for (const r of [0, 100, radius, 270]) {
    assert.deepEqual(lazy.store.near(at, z, r), eager.store.near(at, z, r));
  }
}
assert(lazy.store.tiles.size > 1);
assert(lazy.store.near(x, z, radius).every((s, i) => s === first[i]));
// Compare already visited squares, alternating which implementation runs first.
function walk(store) {
  let hits = 0;
  const start = performance.now();
  for (let i = 0; i < 2000; i++) hits += store.near(x + i % 200 * 2, z, radius).length;
  return [hits, performance.now() - start];
}
const timings = new Map([[eager, []], [lazy, []]]);
for (let i = 0; i < 9; i++) {
  const [a, b] = i % 2 ? [lazy, eager] : [eager, lazy];
  const [hits, ms] = walk(a.store);
  const [other, elapsed] = walk(b.store);
  assert.equal(hits, other);
  timings.get(a).push(ms);
  timings.get(b).push(elapsed);
}
const median = results => results.sort((a, b) => a - b)[4].toFixed(2);
console.log('2000 warm walking queries, median ms (eager, indexed):', ...Array.from(timings.values(), median));

lazy.store.near(1e6, 1e6, radius);
assert.equal(lazy.store.tiles.size, 0);
await ready(lazy.store, x, z);
const revisited = lazy.store.near(x, z, radius);
assert.deepEqual(revisited, first);
assert.notEqual(revisited[0], first[0]);
lazy.store.clear();
eager.store.clear();

// A late fetch, a cancelled scan and a damaged tile must not publish partial data.
const bytes = read('orchards_8_18.bin');
let release;
const pending = new Promise(resolve => { release = resolve; });
const late = createStore('orchards', unpack, { indexTile, get: async () => pending });
late.near(x, z, radius);
await delay(0);
late.near(x, z, radius);
assert(late.tiles.size);
late.clear();
release(bytes);
await delay(0);
assert.equal(late.tiles.size, 0);
assert.equal(await indexTile(bytes, x, z, square, unpack, () => false), undefined);
await assert.rejects(indexTile(encodeTile([[0, 0, 99, 0, 0]]), x, z, square, unpack, here), /invalid/);
await assert.rejects(indexTile(bytes.subarray(0, -1), x, z, square, unpack, here), /early/);
await assert.rejects(indexTile(Buffer.concat([bytes, Buffer.of(1)]), x, z, square, unpack, here), /long/);

// Every occupied square in all regions, including tiles with negative coordinates.
let count = 0;
const coords = index.groups.orchards;
for (let i = 0; i < coords.length; i += 2) {
  const gx = coords[i], gz = coords[i + 1];
  const data = read(tileName('orchards', gx, gz));
  const expected = new Map();
  const tile = await indexTile(data, gx * TILE, gz * TILE, square, unpack, here);
  for (const row of tileRows(data)) {
    const site = unpack(row, gx * TILE + row[0] / 10, gz * TILE + row[1] / 10);
    assert(site.r <= tile.most);
    const key = square(site.x, site.z);
    if (!expected.has(key)) expected.set(key, []);
    expected.get(key).push(site);
    count++;
  }
  for (const [key, list] of expected) assert.deepEqual(tile.of.get(key), list);
}
console.log('[PASS] orchard tile index:', count, 'sites in', coords.length / 2, 'tiles');
