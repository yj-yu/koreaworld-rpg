// Run one local road and building block through the real near worker.
// Keep its collisions separate from the ones installed by the manager so a
// correct facade cannot hide a stray building or a misplaced map pin.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Scene } from 'three';
import { chunkTerrainOffsets, ChunkCollider } from '../../src/streamer.js';
import { decodeChunk, decodeTerrainOverview } from '../../src/chunk-format.js';
import { WORKER_TABLES } from '../../src/worker-tables.js';
import '../../scripts/lib/world-static.mjs';

const worker = new URL('../../src/chunk-worker.js', import.meta.url);
const scope = { location: { href: worker.href } };
const root = new URL('../../public/', import.meta.url);
const read = path => readFileSync(new URL(path, root));
const json = path => JSON.parse(read(path + '.json'));
export const tile = name => new Uint8Array(read('chunks/' + name + '.bin')).buffer;

export async function landmarkBlock(tx, tz, bldgColors) {
  const key = tx + ',' + tz, suffix = tx + '_' + tz;
  const file = 'c_' + suffix, bytes = tile(file);
  const { buildings, roads } = decodeChunk(bytes);
  const manifest = json('chunks/manifest');
  const hash = createHash('sha256').update(new Uint8Array(bytes)).digest('hex');
  assert.equal(json('data/arch-map/index').chunks[file + '.bin'].chunkSha256, hash);
  assert.equal(read('data/arch-inst/' + suffix + '.bin').toString('hex', 16, 48), hash);
  assert.equal(manifest.chunks[key].maxH, Math.round(Math.max(...buildings.map(b => b.h))));
  const [demBuf, ...extraDemBufs] = chunkTerrainOffsets(tx, tz).map(([dx, dz]) =>
    tile('height_' + (Math.floor(tx / 2) + dx) + '_' + (Math.floor(tz / 2) + dz)));
  const previous = globalThis.self;
  let msg;
  try {
    scope.postMessage = message => { msg = message; };
    globalThis.self = scope;
    await import(worker.href);
    const send = data => scope.onmessage({ data });
    send({ type: 'init', bldgColors, tables: WORKER_TABLES, overview: decodeTerrainOverview(tile('terrain_overview')) });
    assert.equal(msg.type, 'ready');
    send({ type: 'build', key, buffer: bytes, lod: 'near', demBuf, extraDemBufs });
    assert.equal(msg.type, 'built', msg.message);
  } finally {
    globalThis.self = previous;
    delete scope.postMessage;
  }
  const coll = new ChunkCollider();
  coll.setChunk(key, msg.coll);
  coll.setRoad(key, msg.road);
  return { buildings, roads, manifest, coll, wall: msg.wall, det: msg.det, walls: msg.coll, world: json('data/world-static') };
}

export async function loadLandmarks(coll, match, heightAt) {
  const models = json('data/landmarks-meta');
  models.meta = models.meta.filter(match);
  const { fetch, document } = globalThis;
  globalThis.fetch = async () => Response.json(models);
  globalThis.document = { createElement: () => ({ getContext: () => ({
    fillRect() {}, createLinearGradient: () => ({ addColorStop() {} })
  }) }) };
  try {
    const { createLandmarkManager } = await import('../../src/landmarks/index.js');
    const lm = createLandmarkManager({ scene: new Scene(), coll, heightAt, nearScale: () => .6 });
    return { lm, models };
  } finally {
    globalThis.document = document;
    globalThis.fetch = fetch;
  }
}
