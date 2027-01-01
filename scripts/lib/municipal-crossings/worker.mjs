// Bake-time terrain fixture shared by the selector and its packed-tile test.
// Preserve the real roads but isolate paint from changing terrain heights.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { encodeChunk, encodeTerrainTile, decodeTerrainOverview, ROOF_PALETTE } from '../../../src/chunk-format.js';
import { WORKER_TABLES } from '../../../src/worker-tables.js';
import { decodeRoadStructures } from '../../../public/lib/road-structures.js';
import { slotRange, slotRoads, packOf } from '../../../public/structs/footways/slot.js';
const read = path => readFileSync(new URL('../../../public/' + path, import.meta.url));
const ab = path => Uint8Array.from(read(path)).buffer;
const manifest = JSON.parse(read('chunks/manifest.json'));

let answer;
globalThis.self = { postMessage(value) { answer = value; } };
globalThis.postMessage = self.postMessage;
await import('../../../src/chunk-worker.js');
await self.onmessage({ data: {
  type: 'init', grid: manifest.grid, hanBridges: [], roofPalette: ROOF_PALETTE,
  overview: decodeTerrainOverview(ab(manifest.terrain.overview)),
  structs: decodeRoadStructures(ab('data/road-structures.bin')), tables: WORKER_TABLES,
  sm: new URL('../../../public/structs/road-structs.js', import.meta.url).href,
} });
assert.equal(answer.type, 'ready');

export function crossingWorker(tx, tz) {
  const key = tx + ',' + tz, pack = packOf(tx, tz);
  const raw = inflateRawSync(read('korea/r_' + pack + '.bin'));
  const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const roads = slotRoads(dv, ...slotRange(dv, tx, tz), tx, tz).map(({ c, w, flags, P }) => ({ c, w, flags, pts: P.flat() }));
  const buffer = encodeChunk(tx, tz, [], roads);
  const demBuf = encodeTerrainTile({
    tx: tx >> 1, tz: tz >> 1, heights: new Float32Array(105 * 105).fill(3), cover: new Uint8Array(105 * 105).fill(5)
  });
  return async xw => {
    await self.onmessage({ data: { type: 'build', id: 1, key, lod: 'near', low: true, buffer, demBuf, xw: Float32Array.from(xw) } });
    assert.equal(answer.type, 'built', answer.message);
    return answer;
  };
}
