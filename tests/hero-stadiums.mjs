// node tests/hero-stadiums.mjs
// Stadium heroes: one draw, open bowls, and collision that follows the drawn stands.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Matrix4, Mesh, Raycaster, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { checkGlbStats, inspectGlb } from '../public/contribute/asset-checks.mjs';
import { decodeTerrainTile, fineHeight } from '../src/chunk-decode.js';
import { sampleTri } from '../src/streamer.js';
import { stadiumSeats } from '../src/landmarks/jamsil-seats.js';
import { runAll } from '../src/frame-work.js';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const { meta } = JSON.parse(read('data/landmarks-meta.json'));
const loader = new GLTFLoader().register(() => ({
  name: 'SkipImageDecode', loadTexture: async () => new Texture(),
}));
const inside = (p, q) => q.reduce((s, a, i) => {
  const b = q[(i + 1) % q.length];
  return (a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0] ? !s : s;
}, false);

for (const [id, field, width, eave] of [['jamsil-stadium', .36, 240, 36], ['worldcup', 1.4, 270, 31]]) {
  const row = meta.find(m => m.id === id), bytes = read(row.glb), stats = inspectGlb(bytes);
  assert.deepEqual(checkGlbStats(stats, 'landmark', row.glb).errors, []);
  assert.ok(stats.drawCalls === 1 && stats.tris <= 15000 && row.approxDims);
  const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  scene.updateMatrixWorld(true);
  const down = (x, z) => new Raycaster(new Vector3(x, 90, z), new Vector3(0, -1, 0)).intersectObject(scene, true)[0]?.point.y;
  assert.ok(Math.abs(down(-6, 6) - field) < .06, id + ' pitch lies open to the sky');
  assert.ok(stats.max[0] - stats.min[0] >= width, id + ' mapped width');
  assert.ok(row.r >= Math.max(...[...row.coll, ...(row.plat || [])].flatMap(c => c.pts.map(p => Math.hypot(...p)))), 'platforms inside the hero radius');
  const stands = row.coll.filter(c => c.h > 20);
  assert.equal(stands.length, 24);
  assert.ok(!row.coll.some(c => inside([-6, 6], c.pts)), 'pitch is free');
  if (id === 'jamsil-stadium') {
    // Check both straights, the turns and the turf against the walking surface.
    const angle = 6.5 * Math.PI / 180, c = Math.cos(angle), s = Math.sin(angle);
    const at = (across, along) => [.5 + c * across + s * along, 2.5 - s * across + c * along];
    const floor = row.plat.find(p => p.h === field);
    const { origin } = JSON.parse(read('chunks/manifest.json'));
    const tile = decodeTerrainTile(read('chunks/height_8_5.bin'));
    const base = JSON.parse(read('data/world-static.json')).landmarkDemY[id];
    for (const [u, v] of [[-31, 49], [30, -50], [-43, 22], [45, -19], [-5, -82], [9, 82], [12, 99], [22, 93]]) {
      const pos = at(u, v);
      assert(inside(pos, floor.pts) && !row.coll.some(w => inside(pos, w.pts)), 'clear field at ' + pos);
      assert(Math.abs(down(...pos) - floor.h) < .04, 'walkable surface meets the model at ' + pos);
      const x = (row.lon - origin.lon) * origin.kx + pos[0], z = (origin.lat - row.lat) * origin.kz + pos[1];
      const ground = fineHeight(tile, x, z) ?? sampleTri(tile.heights, tile.n, tile.n, tile.x0, tile.z0, tile.cell, x, z, tile.cover);
      assert(ground < base + floor.h, 'terrain below apron at ' + pos);
    }
    const torch = at(58.5, 0);
    assert(down(...torch) > 22 && row.coll.some(w => inside(torch, w.pts)), 'cauldron at east stand');
    for (const end of [-1, 1]) {
      const net = down(...at(0, end * 53.1)), gap = down(...at(.09, end * 53.18));
      assert(Math.abs(net - field - 2.44) < .02, 'cord behind the crossbar');
      assert(Math.abs(gap - field) < .02, 'open mesh between net cords');
      for (const side of [-1, 1]) {
        const [x, z] = at(side * 34, end * 52.5);
        const pole = new Raycaster(new Vector3(x, field + 1.45, z - .5), new Vector3(0, 0, 1), 0, 1);
        assert(pole.intersectObject(scene, true).length > 0, 'flag at pitch corner');
      }
    }
    for (const u of [-53.85, 53.85]) {
      const [x, z] = at(u, 19.5);
      const hits = new Raycaster(new Vector3(x, 1, z), new Vector3(0, -1, 0)).intersectObject(scene, true);
      assert(hits.length === 1 && Math.abs(hits[0].point.y - field) < .01, 'jump runway flush with apron');
    }
    assert.equal(down(...at(0, 150)), undefined, 'no cauldron on the neighbouring roof');
    assert(down(...at(108, 0)) > down(...at(0, 126)) + 2, 'roof rises over the straights');
  }
  for (const { pts } of stands) {
    const x = pts.reduce((s, p) => s + p[0], 0) / 4, z = pts.reduce((s, p) => s + p[1], 0) / 4;
    assert.ok(down(x, z) > 8, 'stand above each wall');
    const out = [(pts[1][0] + pts[2][0]) / 2, (pts[1][1] + pts[2][1]) / 2];
    assert.ok(down(...out) > eave - 3, 'roof over the outer wall');
  }
  for (const { pts, h } of (row.plat || []).filter(p => p.h > 3)) {
    const x = pts[0][0] * .1 + pts[1][0] * .9, z = pts[0][1] * .1 + pts[1][1] * .9;
    const y = down(x, z);
    assert.ok(Math.abs(y - h) < .06 || y > 28, 'deck height');
  }
  console.log('[PASS]', id, stats.tris, 'triangles');
}

for (const [id, top] of [['gocheok-dome', 67.5], ['kspo-dome', 31.8]]) {
  const row = meta.find(m => m.id === id), bytes = read(row.glb), stats = inspectGlb(bytes);
  assert.deepEqual(checkGlbStats(stats, 'landmark', row.glb).errors, []);
  assert.ok(stats.drawCalls === 1 && stats.tris <= 15000 && row.approxDims);
  assert.ok(Math.abs(stats.max[1] - top) < .5, id + ' height');
  console.log('[PASS]', id, stats.tris, 'triangles');
}

// The GLB is the distant view. Check the actual seats used inside it, both
// tiers, their hollow handles and the release path on leaving the stadium.
{
  const aborted = stadiumSeats(() => false);
  assert.equal(aborted.next().value, null);
  const detail = runAll(stadiumSeats());
  const { bowl, seats } = detail;
  assert.equal(detail.count, 65599);
  assert.ok(bowl.geometry.index.count / 3 >= detail.count * 6);
  assert.ok(seats.isInstancedMesh && seats.geometry.index.count / 3 > 100);
  const single = new Mesh(seats.geometry, seats.material);
  const hit = (y, z = 1, dy = 0, dz = -1) =>
    new Raycaster(new Vector3(0, y, z), new Vector3(0, dy, dz)).intersectObject(single, false)[0]?.point;
  assert.ok(hit(.65).z < -.1 && hit(.8).z < -.15, 'backrest leans away from the field');
  assert.equal(hit(.766), undefined, 'open hand grip');
  assert.ok(Math.abs(hit(1, .09, -1, 0).y - .435) < .02, 'moulded pan');
  assert.ok(hit(.22).z < 0, 'steel support');
  for (const eye of [[-69, 10, 11], [-90, 25, 15], [0, 12, -107], [64, 5, -6]]) {
    detail.update(new Vector3(...eye));
    assert.ok(seats.visible && seats.count > 500 && seats.count <= seats.instanceMatrix.count);
    const matrix = new Matrix4(), facing = new Vector3(), pos = new Vector3();
    const seen = new Set();
    for (let i = 0; i < seats.count; i++) {
      seats.getMatrixAt(i, matrix);
      pos.setFromMatrixPosition(matrix);
      facing.set(0, 0, 1).transformDirection(matrix);
      assert.ok(facing.dot(pos) < 0 && Math.abs(matrix.determinant() - 1) < 1e-5, 'faces the pitch');
      assert.ok(seats.geometry.attributes.numberId.getX(i) < 64);
      seen.add(pos.toArray().join(','));
    }
    assert.equal(seen.size, seats.count, 'unique chair positions');
  }
  detail.update(new Vector3(0, 2, 0));
  assert.ok(!seats.visible && seats.count === 0, 'only the cores remain across the pitch');
  const released = [];
  for (const resource of [seats, seats.material, seats.geometry, bowl.material, bowl.geometry])
    resource.addEventListener('dispose', () => released.push(resource));
  detail.dispose();
  assert.equal(new Set(released).size, 5);
  console.log('[PASS] Jamsil seats', detail.count, 'on stepped terraces');
}
