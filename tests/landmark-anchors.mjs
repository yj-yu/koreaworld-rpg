import { fineHeight } from '../src/chunk-decode.js';
// Cross a streaming threshold with real models, then revisit from both
// sides. The mesh, silhouette and collision roof must stay registered.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import '../scripts/bake-seoul-tower-heights.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import { Scene } from '../src/three-ns.js';
import { cgcFloorAt } from '../src/cheonggyecheon.js';
import { terrainTileCoords } from '../src/chunk-format.js';
import { ChunkCollider, decodeSurfaceTile, sampleTri } from '../src/streamer.js';

const catalog = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
const { origin, terrain } = JSON.parse(readFileSync('public/chunks/manifest.json'));

// The PC loader builds the nationwide placement table before selecting
// a district. A missing height here can stop a visit as far away as Hamhung.
for (const { id, glb } of catalog.meta) {
  if (glb) assert.ok(Number.isFinite(WORLD_STATIC.landmarkDemY[id]), 'Missing ground height for ' + id);
}

const tiles = new Map();
function ground(x, z) {
  const [tx, tz] = terrainTileCoords(x, z);
  const file = terrain.template.replace('{tx}', tx).replace('{tz}', tz);
  if (!tiles.has(file)) {
    tiles.set(file, decodeSurfaceTile(Uint8Array.from(readFileSync('public/' + file)).buffer));
  }
  const t = tiles.get(file);
  return cgcFloorAt(x, z) ?? fineHeight(t,x,z) ?? sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);
}

const models = [
  'assembly',
  'jamsil-stadium',
  'bosingak',
  'lg-twin-towers',
  'fki-tower',
  'gangnam-kb',
  'samseong-parnas',
  'hanyang-wall-25',
  'hanyang-wall-35',
  'hanyang-wall-36',
  'palace-temple-yeoraesa',
  ...catalog.meta.filter(m => Array.isArray(m.roofLift)).map(m => m.id),
];
const filtered = catalog.meta.filter((m) => models.includes(m.id));
assert.equal(filtered.length, models.length);
const restore = localLandmarkFiles(),
  local = globalThis.fetch;
globalThis.fetch = async (f) => {
  const path = f.url ?? f;
  if (path === 'data/landmarks-meta.json') return Response.json({ ...catalog, meta: filtered });
  if (/^models\/heroes\/tex\/[\w-]+\.(jpg|png)$/.test(path)) return new Response(readFileSync('public/' + path));
  return local(f);
};
let manager,
  ready = false;
try {
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  const coll = new ChunkCollider();
  manager = createLandmarkManager({ scene: new Scene(), coll, heightAt: ground, hasTerrainAt: () => ready, origin });
  const snapshot = (e) => [
    e.nearGroup.position.x,
    e.nearGroup.position.z,
    e.nearGroup.position.y,
    e.farMesh?.position.y,
    ...e.footprints.map((f) => f.top),
  ];
  // A shared place can have several identical floor counts. Every
  // landing must belong to its own lift, also under a higher roof.
  function checkLifts(e) {
    if (!Array.isArray(e.roofLift)) return;
    for (const lift of e.roofLift) {
      const { x, z, level } = lift;
      const y = level == null ? Infinity : e.y + level;
      const top = coll.roofAt(x, z, y);
      assert.equal(coll.lastRoof?.roofLift, lift, e.id + ' lift destination ' + x + ', ' + z);
      if (level != null) assert.ok(Math.abs(top - y) < .005, e.id + ' covered floor');
    }
  }
  const before = new Map();
  for (const e of manager.entries) {
    await manager.ensureNear(e);
    manager.update(e);
    assert.ok(e.nearLoaded, e.id);
    checkLifts(e);
    before.set(e.id, snapshot(e));
  }
  assert.equal(before.size, models.length);
  ready = true;
  for (const e of manager.entries) {
    await manager.ensureNear(e);
    manager.update(e);
    const a = before.get(e.id),
      b = snapshot(e);
    assert.deepEqual(a.slice(0, 2), b.slice(0, 2), e.id);
    const delta = b[2] - a[2];
    assert.ok(Math.abs(delta) < 0.005001, e.id + ' vertical drift ' + delta);
    if (e.id.startsWith('hanyang-wall-') || e.id === 'samseong-parnas') assert.equal(delta, 0, e.id);
    assert.equal(a.length, b.length, e.id);
    for (let i = 3; i < a.length; i++)
      if (a[i] != null) {
        assert.ok(Math.abs(b[i] - a[i] - delta) < 1e-6, e.id + ' surface ' + i);
      }
    for (let i = 0; i < 4; i++) manager.update({ x: e.x + (i % 2 ? 0.2 : -0.2), z: e.z + Math.cos(i) });
    assert.deepEqual(snapshot(e), b, e.id);
    checkLifts(e);
  }
  console.log('[PASS] Landmark registration across streaming boundaries', before.size);
} finally {
  manager?.dispose();
  restore();
}
