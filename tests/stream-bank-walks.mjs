import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getWorkerBridges } from '../src/han-geo.js';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { triHitY, ChunkCollider } from '../src/streamer.js';
import { manifest, terrainY } from '../scripts/lib/seoul-road-worker.mjs';
import { displayedGround } from '../scripts/lib/displayed-ground.mjs';
import { roadTiles } from '../scripts/lib/road-tiles.mjs';

const bytes = readFileSync(new URL('../public/' + manifest.terrain.overview, import.meta.url));
const overview = decodeTerrainOverview(Uint8Array.from(bytes).buffer);
const build = await roadTiles(manifest, overview, getWorkerBridges());
const displayed = await displayedGround(['-5,9', '-4,9', '4,1']);

// Three stream-bank strips and the long tangent before a curved kerb in
// Sillim. Measure what a foot can stand on, including both terrain meshes.
// The corner overlaps another walk near its end. Sample the exposed part.
const sites = [
  [-9, 19, [[-4113.424, 9666.629], [-4098.522, 9711.34], [-4160.198, 9610.259]]],
  [-8, 18, [[-3564.8, 9183.2], [-3565.8, 9182.6], [-3564.2, 9182], [-3567, 9182.2]]],
  // A nearby steep face used to push this whole corner up by five metres.
  [9, 2, [[4619.868, 1483.969], [4620.3, 1483.25], [4621.27, 1484.75]]],
];

for (const [tx, tz, points] of sites) {
  const { road, roadSegs } = await build(tx, tz);
  const { pos, idx, detail, uv } = road;
  const world = new ChunkCollider();
  world.setRoad(tx + ',' + tz, road);

  // Lamp placement reads the original paired rows in the fitted buffer.
  let runs = 0;
  for (const way of roadSegs) for (const [i, row] of (way.sidewalkSurfaces || []).entries()) {
    assert.equal(row.buffer, pos.buffer);
    assert.equal(row.length, 6 * way.sidewalkRuns[i].length);
    runs++;
  }
  assert.ok(runs > 0);
  for (const [x, z] of points) {
    const ground = Math.max(displayed(x, z), terrainY(x, z));
    let top = -Infinity;
    for (let m = 0; m < idx.length; m += 3) {
      const a = idx[m], b = idx[m + 1], c = idx[m + 2];
      if (detail[a] !== 1) continue;
      const y = triHitY(pos, 3 * a, 3 * b, 3 * c, x, z);
      if (!(y > top)) continue;
      for (const v of [a, b, c]) {
        assert.equal(detail[v], 1);
        assert.ok(Number.isFinite(uv[2 * v] + uv[2 * v + 1]));
      }
      top = y;
    }
    const gap = top - ground;
    assert.ok(gap > .11 && gap < .38, 'Walk clearance ' + [x, z, gap]);
    const hit = world.roadAt(x, z, ground + 1, ground);
    assert.ok(Math.abs(hit - top) < .002, 'Collision ' + [x, z, hit, top]);
  }
}
console.log('[PASS] Stream bank walks, hillside kerbs, collision and sidewalk row views');
