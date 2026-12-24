// Gwanak-gu Office: one model on the mapped outline, the old block gone, level forecourt, open driveway, two draws, and a plain version some way off.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Scene } from 'three';
import { checkManifestDoc, inspectGlb } from '../public/contribute/asset-checks.mjs';
import '../scripts/lib/world-static.mjs';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';
import { ChunkCollider } from '../src/streamer.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

execFileSync(process.execPath, ['scripts/gen-gwanak-gu-office.mjs', '--check'], { stdio: 'pipe' });
const read = p => readFileSync('public/' + p), json = p => JSON.parse(read(p)), id = 'gwanak-gu-office', X = -2312, Z = 9793;
const catalog = json('data/landmarks-meta.json'), meta = catalog.meta.find(m => m.id === id), manifest = json('chunks/manifest.json'), { origin } = manifest;
assert.ok(meta.approxDims && meta.approxFacade, 'estimates are marked');
assert.equal(json('i18n/en.json')[meta.name], 'Gwanak-gu Office');
assert.ok(Math.hypot((meta.lon - origin.lon) * origin.kx - X, (origin.lat - meta.lat) * origin.kz - Z) < .02);
// The old extruded block may stand neither in the street nor in the far city.
const old = decodeChunk(read('chunks/c_-5_19.bin')).buildings[125].pts;
assert.ok(Math.max(...old) - Math.min(...old) > 0 && new Set([...old].filter((_, i) => i % 2 === 0)).size === 1, 'old block still stands');
assert.ok(!decodeHLOD(Uint8Array.from(read(manifest.hlod.file)).buffer).some(b => Math.hypot(b.cx + 2325, b.cz - 9803) < 25 && b.h > 40), 'old far block');
// The forecourt is level: no mound against the glass.
for (const z of [9775, 9785, 9795, 9805]) assert.ok(Math.abs(heightAt(-2316, z) - heightAt(-2300, z)) < .5, 'mound at ' + z);

const glb = read(meta.glb), stats = inspectGlb(glb), file = `contributions/assets/${id}.json`;
const { errors, warnings } = checkManifestDoc(JSON.parse(readFileSync(file)), id, file, f => readFileSync('public/' + f));
assert.deepEqual([...errors, ...warnings], []);
assert.ok(stats.tris > 25000 && stats.tris < 30000 && stats.drawCalls === 2 && glb.length < 1500000, `${stats.tris} triangles, ${stats.drawCalls} draws, ${glb.length} bytes`);
const root = (await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(glb)).getRoot(), nodes = root.listNodes().filter(n => n.getMesh());
// Slats, rods, fittings and rails end 170 m off. What stays keeps every wall and weighs less than the first model did.
const plain = nodes.reduce((sum, n) => sum + (n.getExtras().standardCount ?? n.getMesh().listPrimitives()[0].getIndices().getCount()), 0) / 3, { standardCount, detailWithin } = nodes[0].getExtras();
assert.ok(standardCount % 3 === 0 && plain < 9000 && detailWithin <= 170, 'plain version is light: ' + plain);
assert.ok(root.listMaterials().every(m => !m.getDoubleSided()) && root.listMaterials().some(m => m.getExtras().receiveShadow), 'casts and takes shadows');
assert.equal(catalog.farShapes[id].length, catalog.skyline.walls[id].length);

const restore = localLandmarkFiles(), local = globalThis.fetch;
globalThis.fetch = async f => (f.url ?? f) === 'data/landmarks-meta.json' ? Response.json({ ...catalog, meta: [meta] }) : local(f);
let manager;
try {
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  const coll = new ChunkCollider(), ground = json('data/world-static.json').landmarkDemY[id];
  assert.ok(Math.abs(ground - heightAt(X, Z)) < .02);
  manager = createLandmarkManager({ scene: new Scene(), coll, origin, heightAt: () => ground, hasTerrainAt: () => true });
  const [entry] = manager.entries; await manager.ensureNear(entry); manager.update(entry);
  const hit = (x, z, y = .5) => !!coll.push({ x, z }, .35, ground + y);
  for (const [x, z] of [[-2328, 9785], [-2348, 9800], [-2318, 9820], [-2296, 9825]]) assert.ok(hit(x, z), `wall at ${x}, ${z}`);
  for (const [x, z] of [[-2300, 9785], [-2310, 9795], [-2331, 9768], [-2309, 9804]]) assert.ok(!hit(x, z), `open ground at ${x}, ${z}`);
  // Cars and people pass under the low wing. Its rooms above are closed.
  for (const z of [9808, 9815, 9822, 9829]) assert.ok(!hit(-2308.8, z, 2), 'driveway at ' + z);
  assert.ok(hit(-2308.8, 9820, 14), 'rooms over the driveway');
} finally { manager?.dispose(); restore(); }
console.log(`gwanak-gu office ok: ${stats.tris} triangles, ${plain} when plain`);
