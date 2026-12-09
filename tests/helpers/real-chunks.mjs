import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deserialize, serialize } from 'node:v8';
import { parseAst } from 'rolldown/parseAst';
import { WORKER_TABLES } from '../../src/worker-tables.js';

const workerUrl = new URL('../../src/chunk-worker.js', import.meta.url);
const chunksUrl = new URL('../../public/chunks/', import.meta.url);
const cacheDir = fileURLToPath(new URL('../../.cache/test-chunks/', import.meta.url));

function sourceKey() {
  const hash = createHash('sha256');
  hash.update(`${process.version}/${process.platform}/${process.arch}`);
  hash.update(readFileSync(new URL(import.meta.url)));
  const seen = new Set();
  function visit(url) {
    if (seen.has(url.href)) return;
    seen.add(url.href);
    const source = readFileSync(url, 'utf8');
    if (/\b(?:import|fetch)\s*\(/.test(source)) throw new Error(`Untracked dynamic dependency: ${url.pathname}`);
    hash.update(url.href).update('\0').update(source).update('\0');
    for (const { source: dep } of parseAst(source).body) {
      if (!dep) continue;
      if (!dep.value.startsWith('.')) throw new Error(`Untracked worker dependency: ${dep.value}`);
      visit(new URL(dep.value, url));
    }
  }
  visit(workerUrl);
  visit(new URL('../../src/worker-tables.js', import.meta.url));
  return hash.digest('hex');
}

function readCache(file, key) {
  try {
    const cached = deserialize(readFileSync(file));
    return cached?.key === key ? cached.chunk : null;
  } catch {
    return null;
  }
}

function writeCache(file, key, chunk) {
  const temp = `${file}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temp, serialize({ key, chunk }));
    renameSync(temp, file);
  } catch {
    // A missing, full or concurrently updated cache must not affect the test.
    try { unlinkSync(temp); } catch { /* No temporary file to clean up. */ }
  }
}

// Cache the worker's Near output projection, not test assertions or placements.
export async function createRealChunkReader({ init, variant = 'props' } = {}) {
  const initialMessage = { type: 'init', tables: WORKER_TABLES, ...init };
  let revision = null;
  if (process.env.SEOUL_TEST_CHUNK_CACHE !== 'off') {
    try {
      const key = sourceKey();
      mkdirSync(cacheDir, { recursive: true });
      revision = createHash('sha256').update(key).update(serialize(initialMessage)).digest('hex');
    } catch { /* Fall back to the real worker if a dependency or the cache is unavailable. */ }
  }

  let message;
  const scope = { postMessage: result => { message = result; }, location: { href: workerUrl.href } };
  globalThis.self = scope;
  await import(workerUrl.href);
  scope.onmessage({ data: initialMessage });
  assert.equal(message?.type, 'ready');

  const chunks = new Map();
  return (tx, tz, terrain) => {
    const id = `${tx}_${tz}`;
    // Only the prop readers repeat a coordinate with the same request in-process.
    if (!terrain && chunks.has(id)) return chunks.get(id);
    let bytes;
    try {
      bytes = readFileSync(new URL(`c_${id}.bin`, chunksUrl));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      chunks.set(id, null);
      return null;
    }

    const cacheFile = path.join(cacheDir, `${variant}-${id}.bin`);
    const key = revision && createHash('sha256').update(revision)
      .update(terrain ? serialize(terrain) : 'no-terrain').update(bytes).digest('hex');
    let chunk = key ? readCache(cacheFile, key) : null;
    if (!chunk) {
      message = null;
      const buffer = bytes.byteLength === bytes.buffer.byteLength
        ? bytes.buffer : bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
      scope.onmessage({ data: { type: 'build', buffer, lod: 'near', ...terrain } });
      assert.equal(message?.type, 'built', message?.message);
      for (const way of message.roadSegs) for (const surface of way.sidewalkSurfaces ?? []) {
        assert.equal(surface.buffer, message.road.pos.buffer, 'sidewalk uses the transferred road position buffer');
      }
      chunk = { roads: message.roadSegs, coll: message.coll };
      message = null;
      if (key) writeCache(cacheFile, key, chunk);
    }
    if (!terrain) chunks.set(id, chunk);
    return chunk;
  };
}
