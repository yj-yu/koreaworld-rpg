// Pangyo IT Center: position by the road bend, storeys, open terrace, collision, distant shape and the wooded hill behind it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { validateBytes } from 'gltf-validator';
import { Raycaster, Scene, Vector3 } from 'three';
import { checkManifestDoc, inspectGlb } from '../public/contribute/asset-checks.mjs';
import '../scripts/lib/world-static.mjs';
import { heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';
import { ChunkCollider } from '../src/streamer.js';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const read = f => JSON.parse(readFileSync('public/' + f + '.json'));
const id = 'pangyo-it-center', world = read('data/world-static'), catalog = read('data/landmarks-meta'), { origin } = read('chunks/manifest');
const heroes = world.heroLandmarks.filter(h => h.id === id), metas = catalog.meta.filter(m => m.id === id);
assert.deepEqual([heroes.length, metas.length], [1, 1]);
const [hero] = heroes, [meta] = metas;
assert.equal(read('i18n/en')[hero.name], 'Pangyo IT Center (maum.ai)');
assert.ok(hero.est && meta.approxDims && meta.approxFacade && meta.approxPosition, 'estimates are marked');
const X = lon => (lon - origin.lon) * origin.kx, Z = lat => (origin.lat - lat) * origin.kz, x = X(hero.lon), z = Z(hero.lat);
assert.ok(Math.hypot(x - 10143, z - 17166) < .02);

// The road runs in front of the outline, never under it. Points of the mapped centre line (OpenStreetMap, ODbL).
const exclusion = heroLandmarkExclusion(hero, X, Z);
for (const p of [[10200, 17229], [10174, 17208], [10164, 17197], [10157, 17181], [10155, 17165], [10157, 17153], [10164, 17135], [10179, 17116], [10192, 17107]]) {
  assert.ok(!inHeroLandmarkExclusion(exclusion, ...p), `road point ${p}`);
}
for (const p of [[10130, 17166], [10125, 17190], [10130, 17120]]) assert.ok(inHeroLandmarkExclusion(exclusion, ...p), `building point ${p}`);

const glb = readFileSync('public/' + meta.glb), stats = inspectGlb(glb), file = `contributions/assets/${id}.json`;
const { errors, warnings } = checkManifestDoc(JSON.parse(readFileSync(file)), id, file, f => readFileSync('public/' + f));
assert.deepEqual([...errors, ...warnings], []);
assert.ok(stats.tris < 9000 && stats.drawCalls === 2 && glb.length < 300000, `${stats.tris} triangles, ${stats.drawCalls} draws`);
assert.ok(Math.abs(stats.max[1] - hero.h) < .1 && stats.min[1] < -2);
const { issues } = await validateBytes(new Uint8Array(glb));
assert.equal(issues.numErrors + issues.numWarnings, 0);
const root = (await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(glb)).getRoot();
// Lit panes share the glass draw. A texel says which ones light up at night.
const glass = root.listMaterials().find(m => m.getEmissiveTexture()), uv = root.listMeshes().flatMap(m => m.listPrimitives()).find(p => p.getMaterial() === glass).getAttribute('TEXCOORD_0').getArray();
const lights = uv.filter((v, i) => i % 2 === 0 && v > .5).length;
assert.ok(lights > 800 && uv.length / 2 - lights > 500, `${lights} lit corners of ${uv.length / 2}`);
for (const node of root.listNodes().filter(n => n.getMesh())) {
  const total = node.getMesh().listPrimitives()[0].getIndices().getCount(), { standardCount = total } = node.getExtras();
  assert.ok(standardCount % 3 === 0 && standardCount <= total);
}

// Distant boxes cover the same sectors as the collision outlines.
const far = catalog.farShapes[id];
assert.deepEqual([far.length, catalog.skyline.walls[id].length], [meta.coll.length, meta.coll.length]);
for (const [i, [kind, cx, base, cz, w, h, d, ry]] of far.entries()) {
  const { pts, h: top } = meta.coll[i];
  assert.ok(kind === 'b' && Math.abs(base + h - top) < .02);
  const mean = k => pts.reduce((s, p) => s + p[k], 0) / 4, cs = Math.cos(ry), sn = Math.sin(ry);
  assert.ok(Math.hypot(mean(0) - cx, mean(1) - cz) < 1.5, `box ${i} centre`);
  // Same rotation as LandmarkAssembler.box. Every corner stays close to one corner of the outline.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const u = sx * w / 2, v = sz * d / 2, p = [cx + u * cs + v * sn, cz - u * sn + v * cs];
    assert.ok(Math.min(...pts.map(q => Math.hypot(q[0] - p[0], q[1] - p[1]))) < 2.6, `box ${i} corner`);
  }
}

// Woods on the hill, not paved land: the 10 m ground classes behind the building.
const sg = inflateRawSync(readFileSync('public/korea/sg_0_1.bin'));
assert.equal(sg.readUInt32LE(0), 0x47534b53);
for (const [px, pz] of [[10040, 17160], [10060, 17120], [10050, 17200], [10100, 17220]]) assert.equal(sg[8 + (pz - 16000) / 10 * 1600 + px / 10], 10, `woods at ${px}, ${pz}`);
assert.equal(sg[8 + (17160 - 16000) / 10 * 1600 + 1012], 0, 'the building site stays built-up');

const restore = localLandmarkFiles(), local = globalThis.fetch;
globalThis.fetch = async f => (f.url ?? f) === 'data/landmarks-meta.json' ? Response.json({ ...catalog, meta: [meta] }) : local(f);
let manager;
try {
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  const coll = new ChunkCollider(), ground = world.landmarkDemY[id];
  manager = createLandmarkManager({ scene: new Scene(), coll, origin, heightAt: () => ground, hasTerrainAt: () => true });
  const [building] = manager.entries;
  const at = (r, a) => ({ x: x + 70 - r * Math.cos(a * Math.PI / 180), z: z - r * Math.sin(a * Math.PI / 180) });
  await manager.ensureNear(building);
  manager.update(building);
  building.nearGroup.updateMatrixWorld(true);
  for (const a of [-20, 0, 14, 30]) {
    assert.ok(coll.push(at(80, a), .35, ground + .5), `street storeys at ${a}`);
    assert.ok(!coll.push(at(66, a), .35, ground + .5), `pavement at ${a}`);
  }
  // The terrace under the north wing is open, the rooms above it are not.
  assert.ok(!coll.push(at(80, 14), .35, ground + 10), 'open terrace');
  assert.ok(coll.push(at(80, 14), .35, ground + 22), 'rooms over the terrace');
  assert.ok(coll.push(at(80, -10), .35, ground + 10) && coll.push(at(85, 30), .35, ground + 10));
  const p = at(78, 12), [soffit] = new Raycaster(new Vector3(p.x, ground + 11, p.z), new Vector3(0, 1, 0)).intersectObject(building.nearGroup, true);
  assert.ok(soffit && Math.abs(soffit.point.y - ground - 17.7) < .1, 'soffit over the terrace');
} finally { manager?.dispose(); restore(); }
console.log(`[PASS] Pangyo IT Center, ${stats.tris} triangles, open terrace, road clearance and hill woods`);
