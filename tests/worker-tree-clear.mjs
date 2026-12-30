// Exercise the actual worker with both the offline rows and browser init.
// A flat test DEM gives deterministic trees on both sides of a tile seam.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { encodeChunk, encodeTerrainTile } from '../src/chunk-format.js';
import { chunkInit } from '../src/streamer.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { SEOUL_ORIGIN } from '../src/districts.js';

let reply;
globalThis.self = { postMessage(m) { reply = m; } };
await import('../src/chunk-worker.js');
const send = async data => {
  reply = null;
  await self.onmessage({ data });
  assert.equal(reply?.type, data.type === 'init' ? 'ready' : 'built', reply?.message);
  return reply;
};
const make = (treeClear, structs = new ArrayBuffer(8)) => chunkInit({ grid: { x0: 0, z0: 0, cell: 10 } }, new URL('../public/', import.meta.url), null, [],
  { tables: WORKER_TABLES, treeClear, structs });
const build = async (tx, tz, lod = 'near', cover = 2) => {
  const cell = 10, halo = 2, n = 105;
  const demBuf = encodeTerrainTile({ tx: tx >> 1, tz: tz >> 1, n, cell, halo,
    heights: new Float32Array(n * n), cover: new Uint8Array(n * n).fill(cover) });
  const { trees0Mats, trees1Mats, treeBs } = await send({
    type: 'build', lod, buffer: encodeChunk(tx, tz, [], []), demBuf
  });
  return [trees0Mats, trees1Mats, treeBs];
};
const count = ([a, b]) => ((a?.length || 0) + (b?.length || 0)) / 16;
const rows = [[-505, -255, 150 ** 2, 'west'], [1, 2, 180 ** 2, 1],
  [-250, -450, 92.003 ** 2], [520, 520, 180 ** 2], [20000, 20000, 1]];
const packed = make(rows);
assert.ok(packed.packedTreeClear instanceof Float64Array);
assert.deepEqual([...packed.packedTreeClear], rows.flatMap(c => c.slice(0, 3)));
assert.equal(rows[0][3], 'west');
const empty = make();
for (const lod of ['near', 'mid']) {
  for (const tx of [-1, 0]) {
    await send(empty);
    const bare = await build(tx, tx, lod);
    await send(make(rows, null)); // missing road structures: unpacked fallback
    const reference = await build(tx, tx, lod);
    assert.ok(count(reference) > 0 && count(reference) < count(bare));
    await send(structuredClone(packed));
    assert.deepEqual(await build(tx, tx, lod), reference);
    await send(structuredClone(packed));
    assert.deepEqual(await build(tx, tx, lod), reference, 'worker restart');
    await build(tx + 10, tx + 10, lod);
    assert.deepEqual(await build(tx, tx, lod), reference, 'return from a different chunk');
    await send(empty);
    assert.deepEqual(await build(tx, tx, lod), bare, 'new world drops old clearings');
  }
}
// No candidate trunks means no access to even the first circle.
const unused = make();
Object.defineProperty(unused, 'packedTreeClear', { get() { assert.fail('scanned tree-free terrain'); } });
await send(unused);
assert.equal(count(await build(0, 0, 'near', 3)), 0);

// National landmark inventory, including a ski run in eastern Gangwon.
const { lat, lon, kx, kz } = SEOUL_ORIGIN;
const { circles } = JSON.parse(readFileSync(new URL('../public/data/landmark-tree-clear.json', import.meta.url)));
const all = circles.map(([la, lo, r, note]) => [(lo - lon) * kx, (lat - la) * kz, r * r, note]);
const full = make(all);
assert.equal(full.packedTreeClear.byteLength, 24 * all.length);
await send({ ...empty, treeClear: all });
const reference = await build(299, -16);
await send(structuredClone(full));
assert.deepEqual(await build(299, -16), reference);
await send(empty);
assert.ok(count(reference) < count(await build(299, -16)));
console.log('[PASS] Worker tree clearing parity across chunks, ski runs, sparse terrain and reinitialization');
