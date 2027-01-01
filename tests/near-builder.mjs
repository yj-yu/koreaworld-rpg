// Exercise the same in-process worker as the street, bike and yard bakers.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../scripts/lib/world-static.mjs';
import { decodeTerrainOverview, chunkKey } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { nearBuilder } from '../scripts/lib/near-builder.mjs';

const bytes = path => Uint8Array.from(readFileSync(new URL('../public/' + path, import.meta.url))).buffer;
const man = JSON.parse(new TextDecoder().decode(bytes('chunks/manifest.json')));
const near = await nearBuilder(man.grid, decodeTerrainOverview(bytes(man.terrain.overview)));
const [x, z] = WORKER_TABLES[17][6][0]; // Dobongsan, lazy station canopy
const read = tx => {
  const k = chunkKey(tx, z);
  const dem = man.terrain.template.replace('{tx}', tx >> 1).replace('{tz}', z >> 1);
  return near(k, bytes('chunks/' + man.chunks[k].file), bytes(dem));
};

const west = await read(x - 1);
const [station, east, again] = await Promise.all([read(x), read(x + 1), read(x)]);
const ordered = [west, station, east, again];
assert.equal(new Set(ordered.map(q => q.id)).size, ordered.length);
for (const [i, tx] of [x - 1, x, x + 1, x].entries()) {
  const tile = ordered[i];
  assert.equal(tile.key, chunkKey(tx, z));
  assert.ok(tile.coll.length && tile.roadSegs.length);
  // A stale reply can still carry real roads, but from another half-km cell.
  const own = tile.roadSegs.some(r => r.pts?.some(([a, b]) =>
    Math.floor(a / 500) === tx && Math.floor(b / 500) === z));
  assert.ok(own, tile.key);
}
assert.deepEqual(again.coll, station.coll);
assert.deepEqual(again.roadSegs, station.roadSegs);
assert.notDeepEqual(station.roadSegs, west.roadSegs);
assert.notDeepEqual(station.roadSegs, east.roadSegs);
await assert.rejects(near('bad', new ArrayBuffer(0)), /Near worker bad/);
assert.deepEqual((await read(x)).coll, station.coll);
console.log('[PASS] Dobongsan station and both neighbours, duplicate requests and recovery after a bad chunk');
