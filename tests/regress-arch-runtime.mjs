import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createArchPool } from '../src/arch-instancing.js';
import { BFLAG_GLASS, encodeChunk, ROOF_PALETTE } from '../src/chunk-format.js';
import { ChunkCollider } from '../src/streamer.js';
import { Group, MeshStandardMaterial, PerspectiveCamera } from '../src/three-ns.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import REAL_SHOPS from '../data/real-shops.json' with { type: 'json' };
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a); // [6c7b890f] 워커가 전역 postMessage 직접 호출

const rect = (x, z) => [x, z, x + 10, z, x + 10, z + 8, x, z + 8];
const buildings = [
  { h: 16, k: 4, flags: 0, pts: rect(20, 20) }, // Instanced flat roof.
  { h: 10, k: 4, flags: 0, pts: rect(40, 20) }, // Missing GLB.
  { h: 19, k: 3, flags: BFLAG_GLASS, pts: rect(60, 20) }, // Worker veto.
  { h: 8, k: 6, flags: 0, pts: rect(80, 20) }, // Worker preserves the sloping roof.
  { h: 18, k: 1, flags: 0, pts: rect(100, 20) }, // Worker preserves balcony ledges.
];
const raw = encodeChunk(0, 0, buildings, []);
const ids = [1, 99, 1, 1, 1];
const archive = Buffer.alloc(48 + 28 * ids.length);
archive.write('ARCH');
archive.writeUInt16LE(2, 4);
archive.writeUInt16LE(48, 6);
archive.writeUInt16LE(ids.length, 12);
archive.writeUInt16LE(buildings.length, 14);
createHash('sha256').update(new Uint8Array(raw)).digest().copy(archive, 16);
for (const [i, id] of ids.entries()) {
  const o = 48 + i * 28;
  [buildings[i].pts[0] + 5, 24, 0, 10, 8, buildings[i].h].forEach((number, k) => archive.writeFloatLE(number, o + k * 4));
  archive.writeUInt16LE(id, o + 24);
  archive.writeUInt16LE(i, o + 26);
}

const oldFetch = globalThis.fetch;
const root = new Group();
const wall = new MeshStandardMaterial();
let high = true;
const requested = [];
const samples = readFileSync(new URL('../public/models/arch/1.glb', import.meta.url));
let workerResult;
try {
  globalThis.fetch = async url => {
    requested.push(url);
    if (url === 'data/building-archetypes.json') return Response.json({ archetypes: [{ id: 1, variants: 3 }] });
    if (url === 'data/arch-inst/0_0.bin') return new Response(archive);
    if (url === 'models/arch/1.glb') return new Response(samples);
    return new Response(null, { status: 404 });
  };
  const pool = createArchPool({ root, mats: { wall }, assetUrl: path => path, heightAt: () => 0, shadows: () => high });
  const prepared = await pool.prep({ tx: 0, tz: 0 }, raw);
  assert.ok(requested.some(url => /1_v\d+\.glb$/.test(url)), 'missing variants exercise the base GLB fallback');
  assert.deepEqual([...prepared.mask], [0b11101], 'missing base GLB must leave its original shell enabled');
  assert.equal(await pool.prep({ tx: 1, tz: 0 }, raw), null, 'missing archive leaves the entire chunk unchanged');

  globalThis.self = { postMessage: message => { workerResult = message; } };
  globalThis.postMessage = (...a) => globalThis.self.postMessage(...a); // 6c7b890f: 워커가 전역 postMessage를 씀(브라우저 워커 전역과 같음), 목은 self로 보냄
  await import('../src/chunk-worker.js');
  // The five buildings here are invented, so the list of real shops in Seoul's tile 0,0 must not reach them: a shop front has no balconies.
  const tables = WORKER_TABLES.map(t => t === REAL_SHOPS ? {} : t);
  assert.notDeepEqual(tables, WORKER_TABLES);
  self.onmessage({ data: { type: 'init', grid: { x0: 0, z0: 0, nx: 2, nz: 2, cell: 500 }, roofPalette: ROOF_PALETTE, tables, treeClear: [] } });
  assert.equal(workerResult.type, 'ready');
  function build(arch) {
    self.onmessage({ data: { type: 'build', key: '0,0', lod: 'near', buffer: raw.slice(0), arch } });
    assert.equal(workerResult.type, 'built', workerResult.message);
    return workerResult;
  }
  const normal = build(), mixed = build(prepared.mask);
  assert.deepEqual(mixed.archVeto, [2, 3, 4]);
  assert.ok(mixed.wall.pos.length < normal.wall.pos.length, 'eligible shell was omitted');
  const coll = new ChunkCollider();
  coll.setChunk('0,0', mixed.coll);
  assert.equal(coll.roofAt(25, 24, 17), 16);
  assert.ok(coll.push({ x: 20.2, z: 24 }, .35, 2), 'replacement retains the source footprint');
  assert.equal(coll.roofAt(45, 24, 11), 10, 'the failed GLB retains the original roof');
  assert.ok(coll.roofAt(85, 24, 12) > 8, 'gable roof keeps its slope height');
  assert.ok(mixed.coll.some(b => b.ledge && b.x0 >= 99), 'balcony collision entries survive');

  // the worker reports the source roof colour of every omitted shell (6-bit sRGB per channel)
  assert.deepEqual(mixed.archRoof.filter((_, i) => !(i & 1)), [0]);
  assert.ok(mixed.archRoof[1] > 0 && mixed.archRoof[1] < 2 ** 18);
  const instances = prepared.drop(mixed.archVeto, mixed.archRoof);
  assert.equal(instances.length, 14);
  assert.equal(instances[12], mixed.archRoof[1], 'roof colour rides with the instance');
  const loaded = new Map([['0,0', instances]]);
  pool.flush(loaded);
  pool.sync();
  const [mesh] = root.children;
  assert.equal(mesh._colorsTexture.image.data[3], instances[12] * 64, 'colour alpha packs roof colour and a zero plinth on flat ground');
  assert.equal(mesh._matricesTexture.image.data[13], Math.fround(-1.2), 'foundation sits 1.2 m below the lowest ground sample');
  assert.ok(mesh.isBatchedMesh && mesh.visible && mesh.castShadow && mesh.receiveShadow);
  const cam = new PerspectiveCamera(55, 1, 1, 1000);
  cam.position.set(25, 15, 60); cam.lookAt(25, 8, 24); cam.updateMatrixWorld();
  mesh.onBeforeRender(null, null, cam);
  assert.equal(mesh._multiDrawCount, 1);

  // The camera can clear the source polygon and still graze a replacement wall.
  assert.equal(mesh.material.transparent, false);
  assert.equal(mesh.material.depthWrite, true);
  cam.near = 0.3;
  cam.position.set(25, 2, 28.15);
  cam.lookAt(25, 2, 24);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  const face = cam.position.clone().set(25, 2, 28);
  assert.ok(face.clone().project(cam).z < -1, 'default near plane clips an opaque façade');
  cam.near = pool.cameraNear(cam, 0.3);
  cam.updateProjectionMatrix();
  assert.ok(face.clone().project(cam).z > -1, 'close façade survives the adaptive near plane');
  cam.position.z = 38;
  assert.equal(pool.cameraNear(cam, 0.3), 0.3, 'normal depth precision returns away from the façade');

  high = false;
  pool.sync();
  assert.equal(mesh.castShadow, false);
  assert.equal(mesh.receiveShadow, false);
  assert.equal(pool.stats().inst, 1, 'low quality keeps replacement geometry visible');
  high = true;
  pool.sync();
  assert.equal(mesh.castShadow, true);

  const resources = [mesh.geometry, mesh.material, mesh._matricesTexture, mesh._colorsTexture, mesh._indirectTexture];
  let released = 0;
  resources.forEach(resource => resource.addEventListener('dispose', () => { released++; }));
  loaded.delete('0,0');
  coll.setChunk('0,0', null);
  pool.flush(loaded);
  pool.flush(loaded);
  assert.equal(released, resources.length);
  assert.equal(root.children.length, 0);
  assert.equal(pool.stats().inst, 0);
  assert.equal(coll.roofAt(25, 24, 17), -Infinity);
  loaded.set('0,0', instances);
  pool.flush(loaded);
  assert.equal(root.children.length, 1, 'reloaded chunk recreates one batch');
  pool.flush(new Map());
} finally {
  wall.dispose();
  globalThis.fetch = oldFetch;
  delete globalThis.self;
}
console.log('[PASS] ARCH archive/GLB fallback, colliders, quality and batch teardown');
