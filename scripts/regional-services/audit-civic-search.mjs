// Run with node scripts/regional-services/audit-civic-search.mjs.
// Use the same town anchors as audit-village-search. Measure real loader
// misses in town-file order, not network latency or compressed transfer size.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { civicKinds, civicSearch } from '../../public/app-ext/search-civic.js';
import { held } from '../../public/lib/civic-kr.js';
import { TILE } from '../../public/lib/civic-kr-core.js';

const root = new URL('../../public/', import.meta.url);
const directory = new URL('data/civic-kr/', root);
const json = path => JSON.parse(readFileSync(new URL(path, root)));
const manifest = json('chunks/manifest.json');
const { towns } = json('data/country/towns.json');
const index = json('data/civic-kr/index.json');
const queries = ['주민센터', '시청', '경찰', '소방서', '보건소'];
const signal = new AbortController().signal;
const seoul = (x, z) => manifest.chunks[Math.floor(x / manifest.chunkSize) + ',' + Math.floor(z / manifest.chunkSize)];
const radius = 5000, limit = 14;
assert.equal(index.tile, TILE);
assert.ok(radius * 2 < TILE);

// Derive reference points from every raw tile. Do not use the coverage
// bitmap, loader or its neighbourhood pruning to derive expected matches.
const points = new Map(index.kinds.map(kind => [kind, []]));
for (const key of Object.keys(index.tiles)) {
  const [gx, gz] = key.split('_').map(Number);
  const raw = json('data/civic-kr/t_' + key + '.json');
  for (const [kind, coords] of Object.entries(raw)) {
    for (let i = 0; i < coords.length; i += 2) {
      const x = gx * TILE + coords[i], z = gz * TILE + coords[i + 1];
      if (!seoul(x, z)) points.get(kind).push({ x, z });
    }
  }
}

function reference(pool, x, z) {
  const distances = [];
  if (!seoul(x, z)) for (const p of pool) {
    const dx = p.x - x, dz = p.z - z;
    if (Math.abs(dx) > radius || Math.abs(dz) > radius) continue;
    const d = dx * dx + dz * dz;
    if (d <= radius * radius) distances.push(d);
  }
  return distances.sort((a, b) => a - b);
}

const original = globalThis.fetch;
const covered = new Set(), files = new Set(), stats = [];
let bytes = 0, reads = 0, coverage = 0, maxTiles = 0, maxBytes = 0, maxHeld = 0;
function response(url) {
  const path = new URL(url);
  assert.ok(path.href.startsWith(directory.href), path.href);
  const file = path.href.slice(directory.href.length);
  assert.ok(!files.has(file), 'duplicate read in one query: ' + file);
  files.add(file);
  const buffer = readFileSync(path);
  if (file === 'coverage.bin') {
    coverage++;
    assert.ok(buffer.length <= 4096);
  } else {
    assert.match(file, /^t_-?\d+_-?\d+\.json$/);
    assert.ok(buffer.length < 12000);
  }
  reads++;
  bytes += buffer.length;
  return new Response(buffer);
}
// A missing tile is normally a recoverable error in the game. Tests must
// surface failed assertions even when the loader handles network failures.
let failure;
globalThis.fetch = async url => {
  try { return response(url); }
  catch (error) { failure = error; throw error; }
};

try {
  for (const query of queries) {
    const kinds = civicKinds(query);
    assert.ok(kinds.length, 'unsupported query: ' + query);
    const pool = kinds.flatMap(kind => points.get(kind));
    const places = new Set(pool.map(p => p.x + ',' + p.z));
    const startReads = reads, startBytes = bytes;
    let anchors = 0, candidates = 0, displayed = 0, capped = 0;
    for (const [i, [town, x, z]] of towns.entries()) {
      files.clear();
      const before = bytes;
      const result = await civicSearch(query, { x, z }, manifest, signal);
      if (failure) throw failure;
      const expected = reference(pool, x, z);
      const distances = result.map(([, , type, px, pz]) => {
        assert.equal(type, 'p');
        assert.ok(places.has(px + ',' + pz), query + ' returned a point from another category');
        return (px - x) ** 2 + (pz - z) ** 2;
      });
      assert.deepEqual(distances, expected.slice(0, limit), query + ' ' + town);
      if (result.length) { covered.add(i); anchors++; }
      candidates += expected.length;
      displayed += result.length;
      if (expected.length > limit) capped++;
      maxTiles = Math.max(maxTiles, files.size - Number(files.has('coverage.bin')));
      maxBytes = Math.max(maxBytes, bytes - before);
      maxHeld = Math.max(maxHeld, held().length);
    }
    stats.push({ query, points: pool.length, anchors, candidates, displayed, capped,
      reads: reads - startReads, bytes: bytes - startBytes });
  }
  assert.equal(coverage, 1);
  assert.ok(maxTiles <= 4 && maxHeld <= 9);
  assert.ok(maxBytes <= 4096 + 4 * 12000);
  console.table(stats);
  console.log({ anchors: towns.length, covered: covered.size, queries: towns.length * queries.length,
    reads, bytes, coverage, maxTiles, maxBytes, maxHeld });
} finally {
  globalThis.fetch = original;
}
