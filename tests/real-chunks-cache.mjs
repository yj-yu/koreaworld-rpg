import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chunkSourceKey, createRealChunkReader } from './helpers/real-chunks.mjs';

// The worker binds globalThis.self when imported. Use a fresh process for
// each read, just like the independent tests that share these projections.
if (process.argv[2] === '--read') {
  const [cacheDir, options] = process.argv.slice(3);
  const { init, terrain } = JSON.parse(options);
  const read = await createRealChunkReader({ cacheDir, init });
  const tile = read(0, 0, terrain);
  assert.ok(tile.roads.length && tile.coll.length);
  const hash = createHash('sha256').update(JSON.stringify(tile)).digest('hex');
  console.log(JSON.stringify({ hash, ...read.stats }));
  process.exit(0);
}

const key = chunkSourceKey();
const revise = (name, edit) => chunkSourceKey(url =>
  readFileSync(url, 'utf8') + (url.pathname.endsWith('/' + name) ? edit : ''));
assert.notEqual(key, revise('station-spans.js', '\n// revised canopy'));
assert.notEqual(key, revise('worker-tables.js', '\n// revised tables'));
assert.throws(() => revise('chunk-worker.js', '\nimport(unknown)'), /Untracked dynamic/);
assert.throws(() => revise('station-spans.js', '\nfetch(url)'), /Untracked dynamic/);

const cacheDir = mkdtempSync(join(tmpdir(), 'koop-test-chunks-'));
function sample(options = {}, cache = 'on') {
  return JSON.parse(execFileSync(process.execPath, [process.argv[1], '--read', cacheDir, JSON.stringify(options)], {
    encoding: 'utf8', env: { ...process.env, SEOUL_TEST_CHUNK_CACHE: cache, SEOUL_TEST_CHUNK_STATS: '0' },
  }));
}
try {
  const {hash} = sample({}, 'off');
  assert.deepEqual(sample(), { hash, builds: 1, hits: 0, memory: 0 });
  assert.deepEqual(sample(), { hash, builds: 0, hits: 1, memory: 0 });
  assert.equal(sample({ terrain: {} }).builds, 1, 'terrain input invalidates a plain tile');
  assert.equal(sample({ terrain: {}, init: {treeClear: []} }).builds, 1, 'different worker settings must rebuild');
  writeFileSync(join(cacheDir, 'props-0_0.bin'), 'truncated');
  assert.deepEqual(sample(), { hash, builds: 1, hits: 0, memory: 0 });
} finally {
  rmSync(cacheDir, { recursive: true, force: true });
}
console.log('[PASS] Near chunk cache parity, dependency changes, inputs and corrupt cache recovery');
