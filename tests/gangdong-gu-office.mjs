// Gangdong-gu Office: one model on the mapped outlines, both old blocks gone, an open yard, few draws and a plain version some way off.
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

execFileSync(process.execPath, ['scripts/gen-gangdong-gu-office.mjs', '--check'], { stdio: 'pipe' });
const read = p => readFileSync('public/' + p), json = p => JSON.parse(read(p)), id = 'gangdong-gu-office', X = 12856, Z = 4050;
const catalog = json('data/landmarks-meta.json'), meta = catalog.meta.find(m => m.id === id), manifest = json('chunks/manifest.json'), { origin } = manifest;
assert.ok(meta.approxDims && meta.approxFacade, 'estimates are marked');
assert.equal(json('i18n/en.json')[meta.name], 'Gangdong-gu Office');
assert.ok(Math.hypot((meta.lon - origin.lon) * origin.kx - X, (origin.lat - meta.lat) * origin.kz - Z) < .02);
// The old blocks may stand neither in the street nor in the far city.
const tile = decodeChunk(read('chunks/c_25_8.bin')).buildings;
for (const n of [278, 282]) assert.equal(new Set([...tile[n].pts].filter((_, i) => i % 2 === 0)).size, 1, `old block ${n} still stands`);
assert.ok(!decodeHLOD(Uint8Array.from(read(manifest.hlod.file)).buffer).some(b => (Math.hypot(b.cx - 12864, b.cz - 4032) < 12 || Math.hypot(b.cx - 12915, b.cz - 4071) < 12) && b.h > 9), 'old far block');

const glb = read(meta.glb), stats = inspectGlb(glb), file = `contributions/assets/${id}.json`;
const { errors, warnings } = checkManifestDoc(JSON.parse(readFileSync(file)), id, file, f => readFileSync('public/' + f));
assert.deepEqual([...errors, ...warnings], []);
assert.ok(stats.tris > 15000 && stats.tris < 22000 && stats.drawCalls <= 3 && glb.length < 1200000, `${stats.tris} triangles, ${stats.drawCalls} draws, ${glb.length} bytes`);
const root = (await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(glb)).getRoot(), nodes = root.listNodes().filter(n => n.getMesh());
const plain = nodes.reduce((sum, n) => sum + (n.getExtras().standardCount ?? n.getMesh().listPrimitives()[0].getIndices().getCount()), 0) / 3;
assert.ok(plain < stats.tris * .8, 'plain version is light: ' + plain);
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
  for (const [x, z] of [[12858, 4041], [12880, 4040], [12920, 4070]]) assert.ok(hit(x, z), `wall at ${x}, ${z}`);
  for (const [x, z] of [[12850, 4060], [12862, 4070], [12840, 4075]]) assert.ok(!hit(x, z), `open yard at ${x}, ${z}`);
} finally { manager?.dispose(); restore(); }
console.log(`gangdong-gu office ok: ${stats.tris} triangles, ${plain} when plain`);
