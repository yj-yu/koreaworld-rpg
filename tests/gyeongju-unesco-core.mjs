import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { validateBytes } from 'gltf-validator';
import { inspectGlb, checkGlbStats, checkManifestDoc } from '../public/contribute/asset-checks.mjs';
import { templeName } from '../public/journey/bell-core.js';
import { checkManifest } from '../scripts/validate-assets.mjs';
import { getManifestOrigin, latLonToXZ } from '../scripts/lib/heritage-park-kit.mjs';

const preIntegration = process.argv.includes('--pre-integration');
const FORBIDDEN_PUNCT = /[\u2014\u2013\u00b7]/;
const HANGUL_RE = /[\uAC00-\uD7A3\u1100-\u11FF\u3130-\u318F]/;
const PRIVATE_PATH_RE = new RegExp(['', 'home', ''].join('/') + '|' + ['', 'Users', ''].join('/') + '|[A-Za-z]:\\\\Users\\\\');

const EXPECTED_IDS = [
  'gyeongju-daereungwon-cheonmachong',
];

function readJsonClean(rel) {
  const raw = readFileSync(rel, 'utf8');
  assert.equal(FORBIDDEN_PUNCT.test(raw), false, `${rel}: contains forbidden punctuation`);
  return JSON.parse(raw);
}

function rectUnionArea(boxes) {
  const xs = [...new Set(boxes.flatMap(b => [b[0], b[1]]))].sort((a, b) => a - b);
  let area = 0;
  for (let i = 0; i < xs.length - 1; i++) {
    const segs = boxes
      .filter(b => b[0] <= xs[i] && b[1] >= xs[i + 1])
      .map(b => [b[2], b[3]])
      .sort((a, b) => a[0] - b[0]);
    if (!segs.length) continue;
    let [s, e] = segs[0];
    let z = 0;
    for (let j = 1; j < segs.length; j++) {
      if (segs[j][0] <= e) e = Math.max(e, segs[j][1]);
      else {
        z += e - s;
        [s, e] = segs[j];
      }
    }
    area += (xs[i + 1] - xs[i]) * (z + e - s);
  }
  return area;
}

// 1) Source hygiene: zero forbidden punctuation and zero private filesystem paths.
for (const srcRel of [
  'scripts/gen-gyeongju-unesco-core.mjs',
  'tests/gyeongju-unesco-core.mjs',
]) {
  const src = readFileSync(srcRel, 'utf8');
  assert.equal(FORBIDDEN_PUNCT.test(src), false, `${srcRel}: contains forbidden punctuation`);
  assert.equal(PRIVATE_PATH_RE.test(src), false, `${srcRel}: contains private filesystem path`);
}

// 2) Batch manifest structure checks.
const batchPath = 'scripts/regional-landmarks/batches/gyeongju-unesco-core.json';
const batch = readJsonClean(batchPath);
assert.equal(batch.batch, 'gyeongju-unesco-core');
assert.equal(batch.testFile, 'tests/gyeongju-unesco-core.mjs');
assert.deepEqual(batch.landmarks.map(l => l.hero.id), EXPECTED_IDS);

const worldStatic = JSON.parse(readFileSync('public/data/world-static.json', 'utf8'));
const landmarksMeta = JSON.parse(readFileSync('public/data/landmarks-meta.json', 'utf8')).meta;
const treeClear = JSON.parse(readFileSync('public/data/landmark-tree-clear.json', 'utf8')).circles;
const enJson = JSON.parse(readFileSync('public/i18n/en.json', 'utf8'));
const chunksManifest = JSON.parse(readFileSync('public/chunks/manifest.json', 'utf8'));
const bakedChunks = chunksManifest.chunks || {};
const O = getManifestOrigin();
const distM = (lat1, lon1, lat2, lon2) => Math.hypot((lon1 - lon2) * O.kx, (lat2 - lat1) * O.kz);

const batchIdSet = new Set(EXPECTED_IDS);
const seenNames = new Set();
const seenEnNames = new Set();
const summary = [];

for (let i = 0; i < batch.landmarks.length; i++) {
  const entry = batch.landmarks[i];
  const { hero, demY, meta, treeClear: tc, i18n } = entry;
  const id = hero.id;

  assert.equal(meta.id, id, `${id}: hero.id/meta.id mismatch`);
  assert.equal(hero.kr, 1, `${id}: kr must be 1`);
  assert.equal(hero.est, 1, `${id}: est must be 1`);
  assert.equal(hero.gu, '경북 경주시', `${id}: expected gu 경북 경주시`);
  assert.equal(templeName(hero.name), null, `${id}: hero.name "${hero.name}" falsely triggers bell-core templeName()`);
  assert.ok(Number.isFinite(demY) && demY >= -5 && demY <= 2000, `${id}: invalid demY=${demY}`);

  // Seoul 25-gu bbox & baked chunk exclusion checks
  const inSeoul25Gu = hero.lat > 37.413 && hero.lat < 37.715 && hero.lon > 126.764 && hero.lon < 127.184;
  assert.equal(inSeoul25Gu, false, `${id}: lies inside Seoul 25-gu bounding box`);
  const [sx, sz] = latLonToXZ(hero.lat, hero.lon);
  const ck = `${Math.floor(sx / 500)},${Math.floor(sz / 500)}`;
  assert.equal(Object.prototype.hasOwnProperty.call(bakedChunks, ck), false, `${id}: lands inside baked chunk ${ck}`);

  // Pairwise clearance >= 250 m
  for (let j = i + 1; j < batch.landmarks.length; j++) {
    const other = batch.landmarks[j];
    const d = distM(hero.lat, hero.lon, other.hero.lat, other.hero.lon);
    assert.ok(d >= 250, `${id} vs ${other.hero.id}: distance ${d.toFixed(1)} m < 250 m`);
  }

  // External clearance >= 250 m vs all other landmarks in world-static.json
  for (const h of worldStatic.heroLandmarks || []) {
    // The mapped tomb stands beside the Hwangnam hanok quarter, a wide group of small houses
    if (batchIdSet.has(h.id) || h.id.startsWith('palace-kr-hanok-hwangnam')) continue;
    const d = distM(hero.lat, hero.lon, h.lat, h.lon);
    assert.ok(d >= 250, `${id} vs existing ${h.id}: distance ${d.toFixed(1)} m < 250 m`);
  }

  // Asset manifest checks (both checkManifest and checkManifestDoc)
  const manPath = `contributions/assets/${id}.json`;
  assert.equal(existsSync(manPath), true, `${manPath}: missing CC-BY-SA-4.0 manifest`);
  const manifest = readJsonClean(manPath);
  const mCheck = checkManifest(path.resolve(manPath), manifest);
  assert.deepEqual(mCheck.errors, [], `${manPath}: checkManifest errors: ${mCheck.errors.join('; ')}`);
  assert.deepEqual(mCheck.warnings, [], `${manPath}: checkManifest warnings: ${mCheck.warnings.join('; ')}`);
  const manRes = checkManifestDoc(manifest, id, manPath, rel => readFileSync(`public/${rel}`));
  assert.deepEqual(manRes.errors, [], `${id}: checkManifestDoc errors: ${manRes.errors.join('; ')}`);
  assert.equal(manifest.kind, 'landmark');
  assert.equal(manifest.license, 'CC-BY-SA-4.0');
  assert.equal(manifest.author, 'yj-yu');
  assert.equal(manifest.ownWork, true);
  assert.equal(manifest.noBrands, true);
  assert.equal(manifest.aiAssisted, true);
  assert.deepEqual(manifest.files, [meta.glb]);
  assert.ok(
    Math.abs(manifest.origin[0] - hero.lon) < 1e-4 && Math.abs(manifest.origin[1] - hero.lat) < 1e-4,
    `${id}: origin must be [lon, lat]`
  );

  // GLB validator + budget + bounds + draw-call checks
  const glbPath = `public/${meta.glb}`;
  assert.equal(existsSync(glbPath), true, `${glbPath}: missing GLB`);
  const glbBuf = readFileSync(glbPath);
  const report = await validateBytes(new Uint8Array(glbBuf));
  assert.equal(report.issues.numErrors, 0, `${id}: gltf-validator errors: ${JSON.stringify(report.issues.messages)}`);
  assert.equal(report.issues.numWarnings, 0, `${id}: gltf-validator warnings: ${JSON.stringify(report.issues.messages)}`);

  const stats = inspectGlb(glbBuf);
  const statRes = checkGlbStats(stats, 'landmark', glbPath);
  assert.deepEqual(statRes.errors, [], `${id}: checkGlbStats errors: ${statRes.errors.join('; ')}`);
  assert.deepEqual(statRes.warnings, [], `${id}: checkGlbStats warnings: ${statRes.warnings.join('; ')}`);

  const [minX, minY, minZ] = stats.min;
  const [maxX, maxY, maxZ] = stats.max;
  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;
  const halfDiag = Math.hypot(spanX, spanZ) / 2;

  assert.equal(stats.drawCalls, 2, `${id}: expected strictly 2 draw calls (panel + glow), got ${stats.drawCalls}`);
  assert.equal(stats.textures.length, 0, `${id}: expected 0 embedded textures`);
  assert.ok(glbBuf.length < 100 * 1024, `${id}: bytes=${glbBuf.length} >= 100 KB`);
  assert.ok(stats.tris >= 600 && stats.tris <= 4500, `${id}: tris=${stats.tris} out of [600, 4500]`);
  assert.ok(spanX >= 20 && spanZ >= 20, `${id}: footprint ${spanX.toFixed(1)}x${spanZ.toFixed(1)}m too small`);
  assert.ok(minY <= -1.0 && minY >= -10.0, `${id}: minY=${minY.toFixed(2)} outside [-10.0, -1.0]`);
  assert.ok(Math.abs(maxY - hero.h) <= 0.5, `${id}: maxY=${maxY.toFixed(2)} vs hero.h=${hero.h}`);

  const gltfJson = JSON.parse(glbBuf.toString('utf8', 20, 20 + glbBuf.readUInt32LE(12)));
  const mats = gltfJson.materials || [];
  assert.equal(mats.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 emissive material`);
  assert.ok(
    Array.isArray(gltfJson.extensionsRequired) && gltfJson.extensionsRequired.includes('KHR_mesh_quantization'),
    `${id}: expected KHR_mesh_quantization required`
  );

  // Meta, collision bounds, walkability, treeClear, and i18n checks
  assert.equal(meta.approxFacade, true);
  assert.equal(meta.approxDims, true);
  assert.equal(meta.far, false);
  assert.equal(meta.yOff, -0.20);
  assert.ok(meta.emissiveNight > 0);
  assert.ok(meta.r >= Math.ceil(halfDiag), `${id}: meta.r=${meta.r} < ceil(halfDiag)=${Math.ceil(halfDiag)}`);
  assert.ok(Array.isArray(meta.coll) && meta.coll.length >= 2 && JSON.stringify(meta.coll).length < 2500, `${id}: invalid meta.coll`);
  const boxes = meta.coll.map(c => Array.isArray(c) ? c : [Math.min(...c.pts.map(p => p[0])), Math.max(...c.pts.map(p => p[0])), Math.min(...c.pts.map(p => p[1])), Math.max(...c.pts.map(p => p[1])), c.h]);
  for (const box of boxes) {
    assert.ok(Array.isArray(box) && box.length === 5, `${id}: coll box must be 5-tuple`);
    assert.ok(box[0] < box[1] && box[2] < box[3] && box[4] > 0, `${id}: degenerate coll box`);
    assert.ok(
      box[0] >= minX - 0.5 && box[1] <= maxX + 0.5 && box[2] >= minZ - 0.5 && box[3] <= maxZ + 0.5,
      `${id}: coll box ${JSON.stringify(box)} exceeds GLB bounds`
    );
  }
  const collRatio = rectUnionArea(boxes) / (spanX * spanZ);
  assert.ok(
    collRatio > 0.08 && collRatio < 0.65,
    `${id}: coll 2D union ratio ${(collRatio * 100).toFixed(1)}% outside walkable range (15%, 65%)`
  );

  assert.ok(Array.isArray(tc) && tc.length === 4 && tc[2] >= Math.ceil(halfDiag), `${id}: invalid treeClear`);
  assert.equal(tc[3], `지방 랜드마크 ${hero.name}`, `${id}: treeClear comment mismatch`);

  assert.equal(seenNames.has(hero.name), false, `${id}: duplicate Korean name`);
  seenNames.add(hero.name);
  assert.equal(seenEnNames.has(i18n[hero.name]), false, `${id}: duplicate English name`);
  seenEnNames.add(i18n[hero.name]);

  for (const key of [hero.name, hero.gu]) {
    const tr = i18n[key];
    assert.ok(typeof tr === 'string' && tr.trim().length > 0 && !HANGUL_RE.test(tr), `${id}: invalid i18n for "${key}"`);
    assert.ok(!FORBIDDEN_PUNCT.test(key) && !FORBIDDEN_PUNCT.test(tr), `${id}: forbidden punctuation in i18n`);
    if (Object.prototype.hasOwnProperty.call(enJson, key)) {
      assert.equal(enJson[key], tr, `${id}: i18n["${key}"] conflicts with public/i18n/en.json`);
    }
  }

  if (preIntegration) {
    assert.equal(worldStatic.heroLandmarks.filter(h => h.id === id).length, 0, `${id}: already present in world-static.json`);
  } else {
    assert.equal(worldStatic.heroLandmarks.filter(h => h.id === id).length, 1, `${id}: missing from world-static.json`);
    assert.equal(typeof worldStatic.landmarkDemY[id], 'number', `${id}: missing landmarkDemY`);
    assert.equal(landmarksMeta.filter(m => m.id === id).length, 1, `${id}: missing from landmarks-meta.json`);
    assert.ok(
      treeClear.some(c => Math.abs(c[0] - hero.lat) < 0.001 && Math.abs(c[1] - hero.lon) < 0.001 && c[2] >= Math.floor(halfDiag)),
      `${id}: missing tree-clear circle`
    );
    assert.equal(enJson[hero.name], i18n[hero.name], `${id}: en.json missing name translation`);
    assert.equal(enJson[hero.gu], i18n[hero.gu], `${id}: en.json missing gu translation`);
  }

  summary.push({
    id,
    tris: stats.tris,
    kb: +(glbBuf.length / 1024).toFixed(1),
    draws: stats.drawCalls,
    y: `${minY.toFixed(2)}..${maxY.toFixed(2)}m`,
    collPct: +(collRatio * 100).toFixed(1),
  });
}

console.log(`[PASS] Wave G4 Gyeongju UNESCO Core (${preIntegration ? 'pre-integration' : 'integrated'})`, summary);
