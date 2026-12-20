import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Box3, FrontSide, Raycaster, Vector3 } from 'three';
import { prepareLandmarkMaterial } from '../src/surface-highlights.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { inspectGlb, checkGlbStats, checkManifestDoc } from '../public/contribute/asset-checks.mjs';

const preIntegration = process.argv.includes('--pre-integration');
const FORBIDDEN_PUNCT_RE = /[\u2014\u2013\u00B7]/;
const HANGUL_RE = /[\uAC00-\uD7A3\u1100-\u11FF\u3130-\u318F]/;
const EXPECTED_IDS = ['ganghwa-bugeunri-dolmen', 'hwaseong-yunggeolleung', 'yeongwol-jangneung'];
const WATER_IDS = new Set(['hwaseong-yunggeolleung']);

const batchPath = 'scripts/regional-landmarks/batches/gyeonggi-gangwon-unesco-parks.json';
const batchRaw = readFileSync(batchPath, 'utf8');
assert.ok(!FORBIDDEN_PUNCT_RE.test(batchRaw), `${batchPath}: forbidden punctuation found`);
const batch = JSON.parse(batchRaw);
assert.equal(batch.batch, 'gyeonggi-gangwon-unesco-parks');
assert.equal(batch.testFile, 'tests/gyeonggi-gangwon-unesco-parks.mjs');
assert.deepEqual(batch.landmarks.map(l => l.hero.id), EXPECTED_IDS);

const worldStatic = JSON.parse(readFileSync('public/data/world-static.json', 'utf8'));
const landmarksMeta = JSON.parse(readFileSync('public/data/landmarks-meta.json', 'utf8')).meta;
const treeClear = JSON.parse(readFileSync('public/data/landmark-tree-clear.json', 'utf8')).circles;
const enJson = JSON.parse(readFileSync('public/i18n/en.json', 'utf8'));

function boxArea(c) {
  return Math.max(0, c[1] - c[0]) * Math.max(0, c[3] - c[2]);
}

const summary = [];
for (const entry of batch.landmarks) {
  const { hero, demY, meta, treeClear: tc, i18n } = entry;
  const id = hero.id;
  assert.equal(meta.id, id, `${id}: hero.id/meta.id mismatch`);
  assert.equal(hero.kr, 1, `${id}: kr must be 1`);
  assert.equal(hero.est, 1, `${id}: est must be 1`);
  assert.ok(Number.isFinite(demY) && demY >= -5 && demY <= 2000, `${id}: invalid demY=${demY}`);

  // Asset manifest checks
  const manPath = `contributions/assets/${id}.json`;
  const manRaw = readFileSync(manPath, 'utf8');
  assert.ok(!FORBIDDEN_PUNCT_RE.test(manRaw), `${manPath}: forbidden punctuation found`);
  const manifest = JSON.parse(manRaw);
  const manRes = checkManifestDoc(manifest, id, manPath, rel => readFileSync(`public/${rel}`));
  assert.equal(manRes.errors.length, 0, `${id}: checkManifestDoc errors: ${manRes.errors.join('; ')}`);
  assert.equal(manifest.kind, 'landmark');
  assert.equal(manifest.license, 'CC-BY-SA-4.0');
  assert.equal(manifest.ownWork, true);
  assert.equal(manifest.noBrands, true);
  assert.equal(manifest.aiAssisted, true);
  assert.deepEqual(manifest.files, [meta.glb]);
  assert.ok(Math.abs(manifest.origin[0] - hero.lon) < 1e-4 && Math.abs(manifest.origin[1] - hero.lat) < 1e-4, `${id}: origin must be [lon, lat]`);

  // GLB validator + budget + bounds + material separation checks
  const glbBuf = readFileSync(`public/${meta.glb}`);
  if (id === 'ganghwa-bugeunri-dolmen') {
    const {scene} = await new GLTFLoader().parseAsync(Uint8Array.from(glbBuf).buffer, '');
    scene.updateMatrixWorld();
    const stone = scene.children.find(o => o.material?.name === 'ganghwa_dolmen_panel');
    assert.ok(stone, 'missing Ganghwa stone');
    const bounds = new Box3(), v = new Vector3();
    const positions = stone.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      v.fromBufferAttribute(positions, i).applyMatrix4(stone.matrixWorld);
      if (Math.abs(v.x + 1.5) < 3.4 && Math.abs(v.z + 1.5) < 2.75 && v.y > .70) bounds.expandByPoint(v);
    }
    const size = bounds.getSize(new Vector3());
    assert.ok(Math.abs(size.x - 6.5) < .005 && Math.abs(size.z - 5.2) < .005);
    assert.ok(Math.abs(bounds.max.y - .68 - 2.6) < .005, 'height above soil');
    prepareLandmarkMaterial(stone.material, undefined, null, null, id);
    assert.equal(stone.material.defines.GANGHWA, 1);
    assert.ok(stone.material.userData.receiveShadow && stone.material.emissive.r > stone.material.emissive.b);
    scene.traverse(m => { if (m.isMesh) m.material.side = FrontSide; });
    const ray = (x,y,z,dx,dy,dz) => new Raycaster(new Vector3(x-1.5,y+.68,z-1.5),
      new Vector3(dx,dy,dz), 0, 5).intersectObject(scene,true).map(h => h.distance);
    const top = 3 - ray(0,3,0,0,-1,0)[0];
    const base = .1 + ray(0,.1,0,0,1,0)[0];
    assert.ok(base > 1.2 && Math.abs(top - base - 1.2) < .06, 'open chamber and cap thickness');
    // Just outside the protected area the turf must meet the park datum.
    for (const [x,z] of [[-4.4,0],[4.5,0],[0,3.5],[0,-3.5]]) {
      const y = .68 + 3 - ray(x,3,z,0,-1,0)[0] + meta.yOff;
      assert.ok(y <= .05, 'raised soil on the approach');
    }
    // A pedestrian with 0.4 m clearance can follow each path centre.
    for (const [l,r,a,b] of meta.coll) {
      assert.ok(!(a < 4.9 && b > 4.1 && l < 7.6 && r > -8.9), 'central walk blocked');
      assert.ok(!(l < 7.2 && r > 6.4 && a < 10.6 && b > -1.9), 'east loop blocked');
    }
    for (const side of [-1,1]) {
      assert.equal(ray(0,.65,0,side,0,0).length,0,'chamber open along its length');
      const [gap] = ray(0,.65,0,0,0,side);
      assert.ok(gap > .45 && gap < .75, 'two separated slabs');
      const bearing = side*.89-.27;
      const [,support] = ray(0,3,bearing,0,-1,0);
      const underside = ray(0,.6,bearing,0,1,0).at(-1);
      assert.ok(3-support >= .6+underside, 'support reaches cap');
    }
  }
  const report = await validateBytes(glbBuf);
  assert.equal(report.issues.numErrors, 0, `${id}: gltf-validator errors`);
  assert.equal(report.issues.numWarnings, 0, `${id}: gltf-validator warnings`);

  const stats = inspectGlb(glbBuf);
  const statRes = checkGlbStats(stats, 'landmark', `public/${meta.glb}`);
  assert.equal(statRes.errors.length, 0, `${id}: checkGlbStats errors: ${statRes.errors.join('; ')}`);

  const [minX, minY, minZ] = stats.min;
  const [maxX, maxY, maxZ] = stats.max;
  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;
  const halfDiag = Math.hypot(spanX, spanZ) / 2;
  if (id === 'ganghwa-bugeunri-dolmen') {
    assert.equal(stats.drawCalls, 2);
    assert.equal(stats.textures.length, 0);
  }
  assert.ok(stats.tris >= 1200 && stats.tris <= 20000, `${id}: tris=${stats.tris} out of [1200, 20000]`);
  assert.ok(glbBuf.length <= 700000, `${id}: bytes=${glbBuf.length} > 700000`);
  assert.ok(stats.drawCalls >= 2 && stats.drawCalls <= 3, `${id}: drawCalls=${stats.drawCalls} out of [2, 3]`);
  assert.ok(spanX >= 22 || spanZ >= 22, `${id}: footprint ${spanX.toFixed(1)}x${spanZ.toFixed(1)}m < 22m`);
  assert.ok(minY >= -6.5 && minY <= 0.05, `${id}: minY=${minY} outside [-6.5, 0.05]`);
  assert.ok(Math.abs(maxY - hero.h) <= 0.5, `${id}: maxY=${maxY.toFixed(2)} vs hero.h=${hero.h}`);

  const gltfJson = JSON.parse(glbBuf.toString('utf8', 20, 20 + glbBuf.readUInt32LE(12)));
  const mats = gltfJson.materials || [];
  assert.equal(mats.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 emissive material`);
  if (WATER_IDS.has(id)) {
    const hasWater = mats.some(m => !m.emissiveFactor?.some(v => v > 0) && (m.pbrMetallicRoughness?.roughnessFactor ?? 1) <= 0.25);
    assert.ok(hasWater, `${id}: expected glossy non-emissive water material`);
  }

  // Meta, collision bounds, walkability, and i18n checks
  assert.ok(meta.approxFacade && meta.approxDims && meta.far === false && meta.emissiveNight > 0);
  assert.ok(meta.r >= Math.ceil(halfDiag), `${id}: meta.r=${meta.r} < ceil(halfDiag)=${Math.ceil(halfDiag)}`);
  assert.ok(meta.yOff >= -0.8 && meta.yOff <= 0.2, `${id}: meta.yOff=${meta.yOff} outside [-0.8, 0.2]`);
  assert.ok(Array.isArray(meta.coll) && meta.coll.length >= 1 && JSON.stringify(meta.coll).length < 1500, `${id}: invalid meta.coll`);
  let collArea = 0;
  for (const box of meta.coll) {
    assert.ok(box[0] < box[1] && box[2] < box[3] && box[4] > 0, `${id}: degenerate coll box`);
    assert.ok(box[0] >= minX - 2.0 && box[1] <= maxX + 2.0 && box[2] >= minZ - 2.0 && box[3] <= maxZ + 2.0, `${id}: coll box exceeds GLB bounds`);
    collArea += boxArea(box);
  }
  assert.ok(collArea / (spanX * spanZ) < 0.85, `${id}: coll area blocks >= 85% of park footprint`);
  assert.ok(Array.isArray(tc) && tc.length === 4 && tc[2] >= Math.ceil(halfDiag), `${id}: invalid treeClear`);

  for (const key of [hero.name, hero.gu]) {
    const tr = i18n[key];
    assert.ok(typeof tr === 'string' && tr.trim().length > 0 && !HANGUL_RE.test(tr), `${id}: invalid i18n for "${key}"`);
    assert.ok(!FORBIDDEN_PUNCT_RE.test(key) && !FORBIDDEN_PUNCT_RE.test(tr), `${id}: forbidden punctuation in i18n`);
  }

  if (preIntegration) {
    assert.equal(worldStatic.heroLandmarks.filter(h => h.id === id).length, 0, `${id}: already present in world-static.json`);
  } else {
    assert.equal(worldStatic.heroLandmarks.filter(h => h.id === id).length, 1, `${id}: missing from world-static.json`);
    assert.equal(typeof worldStatic.landmarkDemY[id], 'number', `${id}: missing landmarkDemY`);
    assert.equal(landmarksMeta.filter(m => m.id === id).length, 1, `${id}: missing from landmarks-meta.json`);
    assert.ok(treeClear.some(c => Math.abs(c[0] - hero.lat) < 0.001 && Math.abs(c[1] - hero.lon) < 0.001 && c[2] >= Math.floor(halfDiag)), `${id}: missing tree-clear circle`);
    assert.equal(enJson[hero.name], i18n[hero.name], `${id}: en.json missing name translation`);
    assert.equal(enJson[hero.gu], i18n[hero.gu], `${id}: en.json missing gu translation`);
  }

  summary.push({ id, tris: stats.tris, bytes: glbBuf.length, draws: stats.drawCalls, y: `${minY.toFixed(2)}..${maxY.toFixed(2)}m` });
}

console.log(`[PASS] M5 Gyeonggi-Gangwon UNESCO heritage parks (${preIntegration ? 'pre-integration' : 'full'})`, summary);
