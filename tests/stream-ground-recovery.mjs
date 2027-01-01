// A road can sample a different 1 km height grid than the chunk that
// owns it. Exercise both a return to the same place and a late worker.
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { THREE, S, D, manifest, overviewBuf, createZeroHitch, getJ } from '../scripts/stream-test-world.mjs';
import { decodeTerrainTile } from '../src/chunk-decode.js';
import { encodeTerrainTile } from '../src/chunk-format.js';

D.setSeoulDistrictBoundaries(await getJ('data/seoul-district-boundaries.json'));
let now = 0, files = 0, nodeulReads = 0;
performance.now = () => now;
const read = globalThis.fetch;
globalThis.fetch = async (url, opts) => {
  if (/^https?:/.test(url)) return new Response(null, { status: 404 });
  if (String(url).endsWith('sg_2_6.bin') && ++files === 1) return new Response(null, { status: 404 });
  if (String(url).includes('height_-2_5.bin')) nodeulReads++;
  return read(url, opts);
};
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16/9, 1, 30000);
globalThis.location.search = '?pool=0'; // inspect the terrain geometry before GPU upload
const stream = S.createChunkStreamer(scene, manifest, overviewBuf, null, createZeroHitch({scene, camera}));
stream.setQuality('low');
// A direct jump from Seoul to Gulseom should only request the 1 km
// ground grid before positioning the walker. No scene or worker builds.
const point = [189639.395355, 274528.45885];
assert.equal(stream.groundReady(...point), false);
const oldHeight = S.heightAt(...point);
await Promise.all([stream.ensureArrivalGround(...point), stream.ensureArrivalGround(...point)]);
const grid = S.getCachedT(...point);
assert.ok(grid && stream.groundReady(...point));
const ground = S.sampleTri(grid.heights, grid.n, grid.n, grid.x0, grid.z0, grid.cell, ...point, grid.cover);
assert.equal(S.heightAt(...point), ground);
assert.ok(ground > 60 && ground < 68 && oldHeight > ground + 40, [oldHeight, ground]);
await stream.ensureArrivalGround(...point);
assert.equal(S.getCachedT(...point), grid);
assert.equal(stream.groundReady(point[0] - 1000, point[1]), false);
assert.equal(stream.terrainLoaded, 0);
assert.equal(stream.facadeTiles.size, 0);
const kr = await stream.enableKorea();
const emit = globalThis.Worker.prototype._emit;
const west = '361,548', edge = [], held = Promise.withResolvers();
let school = 0, distant = 0;
globalThis.Worker.prototype._emit = function (m) {
  if (m.type === 'built') {
    if (m.key === '92,211') school++;
    if (m.key === '360,548') distant++;
    if (m.key === west) {
      edge.push(m);
      if (edge.length === 1) {
        held.resolve(() => emit.call(this, m));
        return;
      }
    }
  }
  emit.call(this, m);
};

// A second call must update the school surface and its chunk together,
// without waiting for a subsequent frame or another teleport.
function schoolMesh() {
  let mesh;
  scene.traverse(o => {
    const p = o.geometry?.getAttribute('position');
    if (p?.count === 101 * 101 && p.getX(0) === 46000 && p.getZ(0) === 105000) mesh = o;
  });
  assert.ok(mesh);
  return mesh;
}
const revisit = async () => {
  const steps = [];
  await stream.ensureInitial(46400, 105720, n => steps.push(n));
  if (steps.length) {
    assert.equal(steps.at(-1), 1);
    assert.ok(steps.every((v, i) => i === 0 || steps[i-1] <= v));
  }
  return S.getCachedT(46400, 105720).cover.includes(4);
};
assert.equal(await revisit(), false);
const original = schoolMesh();
now = 1000;
assert.equal(await revisit(), false);
assert.equal(school, 1);
assert.ok(schoolMesh() === original, 'retain the current mesh while waiting');
now = 4000;
assert.equal(await revisit(), true);
assert.ok(schoolMesh() !== original);
assert.equal(school, 2);
await revisit();
assert.equal(school, 2);
assert.equal(files, 2);

// At the Jagalchi boundary only the eastern tile is provisional. Give
// it a deliberately high synthetic surface so stale geometry is obvious.
const { buildTerrain, demWait, demMissed } = kr;
const east = (x, z) => x === 181 && z === 274;
let provisional = true, reads = 0;
kr.buildTerrain = async (x, z, ...args) => {
  const buf = await buildTerrain(x, z, ...args);
  if (!east(x, z)) return buf;
  reads++;
  if (now >= 8000) { provisional = false; return buf; }
  const grid = decodeTerrainTile(buf);
  grid.heights.fill(82);
  return encodeTerrainTile(grid);
};
kr.demMissed = (x, z) => east(x, z) ? provisional : demMissed(x, z);
kr.demWait = (x, z) => east(x, z) ? provisional && now < 8000 : demWait(x, z);

const westView = () => stream.ensureInitial(180925, 274430);
const first = westView();
const release = await held.promise;
assert.equal(reads, 1);
now = 9000;
await stream.ensureInitial(181880, 274430);
assert.equal(reads, 2);
assert.equal(provisional, false);
release();
await first;
assert.equal(edge.length, 2, 'replace the late reply before completing the arrival');
assert.ok(!isDeepStrictEqual(edge[0].road.pos, edge[1].road.pos));
assert.ok(!isDeepStrictEqual(edge[0].coll, edge[1].coll));
assert.ok(stream.facadeTiles.get(west).rs === edge[1].roadSegs, 'the replacement owns the live road');
await westView();
assert.equal(edge.length, 2, 'already current');
assert.equal(distant, 1, 'an unrelated chunk stays intact');

// Move east from Nodeul. One tile is just outside the mesh radius, the
// other is more than a full tile beyond it. Neither needs a second fetch.
const arrive = () => stream.ensureInitial(-1500, 5500);
await arrive();
const warm = S.getCachedT(-500, 5500);
const far = S.getCachedT(-1500, 5500); // leave the hot lookup on the departing tile
assert.ok(far && warm);
assert.equal(nodeulReads, 1);
stream.update(new THREE.Vector3(2200, 60, 5500), null, true, camera);
assert.ok(!S.getCachedT(-1500, 5500), 'release the distant decoded grid');
assert.ok(S.getCachedT(-500, 5500) === warm, 'keep nearby heights for a U-turn');
await arrive();
assert.ok(S.getCachedT(-1500, 5500) === far, 'reuse the decoded tile if it is still live');
assert.equal(nodeulReads, 1, 'reuse the local file without another request');

console.log('[PASS] school surface, neighbouring road, delayed worker and return to Nodeul');
process.exit(0);
