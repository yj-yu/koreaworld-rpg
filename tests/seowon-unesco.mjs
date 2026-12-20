import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { validateBytes } from 'gltf-validator';
import { inspectGlb, checkGlbStats, checkManifestDoc } from '../public/contribute/asset-checks.mjs';
import { templeName } from '../public/journey/bell-core.js';
import { checkManifest } from '../scripts/validate-assets.mjs';
import { getManifestOrigin, latLonToXZ } from '../scripts/lib/heritage-park-kit.mjs';

const preIntegration = process.argv.includes('--pre-integration');
const FORBIDDEN_PUNCT = /[\u2014\u2013\u00B7]/;
const HANGUL_RE = /[\uAC00-\uD7A3\u1100-\u11FF\u3130-\u318F]/;
const PRIVATE_PATH_RE = new RegExp(['', 'home', ''].join('/') + '|' + ['', 'Users', ''].join('/') + '|[A-Za-z]:\\\\Users\\\\');

const EXPECTED_SITES = [
  { id: 'hamyang-namgyeseowon', gu: '경남 함양군', enGu: 'Hamyang, Gyeongnam', maxSkirtY: -6.2, yOff: 0.025, ry: 0 },
  { id: 'gyeongju-oksanseowon', gu: '경북 경주시', enGu: 'Gyeongju, Gyeongbuk', maxSkirtY: -6.0, yOff: 0.025, ry: -1.345 },
  { id: 'jangseong-piramseowon', gu: '전남 장성군', enGu: 'Jangseong, Jeonnam', maxSkirtY: -6.0, yOff: 0.025, ry: 0 },
  { id: 'jeongeup-museongseowon', gu: '전북 정읍시', enGu: 'Jeongeup, Jeonbuk', maxSkirtY: -6.0, yOff: 0.025, ry: 0.644 },
];
const SPEC_BY_ID = new Map(EXPECTED_SITES.map(s => [s.id, s]));

// Hygiene check on generator, test, and batch manifest sources
for (const srcRel of [
  'scripts/gen-seowon-unesco.mjs',
  'tests/seowon-unesco.mjs',
  'scripts/regional-landmarks/batches/seowon-unesco.json',
]) {
  const src = readFileSync(srcRel, 'utf8');
  assert.equal(FORBIDDEN_PUNCT.test(src), false, `${srcRel}: contains forbidden punctuation`);
  assert.equal(PRIVATE_PATH_RE.test(src), false, `${srcRel}: contains private filesystem path`);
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

const batchPath = 'scripts/regional-landmarks/batches/seowon-unesco.json';
const batch = JSON.parse(readFileSync(batchPath, 'utf8'));
assert.equal(batch.batch, 'seowon-unesco');
assert.equal(batch.testFile, 'tests/seowon-unesco.mjs');
assert.deepEqual(batch.landmarks.map(l => l.hero.id), EXPECTED_SITES.map(s => s.id));

const worldStatic = JSON.parse(readFileSync('public/data/world-static.json', 'utf8'));
const landmarksMeta = JSON.parse(readFileSync('public/data/landmarks-meta.json', 'utf8')).meta;
const pads = JSON.parse(readFileSync('public/data/korea-atlas.json','utf8')).cfg.pads;
const treeClear = JSON.parse(readFileSync('public/data/landmark-tree-clear.json', 'utf8')).circles;
const enJson = JSON.parse(readFileSync('public/i18n/en.json', 'utf8'));
const chunksManifest = JSON.parse(readFileSync('public/chunks/manifest.json', 'utf8'));
const bakedChunks = chunksManifest.chunks || {};
const O = getManifestOrigin();
const distM = (lat1, lon1, lat2, lon2) => Math.hypot((lon1 - lon2) * O.kx, (lat2 - lat1) * O.kz);

const batchIdSet = new Set(EXPECTED_SITES.map(s => s.id));
const seenNames = new Set();
const seenEnNames = new Set();
let minExternalClearance = Infinity;
let minPairwiseClearance = Infinity;
const summary = [];

for (let i = 0; i < batch.landmarks.length; i++) {
  const entry = batch.landmarks[i];
  const { hero, demY, meta, treeClear: tc, i18n } = entry;
  const id = hero.id;
  const spec = SPEC_BY_ID.get(id);
  assert.ok(spec, `${id}: unexpected landmark id`);

  // Hero & spatial contract
  assert.equal(meta.id, id, `${id}: hero.id/meta.id mismatch`);
  assert.equal(hero.kr, 1, `${id}: kr must be 1`);
  assert.equal(hero.est, 1, `${id}: est must be 1`);
  assert.equal(hero.gu, spec.gu, `${id}: gu mismatch`);
  assert.equal(hero.gu.startsWith('서울'), false, `${id}: gu must be outside Seoul`);
  assert.equal(templeName(hero.name), null, `${id}: hero.name "${hero.name}" must return null from templeName()`);
  assert.ok(Number.isFinite(demY) && demY >= -5 && demY <= 2000, `${id}: invalid demY=${demY}`);

  const inSeoul25Gu = hero.lat > 37.413 && hero.lat < 37.715 && hero.lon > 126.764 && hero.lon < 127.184;
  assert.equal(inSeoul25Gu, false, `${id}: coordinates lie inside Seoul 25-gu bbox`);
  const [sx, sz] = latLonToXZ(hero.lat, hero.lon);
  const ck = `${Math.floor(sx / 500)},${Math.floor(sz / 500)}`;
  assert.equal(Object.prototype.hasOwnProperty.call(bakedChunks, ck), false, `${id}: lands inside baked chunk ${ck}`);

  assert.equal(seenNames.has(hero.name), false, `${id}: duplicate Korean name`);
  seenNames.add(hero.name);

  // CC-BY-SA-4.0 manifest checks
  const manPath = `contributions/assets/${id}.json`;
  assert.equal(existsSync(manPath), true, `${manPath}: missing manifest`);
  const manRaw = readFileSync(manPath, 'utf8');
  assert.equal(FORBIDDEN_PUNCT.test(manRaw), false, `${manPath}: forbidden punctuation found`);
  assert.equal(PRIVATE_PATH_RE.test(manRaw), false, `${manPath}: private filesystem path found`);
  const manifest = JSON.parse(manRaw);

  const mVal = checkManifest(path.resolve(manPath), manifest);
  assert.deepEqual(mVal.errors, [], `${id}: checkManifest errors: ${mVal.errors.join('; ')}`);
  assert.deepEqual(mVal.warnings, [], `${id}: checkManifest warnings: ${mVal.warnings.join('; ')}`);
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

  // GLB binary, gltf-validator, asset-checks, lean budget, draw calls, bounds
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

  assert.ok(glbBuf.length < 100 * 1024, `${id}: bytes=${glbBuf.length} >= 102400 (100 KB budget)`);
  assert.equal(stats.drawCalls, 2, `${id}: expected strictly 2 draw calls (panel + glow), got ${stats.drawCalls}`);
  assert.equal(stats.textures.length, 0, `${id}: expected 0 embedded textures`);
  assert.ok(stats.tris >= 1100 && stats.tris <= 2350, `${id}: tris=${stats.tris} outside [1100, 2350]`);
  assert.ok(spanX >= 28 && spanZ >= 32, `${id}: footprint ${spanX.toFixed(1)}x${spanZ.toFixed(1)}m too small`);
  assert.ok(minY <= spec.maxSkirtY + 0.01 && minY >= -10.0, `${id}: minY=${minY} not in [-10.0, ${spec.maxSkirtY}]`);
  assert.ok(Math.abs(maxY - hero.h) <= 0.15, `${id}: maxY=${maxY.toFixed(2)} vs hero.h=${hero.h}`);

  const gltfJson = JSON.parse(glbBuf.toString('utf8', 20, 20 + glbBuf.readUInt32LE(12)));
  const mats = gltfJson.materials || [];
  assert.equal(mats.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 emissive material`);
  assert.ok(
    Array.isArray(gltfJson.extensionsRequired) && gltfJson.extensionsRequired.includes('KHR_mesh_quantization'),
    `${id}: expected KHR_mesh_quantization required extension`
  );

  // Meta, walkable collision union ratio in (15%, 65%), treeClear, i18n
  assert.ok(meta.approxFacade && meta.approxDims && meta.far === false && meta.emissiveNight > 0);
  assert.equal(meta.yOff, spec.yOff, `${id}: meta.yOff=${meta.yOff} expected ${spec.yOff}`);
  assert.ok(meta.r >= Math.ceil(halfDiag), `${id}: meta.r=${meta.r} < ceil(halfDiag)=${Math.ceil(halfDiag)}`);
  assert.ok(Array.isArray(meta.coll) && meta.coll.length >= 2 && JSON.stringify(meta.coll).length < 1500, `${id}: invalid meta.coll`);
  for (const box of meta.coll) {
    assert.ok(Array.isArray(box) && box.length === 5, `${id}: coll box must be 5-tuple`);
    assert.ok(box[0] < box[1] && box[2] < box[3] && box[4] > 0, `${id}: degenerate coll box`);
    assert.ok(box[0] >= minX - 0.5 && box[1] <= maxX + 0.5 && box[2] >= minZ - 0.5 && box[3] <= maxZ + 0.5, `${id}: coll box exceeds GLB bounds`);
  }
  const collRatio = rectUnionArea(meta.coll) / (spanX * spanZ);
  assert.ok(collRatio > 0.15 && collRatio < 0.65, `${id}: coll union ratio ${(collRatio * 100).toFixed(1)}% outside walkable (15%, 65%)`);

  assert.ok(Array.isArray(tc) && tc.length === 4 && tc[2] >= Math.ceil(halfDiag), `${id}: invalid treeClear`);
  assert.ok(Math.abs(tc[0] - hero.lat) < 1e-5 && Math.abs(tc[1] - hero.lon) < 1e-5, `${id}: treeClear coords mismatch`);

  for (const key of [hero.name, hero.gu]) {
    const tr = i18n[key];
    assert.ok(typeof tr === 'string' && tr.trim().length > 0 && !HANGUL_RE.test(tr), `${id}: invalid i18n for "${key}"`);
    assert.equal(FORBIDDEN_PUNCT.test(key) || FORBIDDEN_PUNCT.test(tr), false, `${id}: forbidden punctuation in i18n`);
  }
  assert.equal(i18n[hero.gu], spec.enGu, `${id}: gu translation mismatch`);
  assert.equal(enJson[hero.gu], spec.enGu, `${id}: en.json gu mismatch`);
  assert.equal(seenEnNames.has(i18n[hero.name]), false, `${id}: duplicate English name`);
  seenEnNames.add(i18n[hero.name]);

  // Pairwise & external landmark clearance
  for (let j = i + 1; j < batch.landmarks.length; j++) {
    const other = batch.landmarks[j];
    const d = distM(hero.lat, hero.lon, other.hero.lat, other.hero.lon);
    if (d < minPairwiseClearance) minPairwiseClearance = d;
    assert.ok(d >= 500, `${id} vs ${other.hero.id}: distance ${d.toFixed(1)} m < 500 m`);
  }
  for (const h of worldStatic.heroLandmarks || []) {
    if (batchIdSet.has(h.id)) continue;
    const d = distM(hero.lat, hero.lon, h.lat, h.lon);
    if (d < minExternalClearance) minExternalClearance = d;
    assert.ok(d >= 500, `${id} vs existing ${h.id}: distance ${d.toFixed(1)} m < 500 m`);
  }

  // Pre-integration vs live registered mode
  if (preIntegration) {
    assert.equal(worldStatic.heroLandmarks.filter(h => h.id === id).length, 0, `${id}: already in world-static.json`);
    assert.equal(landmarksMeta.filter(m => m.id === id).length, 0, `${id}: already in landmarks-meta.json`);
  } else {
    assert.equal(worldStatic.heroLandmarks.filter(h => h.id === id).length, 1, `${id}: missing from world-static.json`);
    assert.equal(worldStatic.landmarkDemY[id],demY);
    assert.deepEqual(worldStatic.heroLandmarks.find(h=>h.id===id),hero);
    assert.deepEqual(landmarksMeta.find(m=>m.id===id),meta);
    assert.equal(meta.ry,spec.ry);
    const tx=Math.floor(sx/1000),tz=Math.floor(sz/1000);
    const u=(sx-tx*1000)/10+2,v=(sz-tz*1000)/10+2;
    const anchor=Math.round(u)+105*Math.round(v);
    const pad=pads.find(([x,z,k])=>x===tx && z===tz && k===anchor);
    assert.ok(pad,id+' courtyard pad');
    const level = new Set([anchor,...pad[3].filter(c=>!c[1]).map(c=>anchor+c[0])]);
    const c=Math.cos(meta.ry),s=Math.sin(meta.ry);
    for(const x of [-16,16]) for(const z of [-18,18]) {
      const a=u+(x*c+z*s)/10,b=v+(z*c-x*s)/10;
      for(const dx of [0,1]) for(const dz of [0,1])
        assert.ok(level.has(Math.floor(a)+dx+105*(Math.floor(b)+dz)),id+' exposed courtyard');
    }
    if(id==='jeongeup-museongseowon'){
      const blocked=(x,z)=>meta.coll.some(([l,r,a,b])=>l<=x && x<=r && a<=z && z<=b);
      assert.ok(blocked(0,12) && blocked(0,2) && !blocked(4,12) && !blocked(-4,12));
    }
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
    collPct: `${(collRatio * 100).toFixed(1)}%`,
  });
}

console.log(
  `[PASS] Wave G1 Korean Seowon UNESCO (${preIntegration ? 'pre-integration' : 'live'})`,
  {
    sites: summary,
    minExternalClearanceM: Math.round(minExternalClearance),
    minPairwiseClearanceM: Math.round(minPairwiseClearance),
  }
);
