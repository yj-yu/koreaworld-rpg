import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGrid } from '../public/countryside/grid.js';
import { createStream, R } from '../public/countryside/stream/index.js';
import { bankReadiness, CELL } from '../public/countryside/stream/plan.js';
import { TERRAIN_TILE_SIZE as TILE } from '../src/chunk-decode.js';
import { landAt } from '../scripts/bake-salt-pans.mjs';
import { testEnv } from './lib/countryside.mjs';

function install(t, hasTerrainAt) {
  const previous = globalThis.__game;
  t.after(() => {
    if (previous === undefined) delete globalThis.__game;
    else globalThis.__game = previous;
  });
  globalThis.__game = { streamer: { hasTerrainAt } };
}

test('a delayed column leaves the six bank checks for cells with terrain', t => {
  const visits = new Set();
  let ready = false;
  install(t, (x, z) => {
    const key = Math.floor(x / TILE) + ',' + Math.floor(z / TILE);
    assert(!visits.has(key));
    visits.add(key);
    return x >= -TILE || ready;
  });
  const probes = bankReadiness();
  const calls = [];
  const grid = createGrid({
    cell: CELL,
    ready: probes.ready,
    pick(i, j) {
      calls.push([i, j]);
      assert(ready || (i - .5) * CELL >= -TILE);
      return { x: (i + .5) * CELL, z: (j + .5) * CELL, k: i + ',' + j };
    },
  });
  const query = () => {
    visits.clear();
    calls.length = 0;
    probes.begin();
    const result = grid.near(-850, -20, R + 120);
    assert(calls.length <= 6);
    assert(visits.size <= 9);
    return result;
  };
  query();
  assert.equal(calls.length, 6);
  for (let i = 0; i < 6; i++) query();
  const before = query();
  assert(before.length > 0);
  assert.equal(calls.length, 0);
  ready = true;
  for (let i = 0; i < 6; i++) query();
  const after = query();
  assert(after.length > before.length);
  assert.equal(visits.size, 0);
  assert.deepEqual(after, after.slice().sort((a, b) => a.x - b.x || a.z - b.z));
});

const regions = [
  ['Nakdong', 35.39, 128.45], ['Geum', 36.46, 127.1], ['Seomjin', 35.19, 127.46],
  ['Yedang', 36.64, 126.8, true], ['Imha', 36.53, 128.88, true], ['Namhan', 37.3, 127.63],
];

// ESA 40 m land cover. As in countryside-stream.mjs the bed profile is
// simulated, sampled on the game's 10 m grid. No navigation data is inferred.
function terrain(lake) {
  const cells = new Map();
  function cover(x, z) {
    const u = Math.round(x / 10) * 10, v = Math.round(z / 10) * 10;
    const key = Math.floor(u / 40) * 65536 + Math.floor(v / 40);
    if (!cells.has(key)) {
      const c = landAt(u, v)?.cover;
      cells.set(key, c === 13 ? 3 : c ?? 2);
    }
    return cells.get(key);
  }
  function H(x, z) {
    const a = Math.floor(x / 10), b = Math.floor(z / 10);
    const p = x / 10 - a, q = z / 10 - b;
    const node = (i, j) => cover((a + i) * 10, (b + j) * 10) === 3 ? (lake ? 38.85 : 39.75) : lake ? 40.5 : 42.75;
    return (node(0, 0) * (1 - p) + node(1, 0) * p) * (1 - q) + (node(0, 1) * (1 - p) + node(1, 1) * p) * q;
  }
  return { H, cover, free: (x, z) => cover(x, z) !== 3 };
}

test('real shores survive delayed county and terrain data and converge in draw order', async t => {
  let west = -Infinity, checks = 0, countyReady = true;
  install(t, x => { checks++; return x >= west; });
  const base = await testEnv();
  const waiting = new Set(), settled = new Set();
  const stats = { windows: 0, regions: 0, recovered: 0, county: 0 };
  for (const [, lat, lon, lake] of regions) {
    const [cx, cz] = base.xz(lat, lon);
    const env = Object.create(base, Object.getOwnPropertyDescriptors({
      ...terrain(lake), day: 212, hour: 12, weekday: 6,
      villages: { near: () => [] },
      get countyReady() { return countyReady; },
      county: (x, z) => countyReady ? base.county(x, z) : null,
    }));
    const before = stats.recovered;
    for (let i = -1; i <= 1; i++) for (let j = -3; j <= 3; j++) {
      const edge = (Math.floor(cx / TILE) + i) * TILE;
      const x = edge + 120, z = cz + j * 400;
      const scan = (find, n = 6) => {
        let result;
        for (let k = 0; k < n; k++) {
          checks = 0;
          result = find(null, x, z, R + 40, env);
          assert(checks <= 9);
        }
        return result.map(s => s.k);
      };
      const expected = scan(createStream());
      if (!expected.length) continue;
      stats.windows++;
      const delayed = createStream();
      countyReady = false;
      assert.deepEqual(scan(delayed), []);
      assert.equal(checks, 0);
      countyReady = true;
      west = edge;
      // Previously the first six probes repeated on the unloaded side.
      const left = Math.floor((x - R - 120) / CELL);
      assert((left + .5) * CELL < edge);
      const available = scan(delayed);
      for (const key of available) waiting.add(key);
      for (const key of expected) settled.add(key);
      stats.recovered += available.length;
      west = -Infinity;
      assert.deepEqual(scan(delayed), expected);
      stats.county += expected.length;
    }
    if (stats.recovered > before) stats.regions++;
  }
  assert(stats.regions >= 5 && stats.recovered > 20);
  console.log({ ...stats, uniqueWaiting: waiting.size, uniqueSettled: settled.size });
});
