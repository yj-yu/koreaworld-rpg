import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BufferAttribute, BufferGeometry, Mesh, Raycaster, Vector3 } from 'three';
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
  [-9, 19, [
    [-4113.424, 9666.629], [-4098.522, 9711.34], [-4160.198, 9610.259], [-4177.48775, 9588.41595, true],
    // The outer edge near a stream cell used to sit 49 cm above dry ground.
    [-4140.81478, 9660.35970],
  ]],
  [-8, 18, [[-3564.8, 9183.2], [-3565.8, 9182.6], [-3564.2, 9182], [-3567, 9182.2]]],
  // A nearby steep face used to push this whole corner up by five metres.
  [9, 2, [[4619.895, 1483.90], [4620.3, 1483.25], [4621.27, 1484.75]]],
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
  if (tx === -9 && tz === 19) checkCrossings(road,world);
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setIndex(new BufferAttribute(idx, 1));
  const mesh = new Mesh(geo);
  for (const [x, z, kerb] of points) {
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
    // triHitY accepts a small margin outside each triangle. Require a
    // front-facing, visible walk at this exact position as well.
    const ray = new Raycaster(new Vector3(x, ground + 10, z), new Vector3(0, -1, 0));
    const hits = ray.intersectObject(mesh);
    const walk = hits.find(h => detail[h.face.a] === 1);
    assert.ok(walk && walk === hits[0] && Math.abs(walk.point.y - top) < .002, 'Rendered walk ' + [x, z]);
    if (kerb) {
      const rim = hits.find(h => detail[h.face.a] === -1);
      assert.ok(rim && Math.abs(rim.point.y - top) < .02, 'Kerb meets paving ' + [x, z]);
    }
    const gap = top - ground;
    assert.ok(gap > .11 && gap < .38, 'Walk clearance ' + [x, z, gap]);
    const hit = world.roadAt(x, z, ground + 1, ground);
    assert.ok(Math.abs(hit - top) < .002, 'Collision ' + [x, z, hit, top]);
  }
  geo.dispose();
  mesh.material.dispose();
}

// At the stream crossing a chord between the original four rows can
// disappear under the asphalt or carry the collision surface into the air.
function checkCrossings({pos,idx,detail,col},world) {
  for (const [x,z,stop] of [
    [-4090,9690,0], [-4090.253,9689.627,0], [-4071.234,9706.488,1],
    [-4069.6,9709.6,1], [-4080,9687.8,0], [-4080,9684,0],
  ]) {
    const ground = Math.max(displayed(x,z), terrainY(x,z));
    let top = -Infinity, road = -Infinity, walk = -Infinity;
    for (let m=0; m<idx.length; m+=3) {
      const a=idx[m], b=idx[m+1], c=idx[m+2], code=detail[a];
      const y=triHitY(pos,3*a,3*b,3*c,x,z);
      if (!Number.isFinite(y)) continue;
      if (code === 2 && y > top) {
        for (const v of [a,b,c]) assert.equal(col[3*v+2], stop);
        top=y;
      }
      if (code === 0 || code >= 10) road=Math.max(road,y);
      if (code === 1) walk=Math.max(walk,y);
    }
    assert.ok(Number.isFinite(road) && top > road + .011, 'Hidden crossing ' + [x,z,top-road]);
    assert.ok(top > ground && top < ground + .34, 'Crossing grade ' + [x,z,top-ground]);
    assert.ok(Math.abs(world.roadAt(x,z,ground+1,ground) - Math.max(walk,top)) < .002);
  }
}
console.log('[PASS] Stream bank walks, zebra clearance, hillside kerbs, collision and sidewalk row views');
