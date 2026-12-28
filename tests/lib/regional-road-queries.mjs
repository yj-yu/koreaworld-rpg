// The street layout checks the road signature of nine neighbouring chunks
// inside a frame budget. Giving each chunk all roads from all cities can
// exhaust the budget before the next job even begins. Query the same
// worker-built sections as the live streamer, also at negative coordinates.
import assert from 'node:assert/strict';
import { CHUNK_SIZE, chunkKey } from '../../src/chunk-format.js';
import { createRoadQueries } from '../../src/streamer.js';

export function regionalRoadQueries(built) {
  const loaded = new Map();
  for (const { tx, tz, roads } of built.values()) {
    loaded.set(chunkKey(tx, tz), { lod: 'near', rs: roads });
  }
  assert.equal(loaded.size, built.size);
  const queries = createRoadQueries(loaded);
  for (const { tx, tz, roads } of built.values()) {
    const x = (tx + .5) * CHUNK_SIZE, z = (tz + .5) * CHUNK_SIZE;
    assert.equal(queries.roadsOfChunk(tx, tz), roads);
    assert.deepEqual([...queries.roadWaysAround(x, z, 1)], roads);
  }
  return queries;
}
