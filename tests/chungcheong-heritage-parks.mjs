import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { hasAiPunct } from '../scripts/lib/ai-punct.mjs';

const preIntegration = process.argv.includes('--pre-integration');
const readJson = p => JSON.parse(readFileSync(p, 'utf8'));

const BATCH_PATH = 'scripts/regional-landmarks/batches/chungcheong-heritage-parks.json';
const EXPECTED_IDS = [
  'buyeo-gungnamji-poryongjeong',
  'gongju-muryeong-royal-tombs',
  'nonsan-donamseowon',
  'danyang-dodamsambong',
];

const batchRaw = readFileSync(BATCH_PATH, 'utf8');
assert.equal(hasAiPunct(batchRaw), false, `${BATCH_PATH}: forbidden punctuation found`);
const batch = JSON.parse(batchRaw);
assert.equal(batch.batch, 'chungcheong-heritage-parks');
assert.equal(batch.testFile, 'tests/chungcheong-heritage-parks.mjs');
assert.deepEqual(batch.landmarks.map(l => l.hero.id), EXPECTED_IDS);

for (const filePath of ['scripts/gen-chungcheong-heritage-parks.mjs', 'tests/chungcheong-heritage-parks.mjs']) {
  assert.equal(hasAiPunct(readFileSync(filePath, 'utf8')), false, `${filePath}: forbidden punctuation found`);
}

const worldStatic = readJson('public/data/world-static.json');
const landmarksMeta = readJson('public/data/landmarks-meta.json');
const treeClearDoc = readJson('public/data/landmark-tree-clear.json');
const en = readJson('public/i18n/en.json');

const results = [];

for (const entry of batch.landmarks) {
  const { hero, demY, meta, treeClear, i18n } = entry;
  const id = hero.id;
  assert.equal(meta.id, id);
  assert.equal(hero.kr, 1);
  assert.equal(hero.est, 1);
  assert.ok(Number.isFinite(demY) && demY >= -5 && demY <= 2000, `${id}: invalid demY ${demY}`);
  assert.equal(meta.far, false);
  assert.equal(meta.approxFacade, true);
  assert.equal(meta.approxDims, true);
  assert.ok(meta.emissiveNight > 0, `${id}: emissiveNight must be > 0`);
  assert.equal(meta.glb, `models/heroes/${id}.glb`);
  assert.ok(meta.yOff >= -1.2 && meta.yOff <= 0.5, `${id}: yOff ${meta.yOff} out of bounds`);
  assert.ok(Array.isArray(meta.coll) && meta.coll.length >= 1, `${id}: coll must be non-empty`);
  assert.ok(JSON.stringify(meta.coll).length < 1500, `${id}: serialized coll >= 1500 bytes`);
  assert.ok(Array.isArray(treeClear) && treeClear.length === 4 && treeClear[2] > 0, `${id}: invalid treeClear`);
  assert.ok(typeof i18n[hero.name] === 'string' && i18n[hero.name].trim(), `${id}: missing i18n for name`);
  assert.ok(typeof i18n[hero.gu] === 'string' && i18n[hero.gu].trim(), `${id}: missing i18n for gu`);

  const contribPath = `contributions/assets/${id}.json`;
  const contribRaw = readFileSync(contribPath, 'utf8');
  assert.equal(hasAiPunct(contribRaw), false, `${contribPath}: forbidden punctuation found`);
  const contrib = JSON.parse(contribRaw);
  assert.equal(contrib.id, id);
  assert.equal(contrib.kind, 'landmark');
  assert.equal(contrib.license, 'CC-BY-SA-4.0');
  assert.equal(contrib.ownWork, true);
  assert.equal(contrib.noBrands, true);
  assert.equal(contrib.aiAssisted, true);
  assert.deepEqual(contrib.files, [meta.glb]);
  assert.ok(Math.abs(contrib.origin[0] - hero.lon) < 1e-4 && Math.abs(contrib.origin[1] - hero.lat) < 1e-4, `${id}: origin mismatch`);

  const glbPath = `public/${meta.glb}`;
  const glb = readFileSync(glbPath);
  const report = await validateBytes(new Uint8Array(glb));
  assert.equal(report.issues.numErrors, 0, `${id}: gltf-validator errors`);
  assert.equal(report.issues.numWarnings, 0, `${id}: gltf-validator warnings`);

  const vaOut = JSON.parse(execFileSync(process.execPath, [
    'scripts/validate-assets.mjs', '--file', glbPath, '--kind', 'landmark', '--json',
  ], { encoding: 'utf8' }));
  assert.equal(vaOut.errors.length, 0, `${id}: validate-assets errors: ${vaOut.errors.join('; ')}`);
  assert.equal(vaOut.warnings.length, 0, `${id}: validate-assets warnings: ${vaOut.warnings.join('; ')}`);

  const model = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const draws = model.meshes.flatMap(m => m.primitives);
  const triangles = draws.reduce((sum, p) => sum + model.accessors[p.indices].count / 3, 0);
  const expectedDraws = 2; // the pond and the river are drawn by the game, not by the models
  assert.equal(draws.length, expectedDraws, `${id}: expected ${expectedDraws} draw calls`);
  assert.ok(triangles >= 1200 && triangles <= 20000, `${id}: triangles ${triangles} out of range`);
  assert.ok(glb.length <= 700000, `${id}: size ${glb.length} exceeds 700 KB`);
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 glow material`);

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const node of model.nodes) {
    const a = model.accessors[model.meshes[node.mesh].primitives[0].attributes.POSITION];
    const scale=node.scale || [1,1,1];
    minX = Math.min(minX, a.min[0]*scale[0]); maxX = Math.max(maxX, a.max[0]*scale[0]);
    minY = Math.min(minY, a.min[1]*scale[1]); maxY = Math.max(maxY, a.max[1]*scale[1]);
    minZ = Math.min(minZ, a.min[2]*scale[2]); maxZ = Math.max(maxZ, a.max[2]*scale[2]);
  }
  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;
  assert.ok(spanX >= 22 || spanZ >= 22, `${id}: footprint ${spanX.toFixed(1)}x${spanZ.toFixed(1)} too small`);
  assert.ok(minY >= -6.5 && minY <= -1.5, `${id}: terrain plinth skirt minY=${minY} outside [-6.5, -1.5]`);
  assert.ok(Math.abs(maxY - hero.h) <= 0.5, `${id}: maxY=${maxY} differs from hero.h=${hero.h}`);
  assert.ok(meta.r >= Math.ceil(Math.hypot(spanX, spanZ) / 2), `${id}: meta.r=${meta.r} too small`);
  if (id === 'buyeo-gungnamji-poryongjeong') {
    assert.ok(maxZ > 65 && meta.r > maxZ, 'the bridge reaches the south shore');
    assert.deepEqual(meta.groundOffset, [26, 12, 1.25], 'the bridge meets the bank and the lawn stands just over the levelled island');
    assert.ok(meta.plat.some(p => p.h > 1.15 && p.pts.some(q => q[1] > 70)), 'walkable bridge deck above the water');
  }
  if (id === 'danyang-dodamsambong') assert.ok(spanZ > 95 && spanX > 50, 'three rocks in a north to south row');
  for (const [cx0, cx1, cz0, cz1] of meta.coll) {
    assert.ok(cx0 >= minX - 2 && cx1 <= maxX + 2 && cz0 >= minZ - 2 && cz1 <= maxZ + 2, `${id}: coll box outside GLB bounds`);
  }

  const wsHeroes = worldStatic.heroLandmarks.filter(h => h.id === id);
  const lmEntries = landmarksMeta.meta.filter(m => m.id === id);
  if (preIntegration) {
    assert.equal(wsHeroes.length, 0, `${id}: unexpected duplicate already in world-static.json`);
    assert.equal(lmEntries.length, 0, `${id}: unexpected duplicate already in landmarks-meta.json`);
  } else {
    assert.equal(wsHeroes.length, 1, `${id}: expected 1 entry in world-static.json`);
    assert.equal(typeof worldStatic.landmarkDemY[id], 'number', `${id}: missing landmarkDemY`);
    assert.equal(lmEntries.length, 1, `${id}: expected 1 entry in landmarks-meta.json`);
    assert.equal(en[hero.name], i18n[hero.name], `${id}: en.json mismatch for name`);
    assert.equal(en[hero.gu], i18n[hero.gu], `${id}: en.json mismatch for gu`);
    const hasCircle = treeClearDoc.circles.some(c => Math.abs(c[0] - hero.lat) < 0.001 && Math.abs(c[1] - hero.lon) < 0.001);
    assert.ok(hasCircle, `${id}: missing landmark-tree-clear circle`);
  }

  results.push({ id, tris: triangles, kb: +(glb.length / 1024).toFixed(1), draws: draws.length, h: +maxY.toFixed(2) });
}

console.log(`[PASS] Chungcheong heritage parks (${preIntegration ? 'pre-integration' : 'integrated'})`, results);
