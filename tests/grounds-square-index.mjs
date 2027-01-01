// Run with --expose-gc to include first-visit retained memory. Times are diagnostic.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { TILE, encodeTile, tileName, tileRows } from '../public/grounds/format.js';
import { createStore } from '../public/grounds/store.js';
import { decode as plot } from '../public/grounds/plots/format.js';
import { decode as factory, finish, OVER } from '../public/grounds/factories/format.js';
import { unpack as campus, FLAT } from '../public/grounds/campuses/format.js';
import { decodeBarrier } from '../public/grounds/barriers/format.js';
import * as barriers from '../public/grounds/barriers/theme.js';
import * as plots from '../public/grounds/plots/real.js';
import * as factories from '../public/grounds/factories/real.js';
import * as campuses from '../public/grounds/campuses/real.js';

const read = name => readFileSync(new URL('../public/data/grounds/' + name, import.meta.url));
const index = JSON.parse(read('index.json'));
const get = async name => name === 'index.json' ? index : read(name);
const square = (x, z) => Math.floor(x / 500) + ',' + Math.floor(z / 500);
const current = () => true;

// The most crowded plots and factories, and the approach to Namgwangju Market.
const cases = [
  ['barriers', decodeBarrier, barriers, -2700, 451100, 100, 170],
  ['plots', plot, plots, -34858, -7095, 110, 420],
  ['factories', factory, factories, -37021, -9730, 200, 390],
  ['campuses', campus, campuses, -4984, 269110, 190, 460],
];

async function ready(store, x, z) {
  for (let n = 0; !store.ready(x, z); n++) {
    assert(n < 2000, 'loading timed out');
    await delay(2);
  }
  for (const tile of store.tiles.values()) assert(!tile.failed);
}

function memory() {
  global.gc?.();
  const { heapUsed, arrayBuffers } = process.memoryUsage();
  return heapUsed + arrayBuffers;
}

async function visit(name, decode, x, z, radius, indexTile) {
  let decoded = 0;
  const store = createStore(name, (...args) => {
    decoded++;
    return decode(...args);
  }, { get, indexTile });
  const before = memory();
  const start = performance.now();
  await ready(store, x, z);
  const list = store.near(x, z, radius);
  const ms = Math.round(performance.now() - start);
  const kb = Math.round((memory() - before) / 1024);
  assert(list.length);
  console.log(name, indexTile ? 'indexed' : 'eager', decoded, 'decoded,', list.length, 'visible,', ms, 'ms', global.gc ? kb + ' KiB' : '');
  const first = decoded;
  for (const site of list) if (name === 'factories') finish(site);
  for (let i = 0; i < 50; i++) {
    const again = store.near(x, z, radius);
    assert.equal(again.length, list.length);
    assert(again.every((site, j) => site === list[j]));
  }
  assert.equal(decoded, first);
  return { store, list, first };
}

// Exercise the actual shared stores used by the parking and schoolyard generators.
const yardRings = {
  plots: [plots.plotRings, s => ['beds', 'vines', 'nursery', 'flowers', 'lawn'].includes(s.kind)],
  factories: [factories.factoryRings, s => !OVER.has(s.kind) || s.kind === 'gantry'],
  campuses: [campuses.campusRings, s => !FLAT.has(s.kind)],
};

async function checkYard(name, real, old, x, z, yard) {
  const [generate, keep] = yardRings[name];
  const [tx, tz] = [Math.floor(x / 500), Math.floor(z / 500)];
  const cx = (tx + .5) * 500, cz = (tz + .5) * 500;
  await ready(old, cx, cz);
  const expected = old.near(cx, cz, yard).filter(keep).map(s => real.ringOf(s));
  const original = globalThis.fetch;
  let requests = 0;
  try {
    globalThis.fetch = async url => {
      requests++;
      return new Response(read(url.pathname.split('/').at(-1)));
    };
    const rings = generate({ tx, tz });
    assert.equal(rings.next().value, 'wait');
    await ready(real.store, cx, cz);
    assert.deepEqual(rings.next(), { done: true, value: expected });
    const before = requests;
    assert(before > 0);
    assert.deepEqual(generate({ tx, tz }).next().value, expected);
    assert.equal(requests, before);
    assert(expected.length);
  } finally {
    globalThis.fetch = original;
    real.store.clear();
  }
}

async function compare(name, decode, real, x, z, radius, yard) {
  const old = await visit(name, decode, x, z, radius);
  const now = await visit(name, decode, x, z, radius, real.indexTile);
  assert.deepEqual(now.list, old.list);
  assert(now.first < old.first / 5);
  if (yardRings[name]) await checkYard(name, real, old.store, x, z, yard);
  const edge = Math.round(x / TILE) * TILE;
  for (const at of [...Array.from({ length: 60 }, (_, i) => x + 5 * i), edge - 1, edge, edge + 1, x]) {
    await Promise.all([ready(old.store, at, z), ready(now.store, at, z)]);
    for (const reach of [0, radius, yard, 420]) {
      assert.deepEqual(now.store.near(at, z, reach), old.store.near(at, z, reach));
    }
  }
  now.store.near(1e6, 1e6, radius);
  assert.equal(now.store.tiles.size, 0);
  await ready(now.store, x, z);
  const again = now.store.near(x, z, radius);
  assert.notEqual(again[0], now.list[0]);
  if (name === 'factories') again.forEach(finish);
  assert.deepEqual(again, old.list);
  now.store.clear();
  old.store.clear();
}

async function allSquares(name, decode, { indexTile }) {
  const coords = index.groups[name];
  let count = 0;
  await assert.rejects(indexTile(encodeTile([[1, 2, 99, 0, 0]]), 0, 0, square, decode, current), /invalid/);
  if (name === 'barriers') {
    // A bad line must fail at load, even if the player never enters its square.
    for (const row of [[0, 0, 0, 0, 10, 0, 1, 1, 2], [0, 0, 0, 0, 10, 0, 1, 1, 2, 3, 4, 5], [0, 0, 99, 0, 10, 0, 1, 1, 2, 3, 4]]) {
      await assert.rejects(indexTile(encodeTile([row]), 0, 0, square, decode, current), /invalid/);
    }
  }
  for (let i = 0; i < coords.length; i += 2) {
    const gx = coords[i], gz = coords[i + 1];
    const data = read(tileName(name, gx, gz));
    const expected = new Map();
    let made = 0;
    const tile = await indexTile(data, gx * TILE, gz * TILE, square, (...args) => {
      made++;
      return decode(...args);
    }, current);
    assert.equal(made, 0);
    for (const row of tileRows(data)) {
      const s = decode(row, gx * TILE + row[0] / 10, gz * TILE + row[1] / 10);
      assert(s.r <= tile.most, name + ' exceeds search radius');
      const key = square(s.x, s.z);
      if (!expected.has(key)) expected.set(key, []);
      expected.get(key).push(s);
      count++;
    }
    let visited = 0;
    for (const [key, list] of expected) {
      const sites = tile.of.get(key);
      assert.deepEqual(sites, list);
      // Barrier geometry and keys are lazy private fields. Read them after all
      // rows of the square have used the same scratch buffer.
      if (name === 'barriers') for (const [i, site] of sites.entries()) {
        const points = site.points;
        assert.deepEqual(points, list[i].points);
        assert.equal(site.k, list[i].k);
        assert.equal(site.points, points);
      }
      assert.equal(tile.of.get(key), sites);
      visited += sites.length;
      assert.equal(made, visited);
    }
    for (const [key, list] of expected) assert.equal(tile.of.get(key).length, list.length);
  }
  console.log('[PASS]', name, count, 'sites in', coords.length / 2, 'tiles');
}

// Compare the quick axis checks against the original strict circle test, including
// horizontal, vertical and diagonal tangency at a 500 m square boundary.
async function tangencies() {
  const x = -40000, z = -8000;
  const data = encodeTile([[0, 5], [0, -5], [5, 0], [-5, 0], [3, 4], [3, -4], [-3, -4], [0, 0]]
    .map(([dx, dz]) => [80000 + 10 * dx, 80000 + 10 * dz]));
  const store = createStore('plots', (_, x, z) => ({ x, z, r: 2 }), {
    get: async name => name === 'index.json' ? index : data,
  });
  await ready(store, x, z);
  const sites = store.near(x, z, 10);
  assert.equal(sites.length, 8);
  for (const r of [0, 2.999999, 3, 3.000001]) {
    assert.deepEqual(store.near(x, z, r), sites.filter(s => Math.hypot(s.x - x, s.z - z) < r + s.r));
  }
  store.clear();
}

await tangencies();
for (const test of cases) await compare(...test);
for (const test of cases) await allSquares(...test);
