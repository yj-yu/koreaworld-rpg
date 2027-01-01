// The street baker reads one chunk. The bike baker accumulates roads
// from many chunks but only queries the feet of eligible bike stations.
import assert from 'node:assert/strict';
import { encodeTerrainTile } from '../src/chunk-format.js';
import { placementCells, propTerrain, roadSurface } from '../scripts/lib/prop-surface.mjs';

// The overview establishes availability without a tile read. Detailed
// cover wins when present, including zero. Cache missing files as well.
const reads = [];
const terrain = propTerrain({ x0: -500, z0: 0, nx: 3, nz: 2, cell: 500, cover: [2, 3, 4, 5, 6, 7] },
  (tx, tz) => {
    reads.push([tx, tz]);
    return tx === -1 && tz === 0 ? encodeTerrainTile({
      tx, tz, n: 2, cell: 500, halo: 0, heights: new Float32Array(4), cover: [8, 0, 9, 1],
    }) : null;
  });
assert.ok(terrain.hasTerrainAt(-500, 0));
assert.ok(terrain.hasTerrainAt(500, 500));
assert.deepEqual(reads, []);
for (let i = 0; i < 10; i++) {
  assert.ok(terrain.hasTerrainAt(-1000, 500));
  assert.equal(terrain.coverAt(-1000, 500), 9);
  assert.equal(terrain.coverAt(-500, 0), 0);
  assert.equal(terrain.coverAt(-1, 0), 3);
  assert.equal(terrain.coverAt(500, 500), 7);
  assert.equal(terrain.hasTerrainAt(501, 500), false);
  assert.equal(terrain.hasTerrainAt(0, -1), false);
  assert.equal(terrain.coverAt(0, -999), 0);
}
assert.deepEqual(reads, [[-1, 0], [0, 0], [0, -1]]);

const all = roadSurface();
const sparse = roadSurface([[-500, 0], [500, -500], [0, 0]], 33);
const add = (pos, idx = [0, 1, 2]) => {
  const mesh = { pos: Float32Array.from(pos), idx: Uint16Array.from(idx) };
  all.add(mesh);
  sparse.add(mesh);
};

// A lower pavement, a sloped deck of opposite winding and a near-vertical
// face. Include a collinear triangle and a seam shared by two triangles.
add([-40, 0, -40, 40, 0, -40, -40, 0, 40, 40, 0, 40], [0, 1, 2, 1, 3, 2]);
add([-8, 2, -8, -8, 2, 8, 8, 6, -8]);
add([-8, 10, -8, -8, 50, 8, 8, 10, -8]);
add([-1, 8, -1, 0, 8, 0, 1, 8, 1]);
for (const surface of [all, sparse]) {
  assert.equal(surface.at(-4, -4), 3);
  assert.equal(surface.at(0, 0), 4);
  assert.equal(surface.at(4, 4), 0);
  assert.equal(surface.at(-500, 0), null);
}
assert.throws(() => sparse.at(100, 0), RangeError);
assert.equal(all.at(100, 0), null);

// A long triangle whose vertices all lie outside the reserved cells must
// still contribute along its length. Exercise both signs of a chunk edge.
for (const [x, z] of [[-500, 0], [500, -500]]) {
  add([x - 120, 5, z - 100, x + 120, 5, z - 100, x, 5, z + 150]);
  for (let a = 0; a < 360; a += 5) {
    const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180);
    for (const u of [-2.55, 0, 2.55]) for (const v of [-.68, 1.02]) {
      const px = x + c * (30 + u) - s * v, pz = z + s * (30 + u) + c * v;
      assert.ok(Math.abs(all.at(px, pz) - 5) < 1e-10);
      assert.equal(sparse.at(px, pz), all.at(px, pz));
    }
  }
}

// Equal-distance roads have to stay in insertion order. The first 14
// candidates determine which side and which yaw the bake tries first.
const roads = placementCells(150), segments = [];
for (let i = -60; i <= 60; i++) {
  const s = [i * 21, -300 + i, i * 19, 400 - i];
  roads.add(s, ...s);
  segments.push(s);
}
for (const x of [-150, -1, 0, 150]) for (const z of [-300, -150, 0, 150]) {
  for (const r of [30, 90, 95, 145, 230]) {
    const near = ([ax, az, bx, bz]) => {
      const dx = bx - ax, dz = bz - az;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(x - ax - dx * t, z - az - dz * t) <= r;
    };
    assert.deepEqual(roads.at(x, z, r).filter(near), segments.filter(near));
  }
}
const bikes = placementCells(36);
bikes.add('first', -36, 0);
bikes.add('second', 36, 0);
bikes.add('far', 200, -200);
assert.deepEqual(bikes.at(0, 0, 36), ['first', 'second']);
console.log('[PASS] Terrain caching, baked height, rotated feet, crossing spans and stable road and station order');
