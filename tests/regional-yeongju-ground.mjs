// Use the game's terrain provider without a network. Walkway, houses,
// courts and both sides of the brook must land at their own model origin.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeTerrainTile } from '../src/chunk-decode.js';
import { sampleTri } from '../src/streamer.js';
import { decodeDemPatches, patchHeight } from '../src/dem-patches.js';
import { sorter } from '../scripts/app-files.mjs';
import { openMap } from '../tools/pc/world/terrain.mjs';
import { landmarks, placements } from '../tools/pc/world/landmarks.mjs';

const root = new URL('../public/', import.meta.url);
const file = 'data/yeongju-ground.bin', bytes = readFileSync(new URL(file, root));
const patches = decodeDemPatches(Uint8Array.from(bytes).buffer);
assert.equal(patches.length, 4);
assert.ok(bytes.length < 120000);
assert.equal(sorter(fileURLToPath(root))(file), 'gyeongsang');
const ids = ['yeongju-station-link', 'folk-yeongju-museom-houses', 'yeongju-sosuseowon-yard',
  'yeongju-sosu-museum', 'yeongju-seonbichon-outer', 'yeongju-seonbichon-okgye', 'yeongju-buseoksa-halls'];
const rows = ids.map(id => landmarks.find(row => row.id === id));
for (const row of rows) assert.equal(patchHeight(patches, row.x, row.z)?.[1], 1, row.id);

let reads = 0, torn = false;
async function open() {
  const map = await openMap(), local = globalThis.fetch;
  globalThis.fetch = async url => {
    if (url === file) {
      reads++;
      if (torn) return new Response(bytes.subarray(0, -1));
    }
    return local(url);
  };
  return map;
}
const height = (t, x, z) => sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);
const load = async (map, tx, tz, fast) => decodeTerrainTile(await map.korea.buildTerrain(tx, tz, undefined, fast), true);
const map = await open();
try {
  await load(map, 145, 85, true);
  assert.equal(reads, 0, 'no download on the way to Yeongju');
  for (const fast of [true, false]) {
    const tiles = new Map();
    const tile = (tx, tz) => {
      const k = tx + ',' + tz;
      if (!tiles.has(k)) tiles.set(k, load(map, tx, tz, fast));
      return tiles.get(k);
    };
    for (const {id, x, y, z, tile: pair} of rows) {
      const h = height(await tile(...pair), x, z);
      assert.ok(Math.abs(h - y) < .1, id + ' ' + h + ' at ' + y);
    }
    // Compare vertices directly. The interpolator clamps a point on the
    // outermost row to the last cell's interior for its four samples.
    const north = await tile(141, 70), south = await tile(141, 71);
    const at = (t, x, z) => (z - t.z0) / t.cell * t.n + (x - t.x0) / t.cell;
    for (let z = 70980; z <= 71020; z += 10) for (let x = 141300; x <= 141630; x += 10) {
      const a = at(north, x, z), b = at(south, x, z);
      assert.equal(north.heights[a], south.heights[b], 'Sosu edge ' + [x, z]);
      assert.equal(north.cover[a], south.cover[b], 'Sosu cover ' + [x, z]);
    }
  }
  const meshes = new Map();
  for (const {id, y, tile: pair} of rows) {
    const key = pair.join(',');
    if (!meshes.has(key)) meshes.set(key, placements(...pair, await map.mesh(...pair)));
    const placed = meshes.get(key).find(p => p.id === id);
    assert.equal(placed.datum, 'terrain');
    assert.ok(Math.abs(placed.location[2] / 100 - y) < .1, 'PC ' + id);
  }
  assert.equal(reads, 1, 'fast, detailed and adjacent tiles share the same file');
} finally { map.restore(); }

// A partial region pack must neither install a partial grid nor prevent
// recovery once the player has finished downloading the region.
const retry = await open(), clock = performance.now;
try {
  torn = true;
  const {tile, x, y, z} = rows[0];
  const coarse = await load(retry, ...tile, false);
  assert.ok(Number.isFinite(height(coarse, x, z)));
  assert.ok(retry.korea.demMissed(...tile) && retry.korea.demWait(...tile));
  torn = false;
  performance.now = () => clock.call(performance) + 4000;
  assert.equal(retry.korea.demWait(...tile), false);
  const recovered = await load(retry, ...tile, false);
  assert.ok(Math.abs(height(recovered, x, z) - y) < .1);
  assert.equal(retry.korea.demMissed(...tile), false);
  assert.equal(reads, 3);
} finally {
  performance.now = clock;
  retry.restore();
}
console.log('[PASS] Yeongju offline terrain, seven model origins, shared stream edge and retry');
