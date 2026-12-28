// A lower density scatter must not introduce trees which disappear on
// approach. Replay the same terrain and buildings at both worker distances.
import assert from 'node:assert/strict';
import { decodeChunk, decodeTerrainTile } from '../src/chunk-format.js';
import { localWorker } from '../tools/pc/world/local-worker.mjs';
import { manifest, openMap } from '../tools/pc/world/terrain.mjs';

function trees(chunk) {
  const rows = [];
  for (const key of ['trees0Mats', 'trees1Mats']) {
    const m = chunk[key];
    if (!m) continue;
    assert.equal(m.length % 16, 0);
    for (let i = 0; i < m.length; i += 16) rows.push([...m.subarray(i, i + 16), key]);
  }
  return rows;
}

const map = await openMap();
try {
  const build = await localWorker(manifest);
  let id = 0, checked = 0;
  for (const [x, z] of [
    [-3, -6], [3, 5], [5, 4], // wooded roads and paths
    [11, -13], [-1, -10],     // lakeshore and building footprints
    [-2, -2], [5, -12], [-11, 25], // rows of projecting balconies
  ]) {
    async function load(lod, instanced = false) {
      const data = await map.cell(x, z, lod);
      if (instanced) {
        const count = decodeChunk(data.buffer).buildings.length;
        data.arch = new Uint8Array(Math.ceil(count / 8)).fill(255);
      }
      const chunk = await build({ type: 'build', id: ++id, ...data, lod }, 'built');
      map.clearTrees(chunk);
      return chunk;
    }
    const near = await load('near'), mid = await load('mid');
    assert.ok(near.coll?.length && near.roadSegs?.length, `Empty reference at ${x},${z}`);
    // The worker's spatial indices are private. The cheaper tile must
    // still skip collision and detailed road transfers to the renderer.
    assert.equal(mid.coll, null);
    assert.equal(mid.roadSegs, null);
    // Include the worker slot in the match. A deciduous tree turning
    // into a pine on approach would pass a position-only comparison.
    assert.ok(mid.trees1Mats?.length, 'Missing broadleaf canopy');
    const close = new Set(trees(near).map(m => m.join(',')));
    const far = trees(mid);
    assert.ok(far.length > 20 && far.length < close.size, `Tree density at ${x},${z}`);
    // Offer every building to the optional archetype renderer. Its
    // early return must preserve the footprint and balcony exclusions.
    const batch = await load('mid', true);
    assert.ok(batch.archRoof?.length, 'Exercise instanced replacements');
    assert.deepEqual(batch.trees0Mats, mid.trees0Mats, `Instanced trees at ${x},${z}`);
    assert.deepEqual(batch.trees1Mats, mid.trees1Mats, 'Instanced broadleaf canopy');
    for (const m of far) {
      assert.ok(close.has(m.join(',')), `Mid-only tree in ${x},${z} at ${m[12]},${m[14]}`);
      checked++;
    }
  }
  // Forest edges where the worker's 7 m jitter crosses from a wooded
  // sample onto cultivated land (ESA WorldCover), in both detail levels.
  for (const [town, tx, tz] of [
    ['Pyeongchang', 124, 21], ['Yeongju', 141, 80], ['Hamyang', 66, 225],
    ['Goesan', 71, 85], ['Yeoju', 56, 34], ['Jeju', -64, 468],
  ]) {
    const ground = decodeTerrainTile(await map.ground(tx, tz));
    assert.ok(ground.cover.includes(11) && ground.cover.includes(1), town);
    for (const lod of ['near', 'mid']) {
      const data = await map.cell(tx * 2, tz * 2, lod);
      const chunk = await build({ type: 'build', id: ++id, ...data, lod }, 'built');
      map.clearTrees(chunk);
      const rows = trees(chunk);
      let forest = 0;
      for (const m of rows) {
        const i = Math.round((m[12] - ground.x0) / ground.cell);
        const j = Math.round((m[14] - ground.z0) / ground.cell);
        const c = ground.cover[j * ground.n + i];
        if (c === 1) forest++;
        assert.ok(![3, 4, 8, 9, 11, 13, 14, 33].includes(c) && !(c >= 16 && c <= 31),
          `${town} ${lod} tree at ${m[12]},${m[14]} intrudes on cover ${c}`);
      }
      assert.ok(forest > 100, `${town} ${lod} retains its woods`);
    }
  }
  console.log('Tree transforms retained on approach', checked);
} finally {
  map.restore();
}
