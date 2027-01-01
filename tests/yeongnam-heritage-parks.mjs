import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { inspectGlb, checkGlbStats, checkManifestDoc } from '../public/contribute/asset-checks.mjs';

const PRE_INTEGRATION = process.argv.includes('--pre-integration');
const FORBIDDEN_PUNCT = /[\u2014\u2013\u00b7]/;

const readJson = rel => {
  const raw = readFileSync(rel, 'utf8');
  assert.equal(FORBIDDEN_PUNCT.test(raw), false, `${rel}: forbidden punctuation found`);
  return JSON.parse(raw);
};

const batch = readJson('scripts/regional-landmarks/batches/yeongnam-heritage-parks.json');
assert.equal(batch.batch, 'yeongnam-heritage-parks');
assert.equal(batch.testFile, 'tests/yeongnam-heritage-parks.mjs');

const expectedIds = [
  'gyeongju-yangdong-village',
  'goryeong-jisan-tumuli',
  'haman-marisan-tumuli',
  'jinju-jinjuseong-chokseoknu',
];
assert.deepEqual(batch.landmarks.map(l => l.hero.id), expectedIds);

const worldStatic = JSON.parse(readFileSync('public/data/world-static.json', 'utf8'));
const metaDoc = JSON.parse(readFileSync('public/data/landmarks-meta.json', 'utf8'));
const treeClear = JSON.parse(readFileSync('public/data/landmark-tree-clear.json', 'utf8'));
const en = JSON.parse(readFileSync('public/i18n/en.json', 'utf8'));

function rectUnionArea(boxes) {
  const xs = [...new Set(boxes.flatMap(b => [b[0], b[1]]))].sort((a, b) => a - b);
  let area = 0;
  for (let i = 0; i < xs.length - 1; i++) {
    const segs = boxes.filter(b => b[0] <= xs[i] && b[1] >= xs[i + 1]).map(b => [b[2], b[3]]).sort((a, b) => a[0] - b[0]);
    if (!segs.length) continue;
    let [s, e] = segs[0], z = 0;
    for (let j = 1; j < segs.length; j++) {
      if (segs[j][0] <= e) e = Math.max(e, segs[j][1]);
      else { z += e - s; [s, e] = segs[j]; }
    }
    area += (xs[i + 1] - xs[i]) * (z + e - s);
  }
  return area;
}

const summary = [];
for (const entry of batch.landmarks) {
  const { hero, demY, meta, treeClear: tc, i18n } = entry;
  const id = hero.id;
  const hasWater = id === 'gyeongju-yangdong-village';

  assert.equal(meta.id, id);
  assert.equal(hero.kr, 1);
  assert.equal(hero.est, 1);
  assert.ok(Number.isFinite(demY) && demY >= -5 && demY <= 2000, `${id}: invalid demY`);
  assert.ok(meta.approxFacade && meta.approxDims && meta.far === false && meta.emissiveNight > 0);
  assert.ok(meta.yOff >= -0.8 && meta.yOff <= 0.2, `${id}: yOff out of [-0.8, 0.2]`);
  assert.ok(i18n[hero.name] && i18n[hero.gu], `${id}: missing batch i18n entries`);

  const manifest = readJson(`contributions/assets/${id}.json`);
  const mCheck = checkManifestDoc(manifest, id, `contributions/assets/${id}.json`, f => readFileSync('public/' + f));
  assert.deepEqual(mCheck.errors, [], `${id}: manifest errors: ${mCheck.errors.join('; ')}`);
  assert.equal(manifest.license, 'CC-BY-SA-4.0');
  assert.equal(manifest.kind, 'landmark');
  assert.deepEqual(manifest.files, [meta.glb]);
  assert.ok(Math.abs(manifest.origin[0] - hero.lon) < 1e-4 && Math.abs(manifest.origin[1] - hero.lat) < 1e-4);

  const glbBuf = readFileSync('public/' + meta.glb);
  const report = await validateBytes(new Uint8Array(glbBuf));
  assert.equal(report.issues.numErrors, 0, `${id}: gltf-validator errors`);
  assert.equal(report.issues.numWarnings, 0, `${id}: gltf-validator warnings`);

  const stats = inspectGlb(glbBuf);
  const gCheck = checkGlbStats(stats, 'landmark', `${id}.glb`);
  assert.deepEqual(gCheck.errors, [], `${id}: asset-checks errors: ${gCheck.errors.join('; ')}`);
  assert.equal(stats.drawCalls, hasWater ? 3 : 2, `${id}: drawCalls mismatch`);
  assert.ok(stats.tris >= 1200 && stats.tris <= 20000, `${id}: tris ${stats.tris} out of range`);
  assert.ok(stats.bytes <= 700000, `${id}: bytes ${stats.bytes} > 700000`);
  assert.equal(stats.textures.length, 0, `${id}: expected 0 textures`);

  const spanX = stats.max[0] - stats.min[0];
  const spanZ = stats.max[2] - stats.min[2];
  const halfDiag = Math.hypot(spanX, spanZ) / 2;
  assert.ok(spanX >= 22 || spanZ >= 22, `${id}: footprint too small (${spanX}x${spanZ})`);
  assert.ok(stats.min[1] >= -10.0 && stats.min[1] <= -1.5, `${id}: minY ${stats.min[1]} outside skirt range`);
  assert.ok(Math.abs(stats.max[1] - hero.h) < 0.6, `${id}: maxY ${stats.max[1]} vs h ${hero.h}`);
  assert.ok(meta.r >= Math.ceil(halfDiag), `${id}: meta.r ${meta.r} < halfDiag ${Math.ceil(halfDiag)}`);
  assert.ok(tc[2] >= Math.floor(halfDiag), `${id}: treeClear radius ${tc[2]} too small`);

  assert.ok(Array.isArray(meta.coll) && meta.coll.length >= 1 && JSON.stringify(meta.coll).length < 1500);
  for (const box of meta.coll) {
    assert.ok(box[0] < box[1] && box[2] < box[3] && box[4] > 0, `${id}: invalid coll box`);
    assert.ok(box[0] >= stats.min[0] - 2 && box[1] <= stats.max[0] + 2 && box[2] >= stats.min[2] - 2 && box[3] <= stats.max[2] + 2);
  }
  const collRatio = rectUnionArea(meta.coll) / (spanX * spanZ);
  assert.ok(collRatio > 0 && collRatio < 0.85, `${id}: coll ratio ${(collRatio * 100).toFixed(1)}% out of (0, 85)%`);

  if (PRE_INTEGRATION) {
    assert.equal(worldStatic.heroLandmarks.some(h => h.id === id), false, `${id}: duplicate in world-static.json`);
  } else {
    assert.equal(worldStatic.heroLandmarks.filter(h => h.id === id).length, 1, `${id}: missing in world-static.json`);
    assert.equal(typeof worldStatic.landmarkDemY[id], 'number', `${id}: missing landmarkDemY`);
    assert.equal(metaDoc.meta.filter(m => m.id === id).length, 1, `${id}: missing in landmarks-meta.json`);
    assert.ok(treeClear.circles.some(c => Math.abs(c[0] - hero.lat) < 0.001 && Math.abs(c[1] - hero.lon) < 0.001), `${id}: missing treeClear circle`);
    assert.equal(en[hero.name], i18n[hero.name], `${id}: missing en.json name`);
    assert.equal(en[hero.gu], i18n[hero.gu], `${id}: missing en.json gu`);
  }

  summary.push({ id, tris: stats.tris, bytes: stats.bytes, draws: stats.drawCalls, h: +stats.max[1].toFixed(2), collPct: +(collRatio * 100).toFixed(1) });
}

console.log(`[PASS] Yeongnam heritage parks (${PRE_INTEGRATION ? 'pre-integration' : 'integrated'})`, summary);
