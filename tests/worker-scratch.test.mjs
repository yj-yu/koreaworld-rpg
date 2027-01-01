// Empty regional tiles and road-only chunks should not allocate buffers
// for all five kinds of geometry. Count actual constructor requests.
import assert from 'node:assert/strict';
import { encodeChunk, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';

let result, transfers;
globalThis.self = { postMessage(msg, buffers) { result = msg; transfers = buffers; } };
await import('../src/chunk-worker.js');
await self.onmessage({ data: { type: 'init', tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });

async function build(rows) {
  const roads = Array.from({ length: rows }, (_, i) => {
    const z = 280000 + 10 + i * 25;
    return { c: 4, w: 3, pts: [40010, z, rows === 1 ? 40030 : 40490, z] };
  });
  const buffer = encodeChunk(80, 560, [], roads);
  const original = { Float32Array, Uint32Array };
  let bytes = 0;
  try {
    for (const [key, Type] of Object.entries(original)) {
      globalThis[key] = new Proxy(Type, {
        construct(target, args) {
          const out = new target(...args);
          if (typeof args[0] === 'number') bytes += out.byteLength;
          return out;
        },
      });
    }
    await self.onmessage({ data: { type: 'build', lod: 'near', buffer } });
  } finally {
    Object.assign(globalThis, original);
  }
  assert.equal(result.type, 'built', result.message);
  for (const key of ['wall', 'glass', 'shop']) assert.equal(result[key], null);
  return bytes;
}

const empty = await build(0);
assert.equal(result.road, null);
assert.ok(empty < 4096, 'unused batches should not allocate typed geometry');
const single = await build(1);
assert.ok(single < 70 * 1024, 'one short road needs only its own scratch space');
assert.ok(result.road.pos.length > 0);
const prefix = result.road.pos.slice();
await build(16);
const road = result.road;
assert.ok(road.pos.length > 3072 && road.idx.length > 6144, 'grow both vertices and indices');
assert.equal(road.norm.length, road.pos.length);
assert.equal(road.col.length, road.pos.length);
assert.equal(road.uv.length, road.pos.length / 3 * 2);
assert.equal(road.detail.length, road.pos.length / 3);
assert(road.idx instanceof Uint32Array);
assert(road.idx.every(i => i < road.pos.length / 3));
const buffers = [road.pos, road.norm, road.col, road.uv, road.idx, road.detail].map(a => a.buffer);
assert.equal(new Set(buffers).size, buffers.length);
assert(buffers.every(b => transfers.includes(b)));
await build(1);
assert.deepEqual(result.road.pos, prefix, 'no leftover vertex data after a dense tile');
assert.ok(await build(0) < 4096);
console.log('[PASS] Worker scratch allocations, sparse and dense road transfers');
