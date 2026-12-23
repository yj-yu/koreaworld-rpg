import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { inspectGlb, checkGlbStats, checkManifestDoc } from '../public/contribute/asset-checks.mjs';
import { hasAiPunct } from '../scripts/lib/ai-punct.mjs';

const PRE_INTEGRATION = process.argv.includes('--pre-integration');
const BATCH_PATH = 'scripts/regional-landmarks/batches/east-daegu-jeju-heritage-parks.json';
const EXPECTED_IDS = ['daegu-dodongseowon'];

const readJson = p => JSON.parse(readFileSync(p, 'utf8'));
const batchRaw = readFileSync(BATCH_PATH, 'utf8');
assert.ok(!hasAiPunct(batchRaw), `${BATCH_PATH}: contains forbidden punctuation`);
const batch = JSON.parse(batchRaw);
assert.equal(batch.batch, 'east-daegu-jeju-heritage-parks');
assert.equal(batch.testFile, 'tests/east-daegu-jeju-heritage-parks.mjs');
assert.deepEqual(batch.landmarks.map(l => l.hero.id), EXPECTED_IDS);

const worldStatic = readJson('public/data/world-static.json');
const metaDoc = readJson('public/data/landmarks-meta.json');
const treeClearDoc = readJson('public/data/landmark-tree-clear.json');
const en = readJson('public/i18n/en.json');
const existingIds = new Set((worldStatic.heroLandmarks || []).map(h => h.id));

const genRaw = readFileSync('scripts/gen-east-daegu-jeju-heritage-parks.mjs', 'utf8');
assert.ok(!hasAiPunct(genRaw), 'generator script contains forbidden punctuation');

function getMaterialCounts(glbBuf) {
  const jsonLen = glbBuf.readUInt32LE(12);
  const model = JSON.parse(glbBuf.toString('utf8', 20, 20 + jsonLen));
  const emissiveMats = (model.materials || []).filter(m => m.emissiveFactor?.some(v => v > 0)).length;
  return { emissiveMats, nonEmissiveMats: (model.materials || []).length - emissiveMats };
}

const summary = [];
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
  assert.ok(meta.yOff >= -0.8 && meta.yOff <= 0.2, `${id}: yOff=${meta.yOff} outside [-0.8, 0.2]`);
  assert.ok(i18n[hero.name] && i18n[hero.gu], `${id}: missing i18n keys`);
  assert.ok(Array.isArray(treeClear) && treeClear.length === 4, `${id}: invalid treeClear`);

  if (PRE_INTEGRATION) {
    assert.ok(!existingIds.has(id), `${id}: duplicate ID already exists in world-static.json`);
  }

  // Contribution manifest check
  const manPath = `contributions/assets/${id}.json`;
  const manRaw = readFileSync(manPath, 'utf8');
  assert.ok(!hasAiPunct(manRaw), `${manPath}: contains forbidden punctuation`);
  const man = JSON.parse(manRaw);
  const manCheck = checkManifestDoc(man, id, manPath, rel => readFileSync('public/' + rel));
  assert.equal(manCheck.errors.length, 0, `${manPath}: ${manCheck.errors.join('; ')}`);
  assert.equal(man.kind, 'landmark');
  assert.equal(man.license, 'CC-BY-SA-4.0');
  assert.equal(man.author, 'yj-yu');
  assert.ok(man.ownWork && man.noBrands && man.aiAssisted);
  assert.deepEqual(man.origin, [hero.lon, hero.lat], `${id}: origin must be [lon, lat]`);
  assert.deepEqual(man.files, [meta.glb]);

  // GLB validation, stats & budgets
  const glbBuf = readFileSync('public/' + meta.glb);
  const valReport = await validateBytes(glbBuf);
  assert.equal(valReport.issues.numErrors, 0, `${id}: gltf-validator errors`);
  assert.equal(valReport.issues.numWarnings, 0, `${id}: gltf-validator warnings`);

  const st = inspectGlb(glbBuf);
  const statsRes = checkGlbStats(st, 'landmark', meta.glb);
  assert.equal(statsRes.errors.length, 0, `${id}: checkGlbStats errors: ${statsRes.errors.join('; ')}`);
  assert.equal(statsRes.warnings.length, 0, `${id}: checkGlbStats warnings: ${statsRes.warnings.join('; ')}`);

  const { emissiveMats, nonEmissiveMats } = getMaterialCounts(glbBuf);
  const m = {
    drawCalls: st.drawCalls,
    triangles: st.tris,
    bytes: st.bytes,
    minX: st.min[0], maxX: st.max[0],
    minY: st.min[1], maxY: st.max[1],
    minZ: st.min[2], maxZ: st.max[2],
    spanX: st.max[0] - st.min[0],
    spanZ: st.max[2] - st.min[2],
    emissiveMats,
    nonEmissiveMats,
  };
  assert.ok(m.drawCalls >= 2 && m.drawCalls <= 3, `${id}: drawCalls=${m.drawCalls}`);
  assert.ok(m.triangles >= 2000 && m.triangles <= 20000, `${id}: triangles=${m.triangles}`);
  assert.ok(m.bytes <= 700000, `${id}: bytes=${m.bytes} > 700000`);
  assert.ok(m.emissiveMats >= 1 && m.nonEmissiveMats >= 1, `${id}: expected glow + non-glow materials`);
  assert.ok(m.minY >= -6.5 && m.minY <= -1.5, `${id}: minY=${m.minY} outside [-6.5, -1.5]`);
  assert.ok(Math.abs(m.maxY - hero.h) <= 0.4, `${id}: maxY=${m.maxY} vs hero.h=${hero.h}`);
  assert.ok(m.spanX >= 22 && m.spanZ >= 22, `${id}: span ${m.spanX.toFixed(1)}x${m.spanZ.toFixed(1)} < 22m`);
  const halfDiag = Math.hypot(m.spanX, m.spanZ) / 2;
  assert.ok(meta.r >= Math.ceil(halfDiag), `${id}: meta.r=${meta.r} < ${Math.ceil(halfDiag)}`);
  assert.ok(treeClear[2] >= Math.ceil(halfDiag), `${id}: treeClear radius ${treeClear[2]} < ${Math.ceil(halfDiag)}`);

  // Multi-box walkable collision bounds
  assert.ok(Array.isArray(meta.coll) && meta.coll.length >= 2, `${id}: expected >= 2 coll boxes`);
  assert.ok(JSON.stringify(meta.coll).length < 1500, `${id}: coll JSON exceeds 1500 chars`);
  let collArea = 0;
  for (const [x0, x1, z0, z1, ch] of meta.coll) {
    assert.ok(x0 < x1 && z0 < z1 && ch > 0, `${id}: invalid coll box`);
    assert.ok(x0 >= m.minX - 2 && x1 <= m.maxX + 2 && z0 >= m.minZ - 2 && z1 <= m.maxZ + 2, `${id}: coll box outside GLB bounds`);
    collArea += (x1 - x0) * (z1 - z0);
  }
  const ratio = collArea / (m.spanX * m.spanZ);
  assert.ok(ratio < 0.60, `${id}: coll area ratio ${(ratio * 100).toFixed(1)}% >= 60%`);

  // Post-integration registry checks
  if (!PRE_INTEGRATION) {
    const heroes = worldStatic.heroLandmarks.filter(h => h.id === id);
    assert.equal(heroes.length, 1, `${id}: expected 1 heroLandmarks entry`);
    assert.equal(heroes[0].name, hero.name);
    assert.equal(heroes[0].gu, hero.gu);
    assert.equal(typeof worldStatic.landmarkDemY[id], 'number', `${id}: missing landmarkDemY`);
    const metas = metaDoc.meta.filter(x => x.id === id);
    assert.equal(metas.length, 1, `${id}: expected 1 landmarks-meta entry`);
    assert.equal(metas[0].glb, meta.glb);
    assert.equal(en[hero.name], i18n[hero.name], `${id}: en.json mismatch for name`);
    assert.equal(en[hero.gu], i18n[hero.gu], `${id}: en.json mismatch for gu`);
    const hasCircle = (treeClearDoc.circles || []).some(c =>
      Math.abs(c[0] - hero.lat) < 0.001 && Math.abs(c[1] - hero.lon) < 0.001 && c[2] >= Math.floor(halfDiag)
    );
    assert.ok(hasCircle, `${id}: missing landmark-tree-clear circle`);
  }

  summary.push({
    id, tris: m.triangles, kb: +(m.bytes / 1024).toFixed(1),
    draws: m.drawCalls, minY: +m.minY.toFixed(2), maxY: +m.maxY.toFixed(2),
    span: `${m.spanX.toFixed(1)}x${m.spanZ.toFixed(1)}m`, collPct: +(ratio * 100).toFixed(1),
  });
}

console.log(`[PASS] M6 east-daegu-jeju-heritage-parks (${PRE_INTEGRATION ? 'pre-integration' : 'integrated'})`, summary);
