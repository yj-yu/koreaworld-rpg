// Actual road cells on flat terrain. Build the worker twice, with and
// without the directory row, and compare the road mesh and walkable ways.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { encodeChunk, encodeTerrainTile, decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { decodeRoadStructures } from '../public/lib/road-structures.js';
import { slotRange, slotRoads, packOf } from '../public/structs/footways/slot.js';
import { axis } from '../public/structs/overpasses/axis.js';
import { crossings, crossingAt } from '../public/structs/overpasses/directory.js';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
const ab = path => Uint8Array.from(read(path)).buffer;
const manifest = JSON.parse(read('chunks/manifest.json'));
const { overpasses } = JSON.parse(read('data/regional-footways/index.json'));
const positions = crossings(overpasses);
assert.ok(positions && positions.byteLength <= 4096);

let answer;
globalThis.self = { postMessage(value) { answer = value; } };
globalThis.postMessage = self.postMessage;
await import('../src/chunk-worker.js');
await self.onmessage({ data: {
  type: 'init', grid: manifest.grid, hanBridges: [], roofPalette: ROOF_PALETTE,
  overview: decodeTerrainOverview(ab(manifest.terrain.overview)),
  structs: decodeRoadStructures(ab('data/road-structures.bin')), tables: WORKER_TABLES,
  sm: new URL('../public/structs/road-structs.js', import.meta.url).href,
} });
assert.equal(answer.type, 'ready');
const triangles = [], bytes = [];
const size = mesh => Object.values(mesh).reduce((n, v) => n + (v?.byteLength || 0), 0);
for (const row of overpasses) {
  const [tx, tz] = row, key = tx + ',' + tz, { half, at } = axis(row);
  const raw = inflateRawSync(read('korea/r_' + packOf(tx, tz) + '.bin'));
  const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const roads = slotRoads(dv, ...slotRange(dv, tx, tz), tx, tz).map(({ c, w, flags, P }) => ({ c, w, flags, pts: P.flat() }));
  const buffer = encodeChunk(tx, tz, [], roads);
  const demBuf = encodeTerrainTile({
    tx: tx >> 1, tz: tz >> 1, heights: new Float32Array(105 * 105).fill(3), cover: new Uint8Array(105 * 105).fill(5)
  });
  const run = async crossing => {
    await self.onmessage({ data: { type: 'build', id: 1, key, lod: 'near', low: true, buffer, demBuf, crossing } });
    assert.equal(answer.type, 'built', answer.message);
    return answer;
  };
  const before = await run(undefined);
  const after = await run({ overpass: crossingAt(positions, tx, tz) });
  const near = ([x, z], [a, b]) => Math.hypot(x - a, z - b) < .03;
  const paths = after.roadSegs.filter(r => r.bridge && r.c === 7 &&
    (near(r.pts[0], at(-half)) || near(r.pts[0], at(half))));
  assert.equal(paths.length, 3, 'a deck with both stair connections at ' + key);
  assert.ok(paths.every(r => r.ys.every(Number.isFinite)));
  const deck = paths.find(r => near(r.pts[0], at(-half)) && near(r.pts.at(-1), at(half)));
  assert.ok(deck && deck.ys.every(y => y > 8.9));
  for (const path of paths) if (path !== deck) {
    assert.ok(Math.abs(path.ys[0] - deck.ys[0]) < .01 && Math.abs(path.ys.at(-1) - 3) < .01);
  }
  triangles.push((after.road.idx.length - before.road.idx.length) / 3);
  bytes.push(size(after.road) - size(before.road));
}
assert.ok(Math.max(...triangles) <= 5000 && Math.max(...bytes) < 450000);
console.log('[PASS] overpass worker', overpasses.length, 'cells, max', Math.max(...triangles), 'triangles,', Math.max(...bytes), 'bytes');
