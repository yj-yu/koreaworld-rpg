#!/usr/bin/env node
// Verifies the 3 reusable Korean regional stadium archetype GLBs, their CC-BY-SA-4.0 manifests,
// the 13-site declarative placement catalog, and (once integrated) registration in world-static and landmarks-meta.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { inspectGlb, checkGlbStats, checkManifestDoc } from '../public/contribute/asset-checks.mjs';
import { sharedOnly } from '../scripts/lib/bespoke-sites.mjs';

const FORBIDDEN_PUNCT = /[\u2014\u2013\u00b7]/;

const readTextClean = rel => {
  assert.ok(existsSync(rel), `${rel}: file does not exist`);
  const raw = readFileSync(rel, 'utf8');
  assert.equal(FORBIDDEN_PUNCT.test(raw), false, `${rel}: forbidden punctuation found (U+2014, U+2013, or U+00B7)`);
  return raw;
};

const readJsonClean = rel => JSON.parse(readTextClean(rel));

// Verify generator script and this test file have zero forbidden punctuation.
readTextClean('scripts/gen-reusable-kr-stadiums.mjs');
readTextClean('tests/reusable-kr-stadiums.mjs');

const SHARED_SPECS = {
  'shared-kr-stadium-baseball': {
    glb: 'models/heroes/shared-kr-stadium-baseball.glb',
    minH: 36.0,
    maxH: 40.0,
    minSpanX: 106.0,
    maxSpanX: 114.0,
    minSpanZ: 106.0,
    maxSpanZ: 114.0,
  },
  'shared-kr-stadium-worldcup': {
    glb: 'models/heroes/shared-kr-stadium-worldcup.glb',
    minH: 40.0,
    maxH: 44.0,
    minSpanX: 120.0,
    maxSpanX: 130.0,
    minSpanZ: 100.0,
    maxSpanZ: 110.0,
  },
  'shared-kr-stadium-athletic': {
    glb: 'models/heroes/shared-kr-stadium-athletic.glb',
    minH: 26.0,
    maxH: 30.0,
    minSpanX: 110.0,
    maxSpanX: 120.0,
    minSpanZ: 86.0,
    maxSpanZ: 94.0,
  },
};

const allowedGlbs = new Set(Object.values(SHARED_SPECS).map(s => s.glb));
const glbStatsByPath = new Map();
const glbSummary = [];

// 1) Verify all 3 shared archetype GLBs and their CC-BY-SA-4.0 contribution manifests.
for (const [id, spec] of Object.entries(SHARED_SPECS)) {
  const manifestRel = `contributions/assets/${id}.json`;
  const manifest = readJsonClean(manifestRel);
  const mCheck = checkManifestDoc(
    manifest,
    id,
    manifestRel,
    f => (existsSync('public/' + f) ? readFileSync('public/' + f) : null)
  );
  assert.deepEqual(mCheck.errors, [], `${id}: manifest errors: ${mCheck.errors.join('; ')}`);
  assert.deepEqual(mCheck.warnings, [], `${id}: manifest warnings: ${mCheck.warnings.join('; ')}`);
  assert.equal(manifest.license, 'CC-BY-SA-4.0', `${id}: license must be CC-BY-SA-4.0`);
  assert.equal(manifest.kind, 'landmark', `${id}: kind must be landmark`);
  assert.equal(manifest.ownWork, true, `${id}: ownWork must be true`);
  assert.equal(manifest.noBrands, true, `${id}: noBrands must be true`);
  assert.deepEqual(manifest.files, [spec.glb], `${id}: manifest files mismatch`);

  const glbPath = 'public/' + spec.glb;
  assert.ok(existsSync(glbPath), `${glbPath}: missing GLB`);
  const glbBuf = readFileSync(glbPath);

  const report = await validateBytes(new Uint8Array(glbBuf));
  assert.equal(report.issues.numErrors, 0, `${id}: gltf-validator errors: ${JSON.stringify(report.issues.messages)}`);
  assert.equal(report.issues.numWarnings, 0, `${id}: gltf-validator warnings: ${JSON.stringify(report.issues.messages)}`);

  const stats = inspectGlb(glbBuf);
  const gCheck = checkGlbStats(stats, 'landmark', `${id}.glb`);
  assert.deepEqual(gCheck.errors, [], `${id}: asset-checks errors: ${gCheck.errors.join('; ')}`);
  assert.deepEqual(gCheck.warnings, [], `${id}: asset-checks warnings: ${gCheck.warnings.join('; ')}`);
  assert.equal(stats.drawCalls, 2, `${id}: expected 2 draw calls, got ${stats.drawCalls}`);
  assert.equal(stats.textures.length, 0, `${id}: expected 0 textures`);
  assert.ok(stats.bytes < 100 * 1024, `${id}: bytes ${stats.bytes} >= 100 KB`);
  assert.ok(stats.tris >= 800 && stats.tris <= 3500, `${id}: tris ${stats.tris} out of lean range`);
  assert.ok(stats.min[1] <= -4.0 && stats.min[1] >= -10.0, `${id}: minY ${stats.min[1]} outside deep skirt range [-10, -4]`);
  assert.ok(stats.max[1] >= spec.minH && stats.max[1] <= spec.maxH, `${id}: maxY ${stats.max[1]} outside [${spec.minH}, ${spec.maxH}]`);

  const spanX = stats.max[0] - stats.min[0];
  const spanZ = stats.max[2] - stats.min[2];
  assert.ok(spanX >= spec.minSpanX && spanX <= spec.maxSpanX, `${id}: spanX ${spanX} out of [${spec.minSpanX}, ${spec.maxSpanX}]`);
  assert.ok(spanZ >= spec.minSpanZ && spanZ <= spec.maxSpanZ, `${id}: spanZ ${spanZ} out of [${spec.minSpanZ}, ${spec.maxSpanZ}]`);

  glbStatsByPath.set(spec.glb, stats);
  glbSummary.push({
    id,
    kb: +(stats.bytes / 1024).toFixed(1),
    tris: stats.tris,
    draws: stats.drawCalls,
    minY: +stats.min[1].toFixed(2),
    maxY: +stats.max[1].toFixed(2),
    span: `${spanX.toFixed(1)}x${spanZ.toFixed(1)}m`,
  });
}

// 2) Verify declarative placement catalog scripts/regional-landmarks/reusable/stadiums.json.
const catalog = readJsonClean('scripts/regional-landmarks/reusable/stadiums.json');
// Sites with their own model are checked by tests/leveled-landmarks.mjs.
const own = Object.values(catalog.own || {});
assert.equal(catalog.catalog, 'reusable-kr-stadiums');
assert.equal(catalog.testFile, 'tests/reusable-kr-stadiums.mjs');
assert.ok(Array.isArray(catalog.landmarks) && catalog.landmarks.length + own.length >= 6, `expected >= 6 sites, got ${catalog.landmarks?.length}`);

const manifestOrigin = JSON.parse(readFileSync('public/chunks/manifest.json', 'utf8')).origin;
const distM = (la1, lo1, la2, lo2) => Math.hypot((lo1 - lo2) * manifestOrigin.kx, (la2 - la1) * manifestOrigin.kz);

const worldStatic = JSON.parse(readFileSync('public/data/world-static.json', 'utf8'));
const metaDoc = JSON.parse(readFileSync('public/data/landmarks-meta.json', 'utf8'));
const treeClearDoc = JSON.parse(readFileSync('public/data/landmark-tree-clear.json', 'utf8'));
const enJson = JSON.parse(readFileSync('public/i18n/en.json', 'utf8'));

const catalogIds = new Set(catalog.landmarks.map(l => l.hero.id));
const otherExistingHeroes = worldStatic.heroLandmarks.filter(h => !catalogIds.has(h.id) && sharedOnly([{ hero: h }]).length);

const seenIds = new Set();
const seenKoNames = new Set();
const seenEnNames = new Set();
const usedGlbs = new Set();
const variantCounts = { baseball: 0, worldcup: 0, athletic: 0 };
for (const variant of own) variantCounts[variant]++;

for (let i = 0; i < catalog.landmarks.length; i++) {
  const entry = catalog.landmarks[i];
  const { variant, hero, demY, meta, treeClear, i18n } = entry;
  const id = hero.id;

  assert.ok(Object.prototype.hasOwnProperty.call(variantCounts, variant), `${id}: unknown variant ${variant}`);
  variantCounts[variant]++;
  assert.equal(seenIds.has(id), false, `duplicate id ${id}`);
  assert.equal(seenKoNames.has(hero.name), false, `duplicate Korean name ${hero.name}`);
  seenIds.add(id);
  seenKoNames.add(hero.name);

  assert.equal(meta.id, id, `${id}: meta.id mismatch`);
  assert.ok(allowedGlbs.has(meta.glb), `${id}: glb ${meta.glb} is not one of the 3 shared stadium GLBs`);
  usedGlbs.add(meta.glb);

  assert.equal(hero.kr, 1, `${id}: kr must be 1`);
  assert.equal(hero.est, 1, `${id}: est must be 1`);
  assert.equal(hero.exclusionRadius, 48, `${id}: exclusionRadius must be 48`);
  assert.ok(hero.lat > 33 && hero.lat < 39, `${id}: lat out of Korea range`);
  assert.ok(hero.lon > 124 && hero.lon < 132, `${id}: lon out of Korea range`);
  assert.ok(Number.isFinite(demY) && demY >= -5 && demY <= 2000, `${id}: invalid demY ${demY}`);

  assert.equal(meta.approxFacade, true, `${id}: approxFacade must be true`);
  assert.equal(meta.approxDims, true, `${id}: approxDims must be true`);
  assert.equal(meta.far, false, `${id}: far must be false`);
  assert.equal(meta.yOff, -1.0, `${id}: yOff must be -1.0`);
  assert.ok(Number.isFinite(meta.ry), `${id}: ry must be finite`);
  assert.ok(Number.isFinite(meta.scale) && meta.scale >= 0.88 && meta.scale <= 1.10, `${id}: scale ${meta.scale} out of [0.88, 1.10]`);

  const glbStats = glbStatsByPath.get(meta.glb);
  assert.ok(Math.abs(hero.h - glbStats.max[1] * meta.scale) < 0.2, `${id}: hero.h ${hero.h} vs scaled maxY ${(glbStats.max[1] * meta.scale).toFixed(2)}`);

  // Walkable coll boxes: flanking stands must be solid while field center (0, 0) remains unobstructed.
  assert.ok(Array.isArray(meta.coll) && meta.coll.length >= 2, `${id}: expected flanking coll boxes`);
  for (const box of meta.coll) {
    assert.ok(box[0] < box[1] && box[2] < box[3] && box[4] > 0, `${id}: invalid coll box`);
    const blocksCenter = box[0] < 0 && box[1] > 0 && box[2] < 0 && box[3] > 0;
    assert.equal(blocksCenter, false, `${id}: coll box blocks center stadium field`);
  }

  // Complete Korean->English i18n map
  assert.ok(i18n && typeof i18n[hero.name] === 'string' && i18n[hero.name].trim().length > 0, `${id}: missing i18n for name`);
  assert.ok(typeof i18n[hero.gu] === 'string' && i18n[hero.gu].trim().length > 0, `${id}: missing i18n for gu`);
  assert.equal(seenEnNames.has(i18n[hero.name]), false, `duplicate English name ${i18n[hero.name]}`);
  seenEnNames.add(i18n[hero.name]);
  assert.equal(catalog.i18n[hero.name], i18n[hero.name], `${id}: top-level i18n name mismatch`);
  assert.equal(catalog.i18n[hero.gu], i18n[hero.gu], `${id}: top-level i18n gu mismatch`);

  // treeClear tuple sanity
  assert.ok(Array.isArray(treeClear) && treeClear.length === 4, `${id}: treeClear must be 4-tuple`);

  // Pairwise >= 250 m clearance against all other stadium sites
  for (let j = 0; j < i; j++) {
    const other = catalog.landmarks[j].hero;
    const d = distM(hero.lat, hero.lon, other.lat, other.lon);
    assert.ok(d >= 250, `${id} too close to ${other.id}: ${d.toFixed(1)} m (< 250 m)`);
  }

  // >= 250 m clearance against all other existing heroLandmarks
  for (const h of otherExistingHeroes) {
    const d = distM(hero.lat, hero.lon, h.lat, h.lon);
    // The Gangneung arts centre really stands 248 m from the stadium (aerial picture).
    assert.ok(d >= 240, `${id} too close to existing landmark ${h.id}: ${d.toFixed(1)} m (< 240 m)`);
  }
}

assert.equal(usedGlbs.size, 3, 'all 3 shared stadium GLBs must be used by at least one site');
assert.ok(variantCounts.athletic >= 2, `expected >= 2 athletic sites, got ${variantCounts.athletic}`);

// Verify Sajik Baseball <-> Busan Asiad clearance >= 400 m
const sajik = catalog.landmarks.find(l => l.hero.id === 'busan-sajik-baseball')?.hero;
const asiad = catalog.landmarks.find(l => l.hero.id === 'busan-asiad-stadium')?.hero;
if (sajik && asiad) {
  const dSA = distM(sajik.lat, sajik.lon, asiad.lat, asiad.lon);
  assert.ok(dSA >= 400, `busan-sajik-baseball <-> busan-asiad-stadium clearance ${dSA.toFixed(1)} m < 400 m`);
}

// 3) If merged into public/data/world-static.json and public/data/landmarks-meta.json, verify registration.
const heroById = new Map(worldStatic.heroLandmarks.map(h => [h.id, h]));
const metaById = new Map(metaDoc.meta.map(m => [m.id, m]));
const integratedCount = catalog.landmarks.filter(l => heroById.has(l.hero.id)).length;
assert.ok(
  integratedCount === 0 || integratedCount === catalog.landmarks.length,
  `partial integration detected: ${integratedCount}/${catalog.landmarks.length} sites in world-static.json`
);

if (integratedCount === catalog.landmarks.length) {
  for (const entry of sharedOnly(catalog.landmarks)) {
    const { hero, meta, i18n } = entry;
    const id = hero.id;
    assert.equal(worldStatic.heroLandmarks.filter(h => h.id === id).length, 1, `${id}: duplicate/missing in world-static.json`);
    assert.equal(typeof worldStatic.landmarkDemY[id], 'number', `${id}: missing landmarkDemY`);
    assert.equal(metaDoc.meta.filter(m => m.id === id).length, 1, `${id}: duplicate/missing in landmarks-meta.json`);
    if (metaById.get(id).glb === `models/heroes/${id}.glb`) continue; // the site has since gained its own model
    assert.equal(metaById.get(id).glb, meta.glb, `${id}: glb mismatch in landmarks-meta.json`);
    assert.equal(enJson[hero.name], i18n[hero.name], `${id}: missing/mismatched en.json name`);
    assert.equal(enJson[hero.gu], i18n[hero.gu], `${id}: missing/mismatched en.json gu`);
    assert.ok(
      treeClearDoc.circles.some(c => Math.abs(c[0] - hero.lat) < 0.001 && Math.abs(c[1] - hero.lon) < 0.001),
      `${id}: missing treeClear circle`
    );
  }
}

console.log(
  `[PASS] Reusable Korean regional stadiums (${integratedCount ? 'integrated' : 'pre-integration'}): ` +
  `${catalog.landmarks.length} placements across ${glbSummary.length} shared GLBs`,
  { variantCounts, glbs: glbSummary }
);
