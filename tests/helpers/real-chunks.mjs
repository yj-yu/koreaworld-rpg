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
const defaultCacheDir = fileURLToPath(new URL('../../.cache/test-chunks/', import.meta.url));

// Only the station and Han bridge modules are part of the ordinary Near build. Message-supplied
// URLs bypass disk reuse below. Unknown dynamic dependencies must stay uncached.
export function chunkSourceKey(read = url => readFileSync(url, 'utf8')) {
  const hash = createHash('sha256');
  hash.update(`${process.version}/${process.platform}/${process.arch}`);
  hash.update(readFileSync(new URL(import.meta.url)));
  const seen = new Set();
  function visit(url) {
    if (seen.has(url.href)) return;
    seen.add(url.href);
    const source = read(url);
    const code = source.replace(/^\s*\/\/.*$/gm, ''); // prose may name import()
    let checked = code;
    if (url.href === workerUrl.href) {
      checked = code.replaceAll('import(/* @vite-ignore */ m.sm)', '')
        .replaceAll('import(/* @vite-ignore */ m.walls)', '')
        .replace('m.also?.map(u => fetch(u))', '') // a browser only asks early for tables of m.sm
        .replaceAll("import(/* @vite-ignore */ new URL('./station-spans.js', import.meta.url))", '')
        .replaceAll("import(/* @vite-ignore */ new URL('./survey-surface.js', import.meta.url))", '');
      visit(new URL('./station-spans.js', url));
      visit(new URL('./survey-surface.js', url));
    }
    if (/\b(?:import|fetch)\s*\(/.test(checked)) throw new Error(`Untracked dynamic dependency: ${url.pathname}`);
    hash.update(url.href).update('\0').update(source).update('\0');
    if (url.pathname.endsWith('.json')) return;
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
    if (cached?.key !== key) return null;
    for (const [index, height] of cached.heights) cached.chunk.coll[index].pts.h = height;
    return cached.chunk;
  } catch {
    return null;
  }
}

function writeCache(file, key, chunk) {
  const temp = `${file}.${randomUUID()}.tmp`;
  try {
    // V8 drops custom properties on typed arrays. The worker annotates
    // building polygons with their height for clearance checks.
    const heights = [];
    chunk.coll.forEach(({ pts }, index) => {
      if (pts && Object.hasOwn(pts, 'h')) heights.push([index, pts.h]);
    });
    writeFileSync(temp, serialize({ key, chunk, heights }));
    renameSync(temp, file);
  } catch {
    // A missing, full or concurrently updated cache must not affect the test.
    try { unlinkSync(temp); } catch { /* No temporary file to clean up. */ }
  }
}

// Cache the worker's Near output projection, not test assertions or placements.
export async function createRealChunkReader({ init, variant = 'props', cacheDir = defaultCacheDir } = {}) {
  const initialMessage = { type: 'init', tables: WORKER_TABLES, ...init };
  let revision = null;
  if (cacheDir && !initialMessage.sm && process.env.SEOUL_TEST_CHUNK_CACHE !== 'off') {
    try {
      const key = chunkSourceKey();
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
  function project() {
    assert.equal(message?.type, 'built', message?.message);
    for (const way of message.roadSegs) for (const surface of way.sidewalkSurfaces ?? []) {
      assert.equal(surface.buffer, message.road.pos.buffer, 'sidewalk uses the transferred road position buffer');
    }
    const projected = { roads: message.roadSegs, coll: message.coll };
    message = null;
    return projected;
  }

  // The Dobongsan tile imports the station canopy builder on demand. Wait
  // for that job while constructing the reader, before synchronous prop
  // scans can encounter it. Use the same mesh and buffer checks as below.
  const [sx, sz] = initialMessage.tables[17][6][0];
  const stationId = `${sx}_${sz}`;
  const station = readFileSync(new URL(`c_${stationId}.bin`, chunksUrl));
  message = null;
  await scope.onmessage({ data: { type: 'build', lod: 'near', buffer: Uint8Array.from(station).buffer } });
  chunks.set(stationId, project());

  const stats = { hits: 0, builds: 0, memory: 0 };
  const read = (tx, tz, terrain) => {
    const id = `${tx}_${tz}`;
    // Only the prop readers repeat a coordinate with the same request in-process.
    if (!terrain && chunks.has(id)) { stats.memory++; return chunks.get(id); }
    let bytes;
    try {
      bytes = readFileSync(new URL(`c_${id}.bin`, chunksUrl));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      chunks.set(id, null);
      return null;
    }

    const cacheFile = revision && path.join(cacheDir, `${variant}-${id}.bin`);
    const key = revision && !terrain?.walls && createHash('sha256').update(revision)
      .update(terrain ? serialize(terrain) : 'no-terrain').update(bytes).digest('hex');
    let chunk = key ? readCache(cacheFile, key) : null;
    if (chunk) stats.hits++;
    else {
      stats.builds++;
      message = null;
      const buffer = bytes.byteLength === bytes.buffer.byteLength
        ? bytes.buffer : bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
      scope.onmessage({ data: { type: 'build', buffer, lod: 'near', ...terrain } });
      chunk = project();
      if (key) writeCache(cacheFile, key, chunk);
    }
    if (!terrain) chunks.set(id, chunk);
    return chunk;
  };
  if (process.env.SEOUL_TEST_CHUNK_STATS === '1') {
    process.once('exit', () => console.log('[chunks]', variant, stats));
  }
  return Object.assign(read, { stats });
}
