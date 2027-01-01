import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { districtDirectory } from '../scripts/regional-services/districts.mjs';
import { districtLeaves, MAX_PAGES, PAGE_BYTES } from '../public/app-ext/regional/indexing.js';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { openDirectory } from '../public/app-ext/regional/district/directory.js';

const pos = { x: 0, z: 0 };
const signal = new AbortController().signal;
const labels = { bus: '버스 정류장' };
const travel = { pos, signal, labels };
const distance = ([, x, z], p) => Math.hypot(x - p.x, z - p.z);

test('a coastal district gets its nearest stops before a neighbouring town consumes the budget', async () => {
  const areas = ['', '가도 동군', '가도 서군'];
  const compiler = districtDirectory(areas);
  const pages = new Map();
  const table = [];
  for (let i = 0; i < MAX_PAGES; i++) {
    // One neighbouring stop beside the player, one remote county stop.
    const rows = [['읍내', i, i, 'bus', 2], ['산마을', 10000 + i, 2500, 'bus', 1]];
    compiler.add('bus', i, rows);
    table.push([i, i, 10000 + i, 2500, i]);
    pages.set(i, rows);
  }
  const close = Array.from({ length: 14 }, (_, i) => ['포구' + i, 100 + i, -75 + i, 'bus', 1]);
  // An unrelated point interleaved with this county must not widen its box.
  const mixed = [...close.slice(0, 5), ['서군', 300, -500, 'bus', 2], ...close.slice(5)];
  compiler.add('bus', MAX_PAGES, mixed);
  table.push([100, -500, 300, -62, MAX_PAGES]);
  pages.set(MAX_PAGES, mixed);
  const original = structuredClone(table);
  const districts = compiler.finish(entries => {
    pages.set('directory', entries);
    return 'directory';
  });
  const sources = { bus: 'fixture' };
  const index = { nearby: { bus: table }, areas, districts, sources };
  const reads = [];
  const io = {
    lookup, loadIndex: async () => index,
    loadPage: async id => { reads.push(id); return pages.get(id); }
  };
  const selected = await openDirectory('district:0:1:bus', travel, io);
  assert.deepEqual(reads, ['directory', MAX_PAGES]);
  assert.equal(selected.result.partial, false);
  assert.deepEqual(selected.result.rows, close);
  assert.deepEqual(selected.category[3].at(-1), [100, -75, 113, -62]);
  const other = await openDirectory('district:0:2:bus', travel, io);
  assert.ok(other.result.rows.every(row => row[4] === 2));
  assert.equal(other.result.rows[0][0], '읍내');
  assert.deepEqual(table, original);
});

test('legacy directories, compact entries, repeated coordinates and invalid bounds', () => {
  const compiler = districtDirectory(['', '가도 동군']);
  const table = [];
  for (let i = 0; i < MAX_PAGES; i++) {
    compiler.add('bus', i, [['섬', -9, -14, 'bus', 1]]);
    table.push([-10, -20, -6, -12, String(i)]);
  }
  let entry;
  compiler.finish(rows => { entry = rows[0][2][0]; return 'directory'; });
  assert.equal(entry.length, 3);
  assert.deepEqual(districtLeaves(table, entry[2], entry[3]), table);
  const box = [-9, -14, -9, -14];
  assert.deepEqual(districtLeaves(table, [2], [box]), [[...box, '2']]);
  for (const bounds of [null, [], [null], [[0]], [box, box], [[-9, -14, NaN, -14]],
    [[-8, -14, -9, -13]], [[-9, -14, -8, -15]], [[-10, -21, -9, -14]], [[-10, -14, -1, -13]]]) {
    assert.throws(() => districtLeaves(table, [0], bounds), /Invalid district bounds/);
  }
  assert.throws(() => compiler.add('bus', MAX_PAGES, [['잘못된 좌표', NaN, -14, 'bus', 1]]), /Invalid/);
});

test('district bounds reduce truncated nearest lists on real county and island searches', async t => {
  const catalog = JSON.parse(readFileSync(new URL('../public/app-ext/regional-index.json', import.meta.url)));
  const root = new URL('../public/korea/regional-pages/', import.meta.url);
  const read = hash => JSON.parse(readFileSync(new URL(hash + '.json', root)));
  const bus = catalog.nearby.bus;
  const leaves = new Map();
  const load = async hash => {
    if (!leaves.has(hash)) leaves.set(hash, read(hash));
    return leaves.get(hash);
  };
  // Recompile in memory so the planner is tested against the source rows
  // even when the on-disk catalog was produced by an earlier compiler.
  const compiler = districtDirectory(catalog.areas);
  for (const [kind, table] of Object.entries(catalog.nearby)) {
    for (const [page, leaf] of table.entries()) {
      const hash = leaf.at(-1);
      compiler.add(kind, page, kind === 'bus' ? await load(hash) : read(hash));
    }
  }
  const provinces = [];
  compiler.finish(rows => provinces.push(rows));
  const origins = [pos, { x: -157557, z: 319651 }, { x: 346308, z: 8914 },
    { x: -62482, z: 487882 }, { x: 67800, z: 189000 }, { x: 179400, z: 44500 }, { x: 80900, z: 302800 }];
  let pairs = 0, oldReads = 0, newReads = 0, oldMisses = 0, newMisses = 0;
  for (const province of provinces) {
    assert.ok(Buffer.byteLength(JSON.stringify(province)) + 1 <= PAGE_BYTES);
    for (const [id, , categories] of province) {
      const entry = categories.find(([kind]) => kind === 'bus');
      if (!entry || entry[2].length <= MAX_PAGES) continue;
      const [, count, pages, bounds] = entry;
      assert.equal(bounds.length, pages.length, catalog.areas[id]);
      const loose = districtLeaves(bus, pages);
      const tight = districtLeaves(bus, pages, bounds);
      const local = [];
      for (const [left, top, right, bottom, file] of tight) {
        for (const row of await load(file)) {
          if (row[4] !== id) continue;
          assert.ok(left <= row[1] && row[1] <= right && top <= row[2] && row[2] <= bottom);
          local.push(row);
        }
      }
      assert.equal(local.length, count);
      for (const p of origins) {
        const find = table => lookup({ nearby: { bus: table }, sources: catalog.sources },
          { kind: 'bus', area: id, pos: p, signal, query: '' }, load);
        const before = await find(loose);
        const after = await find(tight);
        const expected = local.map(r => distance(r, p)).sort((a, b) => a - b).slice(0, 14);
        const misses = result => expected.some((d, i) => !result.rows[i] || distance(result.rows[i], p) !== d);
        if (!after.partial) assert.ok(!misses(after), catalog.areas[id]);
        oldMisses += Number(misses(before));
        newMisses += Number(misses(after));
        oldReads += before.count;
        newReads += after.count;
        assert.ok(after.count <= MAX_PAGES);
        pairs++;
      }
    }
  }
  t.diagnostic(JSON.stringify({ pairs, oldReads, newReads, oldMisses, newMisses }));
  assert.ok(pairs > 0);
  assert.ok(newReads <= oldReads);
  assert.ok(newMisses < oldMisses);
});
