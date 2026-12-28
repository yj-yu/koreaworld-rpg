// A taller block overlaps only the east walls. Near moves them inward 5 cm.
// On the slope, stale heights at the original corners change the wall shader.
import assert from 'node:assert/strict';
import { BFLAG_GLASS, encodeChunk, encodeTerrainTile, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';

let msg, transfers;
globalThis.self = { postMessage(value, buffers) { msg = value; transfers = buffers; } };
await import('../src/chunk-worker.js');
await self.onmessage({ data: { type: 'init', tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });

// Ten metre grid with a two cell halo. Ground height is (x + 2z) / 10.
const heights = Array.from({ length: 105 * 105 }, (_, i) => i % 105 + 2 * Math.floor(i / 105) - 6);
const demBuf = encodeTerrainTile({ tx: 0, tz: 0, heights, cover: new Uint8Array(heights.length) });
const buffer = encodeChunk(0, 0, [
  { k: 3, h: 18, pts: [27,8, 48,8, 48,36, 27,36] },
  { k: 3, h: 12, pts: [10,11, 30,11, 30,21, 10,21] },
  { k: 3, h: 11, flags: BFLAG_GLASS, pts: [10,22, 30,22, 30,33, 10,33] },
], []);

for (const lod of ['near', 'mid']) {
  await self.onmessage({ data: { type: 'build', lod, buffer, demBuf } });
  assert.equal(msg.type, 'built', msg.message);
  const { wall, glass } = msg;
  const east = Math.fround(lod === 'near' ? 29.95 : 30);
  const ends = new Set();
  for (let i = 0; i < wall.pos.length; i += 3) {
    const [x, y, z] = wall.pos.subarray(i, i + 3);
    if (y > 3 || (z !== 11 && z !== 21) || Math.abs(wall.norm[i]) < .99) continue;
    assert.equal(x, wall.norm[i] > 0 ? east : 10);
    assert.ok(Math.abs(y - wall.detail[i / 3] - (x + 2 * z) / 10) < 1e-5);
    ends.add(x + ',' + z);
  }
  assert.equal(ends.size, 4);
  assert.ok(glass.pos.some((x, i) => i % 3 === 0 && x === east));
  assert.equal(glass.detail, null);
  for (const g of [wall, glass]) {
    assert.ok(g.idx instanceof Uint32Array);
    for (const a of [g.pos, g.norm, g.col, g.uv, g.idx]) {
      assert.equal(a.byteLength, a.buffer.byteLength);
      assert.ok(transfers.includes(a.buffer));
    }
  }
}
