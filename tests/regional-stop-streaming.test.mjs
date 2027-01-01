import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { setImmediate as flush } from 'node:timers/promises';
import { createKoreaStops } from '../public/props-ext/korea-stops.js';

const read = name => JSON.parse(readFileSync(new URL('../public/' + name, import.meta.url)));
const index = read('data/korea-bus-stops.json');
const tiles = [];
for (let i = 0; i < index.k.length; i += 2) {
  const x = index.k[i], z = index.k[i + 1];
  tiles.push({ x, z, rows: read('korea/bs_' + x + '_' + z + '.json') });
}

function player(t, inventory) {
  const old = globalThis.document;
  globalThis.document = { baseURI: 'https://example.test/world/' };
  const table = new Map(inventory.map(({ x, z, rows }) => ['/world/korea/bs_' + x + '_' + z + '.json', rows]));
  const k = inventory.flatMap(({ x, z }) => [x, z]);
  const requests = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const p = url.pathname;
    requests.push(p);
    if (p.endsWith('/korea-bus-stops.json')) return { ok: true, json: async () => ({ k }) };
    return { ok: table.has(p), json: async () => table.get(p) };
  });
  const userData = {};
  const layer = createKoreaStops({ userData });
  t.after(() => {
    layer.dispose();
    if (old === undefined) delete globalThis.document;
    else globalThis.document = old;
  });
  return async (x, z) => {
    requests.length = 0;
    layer.update(x, z);
    await flush();
    assert.ok(requests.length <= 5);
    assert.equal(requests.length, new Set(requests).size);
    return userData.xs || [];
  };
}

// Independent linear scan: all nine surrounding tiles, no packed keys,
// grid cells or precomputed rural flags. Preserve the directory's order.
function expected(px, pz) {
  const seen = new Set(), close = [];
  for (const { x, z, rows } of tiles) {
    if (Math.abs(x - Math.floor(px / 16000)) > 1 || Math.abs(z - Math.floor(pz / 16000)) > 1) continue;
    for (const [dx, dz, a, b, name, ref, routes] of rows) {
      const x = dx / 10, z = dz / 10;
      if ((x - px) ** 2 + (z - pz) ** 2 >= 1900 ** 2) continue;
      const key = [Math.round(x), Math.round(z), name].join(',');
      if (seen.has(key)) continue;
      seen.add(key);
      close.push({ name, x, z, tx: a / 1000, tz: b / 1000, ref, routes });
    }
  }
  const visible = close.filter(s => (s.x - px) ** 2 + (s.z - pz) ** 2 < 1500 ** 2);
  for (const s of visible) {
    let n = 0;
    for (const o of close) if ((s.x - o.x) ** 2 + (s.z - o.z) ** 2 < 400 ** 2 && ++n > 2) break;
    if (n <= 2) s.v = 1;
  }
  return visible;
}

test('one real stop and one boundary per tile preserve shelter order, isolation and service labels', async t => {
  const at = player(t, tiles);
  let checks = 0, stops = 0, rural = 0;
  for (const { x, z, rows } of tiles) {
    if (!rows.length) continue;
    const [sx, sz] = rows[Math.floor(rows.length / 2)];
    // Probe the opposite corner to force a different update bucket.
    const cx = (x + +(sx / 10 < (x + .5) * 16000)) * 16000;
    const cz = (z + +(sz / 10 < (z + .5) * 16000)) * 16000;
    for (const [px, pz] of [[sx / 10, sz / 10], [cx, cz]]) {
      // Consecutive source tiles may share a corner and even shifted stops.
      await at(1e7, 1e7);
      const actual = await at(px, pz);
      assert.deepEqual(actual, expected(px, pz), 'at ' + [px, pz]);
      checks++;
      stops += actual.length;
      rural += actual.filter(s => s.v).length;
    }
  }
  t.diagnostic(JSON.stringify({ tiles: tiles.length, checks, stops, rural }));
  assert.ok(checks > 800 && rural > 0 && rural < stops);
});

test('coincident names keep their first service, distinct names share the same rounded metre', async t => {
  const at = player(t, [
    { x: -1, z: -1, rows: [
      [-4, -4, 1000, 0, '정류장', '0001', 'A;B'],
      [0, 0, 0, 1000, '정류장', '0002', 'C'],
      [-14999, 0, 0, 1000, '외곽'],
    ] },
    { x: 0, z: 0, rows: [
      [1, 1, -1000, 0, '정류장,건너편'],
      [2, 2, 0, 1000, '다른 이름'],
      [3, 3, 0, 1000, '정류장,건너편'],
      [15000, 0, 1000, 0, '거리 경계'],
    ] },
  ]);
  const rows = await at(0, 0);
  assert.deepEqual(rows.map(s => [s.name, !!s.v]), [
    ['정류장', false], ['외곽', true], ['정류장,건너편', false], ['다른 이름', false],
  ]);
  assert.deepEqual(rows[0], { name: '정류장', x: -.4, z: -.4, tx: 1, tz: 0, ref: '0001', routes: 'A;B' });
});
