// Keep real first-floor sign slots clear when the close-range GLB loads.
// Test the same shop plans on both sign budgets, including the sloping sites.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Raycaster, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { ChunkCollider, chunkTerrainOffsets, pointInPoly, sampleTri } from '../src/streamer.js';
import { decodeChunk, decodeTerrainTile, decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { planChunkSigns, setSignBrands } from '../src/signs.js';
import { loadWorkerData, shopRows } from '../src/worker-init-data.js';
import '../scripts/lib/world-static.mjs';

const read = path => readFileSync('public/' + path);
const json = path => JSON.parse(read(path));
const buf = path => new Uint8Array(read(path)).buffer;
const { grid, chunks, terrain, origin } = json('chunks/manifest.json');
const { meta } = json('data/landmarks-meta.json');
const tiles = new Map();
function heightAt(x, z) {
  const key = Math.floor(x/1000) + '_' + Math.floor(z/1000);
  if (!tiles.has(key)) tiles.set(key, decodeTerrainTile(buf('chunks/height_' + key + '.bin'), 1));
  const t = tiles.get(key);
  return sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);
}

const fetch = globalThis.fetch;
let data;
try {
  globalThis.fetch = async path => new Response(read(path));
  data = await loadWorkerData(path => path);
} finally { globalThis.fetch = fetch; }
setSignBrands(json('data/sign-brands.json').brands);
let msg;
globalThis.self = { postMessage(v) { msg = v; } };
await import('../src/chunk-worker.js');
const send = data => self.onmessage({ data });
send({ type: 'init', grid, overview: decodeTerrainOverview(buf(terrain.overview)),
  tables: data.tables, bldgColors: data.bldgColors, roofPalette: ROOF_PALETTE });
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .register(() => ({ name: 'SkipImageDecode', loadTexture: async () => new Texture() }));

const blocked = new Set();
let tested = 0;
for (const [tx, tz, id, ids, minimum] of [
  [-12, 3, 'hapjeong-mecenat-homes', [140, 149], 15],
  [-2, 8, 'ls-yongsan-tower', [94], 5],
  [-3, 8, 'yongsan-prugio-summit', [211], 2]
]) {
  const key = tx + ',' + tz, cm = chunks[key];
  const buffer = buf('chunks/' + cm.file), { buildings } = decodeChunk(buffer);
  const [demBuf, ...extraDemBufs] = chunkTerrainOffsets(tx, tz)
    .map(([i, j]) => buf('chunks/height_' + ((tx>>1)+i) + '_' + ((tz>>1)+j) + '.bin'));
  send({ type: 'build', key, buffer, lod: 'near', demBuf, extraDemBufs });
  assert.equal(msg.type, 'built', msg.message);
  const shops = shopRows(data.commSigns.get(key), json('chunks/' + cm.sFile));
  const lm = meta.find(m => m.id === id);
  const x = (lm.lon - origin.lon)*origin.kx, z = (origin.lat - lm.lat)*origin.kz;
  const group = new Group().add((await loader.parseAsync(buf(lm.glb), '')).scene);
  group.position.set(x, heightAt(x, z) + (lm.yOff || 0), z);
  group.rotation.y = lm.ry || 0;
  group.scale.setScalar(lm.scale || 1);
  group.updateMatrixWorld(true);
  // Class-7 paths through the stepped corners of buildings 101 and 103.
  // Check that a .35 m player outside the map's collision footprint also
  // has room for their shoulders at the edge of the detailed GLB.
  if (id === 'hapjeong-mecenat-homes') {
    const coll = new ChunkCollider();
    coll.setChunk(key, msg.coll, msg.bounds);
    coll.setRoad(key, msg.road, msg.roadSegs);
    const ray = new Raycaster(undefined, undefined, 0, .28);
    for (const [x, z] of [
      [-5644.386, 1765.620], [-5648.047, 1719.798], [-5655.462, 1745.539],
      [-5655.565, 1749.849], [-5643.387, 1765.866], [-5668.639, 1682.737],
      [-5667.697, 1686.196]
    ]) {
      const y = coll.roadAt(x, z);
      assert.ok(Number.isFinite(y) && !coll.push({ x, z }, .35, y+.5), 'path moved at ' + x);
      ray.ray.origin.set(x, y + 1.38, z);
      for (let i = 0; i < 16; i++) {
        const angle = i*Math.PI/8;
        ray.ray.direction.set(Math.sin(angle), 0, Math.cos(angle));
        assert.equal(ray.intersectObject(group).length, 0, 'blocked path at ' + x + ',' + z);
      }
    }
  }
  for (const maxSigns of [400, 1200]) {
    let count = 0;
    const plan = planChunkSigns(shops, { blds: msg.coll, shop: msg.shop, heightAt, maxSigns,
      pip: pointInPoly, signFaces: data.signFaces.get(key) });
    for (const [f, t, half, , y0, y1, floor, , name] of plan) {
      const pts = f[11].pts;
      if (floor !== 1 || !ids.some(i => buildings[i].pts[0] === pts[0] && buildings[i].pts[1] === pts[1])) continue;
      count++;
      tested++;
      // A sign's nearest lettering is 14.5 cm in front of the mapped wall.
      // Leave 1 cm clearance. Cast inwards to catch a fascia, door or rail.
      const n = new Vector3(f[6], 0, f[7]);
      if (id === 'yongsan-prugio-summit') {
        // Both mapped ground-floor tenants need glass at eye level.
        // If the worker starts offering a shop, avoid a second overlay.
        const eye = new Vector3(f[0] + f[8]*t, f[2] + 1.5, f[1] + f[9]*t).addScaledVector(n, 2.8);
        const front = new Raycaster(eye, n.clone().negate(), 0, 2.8).intersectObject(group)[0];
        assert.equal(!!front?.object.material.emissiveMap, !f[12], 'missing or duplicate shop for ' + name);
      }
      for (const u of [t - half*.65, t, t + half*.65]) {
        const eye = new Vector3(f[0] + f[8]*u, (y0+y1)*.5, f[1] + f[9]*u).addScaledVector(n, 2.8);
        const ray = new Raycaster(eye, n.clone().negate(), 0, 2.8 - .135);
        if (ray.intersectObject(group).length) blocked.add(id + ' ' + name);
      }
    }
    assert.ok(count >= (maxSigns === 400 ? 1 : minimum), id + ' lost its sign slots');
  }
}
assert.deepEqual([...blocked], []);
console.log('West Seoul storefronts: ' + tested + ' first-floor boards clear on two budgets');
