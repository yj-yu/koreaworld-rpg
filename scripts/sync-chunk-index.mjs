// Refresh counts after a tile refit, without touching any geometry. The
// archive hashes guard against indexing a partially written set of tiles.
// node scripts/sync-chunk-index.mjs [--write]
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { CHUNK_MAGIC, CHUNK_VERSION, chunkCoords, chunkKey } from '../src/chunk-format.js';

const root = new URL('../public/chunks/', import.meta.url);
const index = new URL('manifest.json', root);
const original = fs.readFileSync(index, 'utf8');
const doc = JSON.parse(original);
const { chunks } = JSON.parse(fs.readFileSync(new URL('../data/arch-map/index.json', root)));
const spawn = doc.places.find(p => p.name === '서울대입구');
const [x, z] = chunkCoords(spawn.x, spawn.z);
let chunkCount = 0, buildings = 0, roads = 0, signs = 0, signChunks = 0, totalChunkBytes = 0, initial3x3Bytes = 0;
let corrected = 0;
for (const [key, t] of Object.entries(doc.chunks)) {
  const suffix = t.tx + '_' + t.tz;
  assert.equal(key, chunkKey(t.tx, t.tz));
  assert.equal(t.file, 'c_' + suffix + '.bin');
  const data = fs.readFileSync(new URL(t.file, root));
  assert.equal(data.readUInt32LE(0), CHUNK_MAGIC, key);
  assert.equal(data.readUInt16LE(4), CHUNK_VERSION, key);
  assert.equal(data.readInt16LE(6), t.tx, key);
  assert.equal(data.readInt16LE(8), t.tz, key);
  assert.equal(createHash('sha256').update(data).digest('hex'), chunks[t.file].chunkSha256, key);
  const before = JSON.stringify(t);
  t.bytes = data.length;
  t.b = data.readUInt16LE(10);
  t.r = data.readUInt16LE(12);
  assert.equal(t.b, chunks[t.file].count);
  if (t.sFile) {
    assert.equal(t.sFile, 's_' + suffix + '.json');
    const records = JSON.parse(fs.readFileSync(new URL(t.sFile, root)));
    assert.ok(Array.isArray(records), key);
    t.s = records.length;
    signChunks++;
    signs += t.s;
  } else assert.ok(!t.s, key);
  if (JSON.stringify(t) !== before) corrected++;
  chunkCount++;
  buildings += t.b;
  roads += t.r;
  totalChunkBytes += t.bytes;
  if (Math.abs(t.tx - x) <= 1 && Math.abs(t.tz - z) <= 1) initial3x3Bytes += t.bytes;
}
assert.equal(chunkCount, Object.keys(chunks).length);
const initialBootBytes = initial3x3Bytes + doc.stats.initialTerrainBytes + doc.hlod.bytes;
Object.assign(doc.stats, { chunkCount, buildings, roads, signs, signChunks, totalChunkBytes, initial3x3Bytes, initialBootBytes });
const updated = JSON.stringify(doc);
if (updated !== original) {
  assert.ok(process.argv.includes('--write'), 'Run node scripts/sync-chunk-index.mjs --write');
  assert.equal(fs.readFileSync(index, 'utf8'), original);
  fs.writeFileSync(index, updated);
}
console.log({ corrected, chunkCount, buildings, roads, signs, signChunks, totalChunkBytes, initial3x3Bytes });
