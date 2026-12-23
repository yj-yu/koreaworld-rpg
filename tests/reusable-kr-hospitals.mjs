import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { validateBytes } from 'gltf-validator';
import { inspectGlb, checkGlbStats, checkManifestDoc } from '../public/contribute/asset-checks.mjs';
import { checkManifest } from '../scripts/validate-assets.mjs';
import { latLonToXZ } from '../scripts/lib/heritage-park-kit.mjs';
import { sharedOnly } from '../scripts/lib/bespoke-sites.mjs';

const FORBIDDEN_PUNCT = /[\u2014\u2013\u00b7]/;
const MIN_CLEARANCE_M = 250;

const readJsonChecked = rel => {
  const raw = readFileSync(rel, 'utf8');
  assert.equal(FORBIDDEN_PUNCT.test(raw), false, `${rel}: forbidden punctuation (U+2014, U+2013, U+00B7) found`);
  return JSON.parse(raw);
};

// Guard generator and test source files against forbidden punctuation.
for (const srcFile of ['scripts/gen-reusable-kr-hospitals.mjs', 'tests/reusable-kr-hospitals.mjs']) {
  const src = readFileSync(srcFile, 'utf8');
  assert.equal(FORBIDDEN_PUNCT.test(src), false, `${srcFile}: forbidden punctuation found`);
}

// 1. Validate all 3 shared Korean regional hospital archetype GLBs and CC-BY-SA-4.0 manifests.
const ARCHETYPES = [
  { variant: 'univ', id: 'shared-kr-hospital-univ', expectedH: 36.0, expectedSpanX: 54.0, expectedSpanZ: 34.0 },
  { variant: 'regional', id: 'shared-kr-hospital-regional', expectedH: 24.0, expectedSpanX: 46.0, expectedSpanZ: 30.0 },
  { variant: 'medical', id: 'shared-kr-hospital-medical', expectedH: 16.5, expectedSpanX: 38.0, expectedSpanZ: 26.0 },
];

const validGlbs = new Map();
const archSummary = [];

for (const arch of ARCHETYPES) {
  const glbRel = `models/heroes/${arch.id}.glb`;
  const glbDisk = `public/${glbRel}`;
  const manifestRel = `contributions/assets/${arch.id}.json`;

  assert.equal(existsSync(glbDisk), true, `Missing shared GLB: ${glbDisk}`);
  assert.equal(existsSync(manifestRel), true, `Missing manifest: ${manifestRel}`);

  const manifest = readJsonChecked(manifestRel);
  const mCheck = checkManifestDoc(manifest, arch.id, manifestRel, f => readFileSync('public/' + f));
  assert.deepEqual(mCheck.errors, [], `${manifestRel}: errors: ${mCheck.errors.join('; ')}`);
  assert.deepEqual(mCheck.warnings, [], `${manifestRel}: warnings: ${mCheck.warnings.join('; ')}`);
  const fullCheck = checkManifest(path.resolve(manifestRel), manifest);
  assert.deepEqual(fullCheck.errors, [], `${manifestRel}: validate-assets errors: ${fullCheck.errors.join('; ')}`);
  assert.deepEqual(fullCheck.warnings, [], `${manifestRel}: validate-assets warnings: ${fullCheck.warnings.join('; ')}`);
  assert.equal(manifest.license, 'CC-BY-SA-4.0', `${manifestRel}: license must be CC-BY-SA-4.0`);
  assert.equal(manifest.kind, 'landmark', `${manifestRel}: kind must be landmark`);
  assert.equal(manifest.ownWork, true, `${manifestRel}: ownWork must be true`);
  assert.equal(manifest.noBrands, true, `${manifestRel}: noBrands must be true`);
  assert.deepEqual(manifest.files, [glbRel], `${manifestRel}: files mismatch`);

  const glbBuf = readFileSync(glbDisk);
  const report = await validateBytes(new Uint8Array(glbBuf));
  assert.equal(report.issues.numErrors, 0, `${glbDisk}: gltf-validator errors: ${JSON.stringify(report.issues.messages)}`);
  assert.equal(report.issues.numWarnings, 0, `${glbDisk}: gltf-validator warnings: ${JSON.stringify(report.issues.messages)}`);

  const stats = inspectGlb(glbBuf);
  const gCheck = checkGlbStats(stats, 'landmark', glbDisk);
  assert.deepEqual(gCheck.errors, [], `${glbDisk}: asset-checks errors: ${gCheck.errors.join('; ')}`);
  assert.deepEqual(gCheck.warnings, [], `${glbDisk}: asset-checks warnings: ${gCheck.warnings.join('; ')}`);

  assert.equal(stats.drawCalls, 2, `${glbDisk}: expected 2 draw calls (panel + glow), got ${stats.drawCalls}`);
  assert.equal(stats.textures.length, 0, `${glbDisk}: expected 0 embedded textures`);
  assert.ok(stats.bytes < 100 * 1024, `${glbDisk}: size ${stats.bytes} B exceeds 100 KB lean budget`);
  assert.ok(stats.min[1] <= -4.5 && stats.min[1] >= -10.0, `${glbDisk}: minY ${stats.min[1]} outside deep skirt range [-10, -4.5]`);
  assert.ok(Math.abs(stats.max[1] - arch.expectedH) <= 0.6, `${glbDisk}: maxY ${stats.max[1]} deviates from expected ${arch.expectedH} m`);

  const spanX = stats.max[0] - stats.min[0];
  const spanZ = stats.max[2] - stats.min[2];
  assert.ok(Math.abs(spanX - arch.expectedSpanX) <= 2.0, `${glbDisk}: spanX ${spanX.toFixed(1)} deviates from ${arch.expectedSpanX} m`);
  assert.ok(Math.abs(spanZ - arch.expectedSpanZ) <= 2.0, `${glbDisk}: spanZ ${spanZ.toFixed(1)} deviates from ${arch.expectedSpanZ} m`);

  validGlbs.set(glbRel, { arch, stats });
  archSummary.push({
    id: arch.id,
    tris: stats.tris,
    bytes: stats.bytes,
    kb: +(stats.bytes / 1024).toFixed(1),
    draws: stats.drawCalls,
    minY: +stats.min[1].toFixed(2),
    maxY: +stats.max[1].toFixed(2),
    footprint: `${spanX.toFixed(1)}x${spanZ.toFixed(1)}`,
  });
}

// 2. Validate declarative placement catalog: scripts/regional-landmarks/reusable/hospitals.json.
const catalogPath = 'scripts/regional-landmarks/reusable/hospitals.json';
assert.equal(existsSync(catalogPath), true, `Missing placement catalog: ${catalogPath}`);
const catalog = readJsonChecked(catalogPath);
assert.equal(catalog.batch, 'reusable-kr-hospitals');
assert.equal(catalog.reusable, true);
assert.equal(catalog.testFile, 'tests/reusable-kr-hospitals.mjs');
// Sites with their own model are checked by tests/leveled-landmarks.mjs.
const own = Object.values(catalog.own || {});
assert.ok(Array.isArray(catalog.landmarks) && catalog.landmarks.length + own.length === 15, `Expected 15 regional hospital sites, got ${catalog.landmarks?.length}`);

const worldStatic = JSON.parse(readFileSync('public/data/world-static.json', 'utf8'));
const metaDoc = JSON.parse(readFileSync('public/data/landmarks-meta.json', 'utf8'));
const treeClearDoc = JSON.parse(readFileSync('public/data/landmark-tree-clear.json', 'utf8'));
const enDoc = JSON.parse(readFileSync('public/i18n/en.json', 'utf8'));

const catalogIds = new Set(catalog.landmarks.map(l => l.hero.id));
const mergedCount = catalog.landmarks.filter(l => worldStatic.heroLandmarks.some(h => h.id === l.hero.id)).length;
const isIntegrated = mergedCount > 0;

// Existing landmarks outside this catalog for >= 250 m clearance checks.
const otherExistingXZ = worldStatic.heroLandmarks
  .filter(h => !catalogIds.has(h.id) && sharedOnly([{ hero: h }]).length)
  .map(h => ({ id: h.id, xz: latLonToXZ(h.lat, h.lon) }));

const seenIds = new Set();
const seenNames = new Set();
const seenEnNames = new Set();
const siteXZ = [];
const usedVariants = new Set();
let minExternalClearance = Infinity;
let minSiblingClearance = Infinity;

for (const entry of catalog.landmarks) {
  const { variant, hero, demY, meta, treeClear, i18n } = entry;
  const id = hero.id;

  assert.ok(['univ', 'regional', 'medical'].includes(variant), `${id}: invalid variant ${variant}`);
  usedVariants.add(variant);
  assert.equal(seenIds.has(id), false, `${id}: duplicate id in catalog`);
  assert.equal(seenNames.has(hero.name), false, `${id}: duplicate Korean name ${hero.name}`);
  seenIds.add(id);
  seenNames.add(hero.name);

  assert.equal(hero.gu.startsWith('서울 '), false, `${id}: regional hospital must be outside Seoul (${hero.gu})`);
  assert.equal(meta.id, id, `${id}: meta.id mismatch`);
  assert.equal(hero.kr, 1, `${id}: kr must be 1`);
  assert.equal(hero.est, 1, `${id}: est must be 1`);
  assert.equal(hero.exclusionRadius, 26, `${id}: exclusionRadius must be 26`);
  assert.ok(hero.lat > 33 && hero.lat < 39 && hero.lon > 124 && hero.lon < 132, `${id}: coordinates outside Korea`);
  assert.ok(Number.isFinite(demY) && demY >= -5 && demY <= 2000, `${id}: invalid demY ${demY}`);

  assert.equal(validGlbs.has(meta.glb), true, `${id}: glb ${meta.glb} is not one of the 3 shared hospital GLBs`);
  assert.equal(meta.glb, `models/heroes/shared-kr-hospital-${variant}.glb`, `${id}: glb/variant mismatch`);
  assert.equal(meta.far, false, `${id}: far must be false`);
  assert.equal(meta.approxFacade, true, `${id}: approxFacade must be true`);
  assert.equal(meta.approxDims, true, `${id}: approxDims must be true`);
  assert.equal(meta.yOff, -1.5, `${id}: yOff must be -1.5`);
  assert.ok(Number.isFinite(meta.ry), `${id}: ry must be finite`);
  assert.ok(Number.isFinite(meta.scale) && meta.scale >= 0.85 && meta.scale <= 1.15, `${id}: scale ${meta.scale} out of [0.85, 1.15]`);
  assert.ok(meta.emissiveNight > 0, `${id}: emissiveNight must be positive`);

  const { stats } = validGlbs.get(meta.glb);
  assert.ok(Math.abs(hero.h - stats.max[1] * meta.scale) <= 0.6, `${id}: hero.h ${hero.h} vs scaled GLB height ${(stats.max[1] * meta.scale).toFixed(2)}`);

  assert.ok(Array.isArray(meta.coll) && meta.coll.length >= 1, `${id}: missing walkable coll boxes`);
  for (const box of meta.coll) {
    assert.ok(Array.isArray(box) && box.length >= 5, `${id}: invalid coll box`);
    assert.ok(box[0] < box[1] && box[2] < box[3] && box[4] > 0, `${id}: coll box dimensions invalid`);
  }

  assert.ok(Array.isArray(treeClear) && treeClear.length === 4, `${id}: invalid treeClear`);
  assert.equal(treeClear[0], hero.lat, `${id}: treeClear lat mismatch`);
  assert.equal(treeClear[1], hero.lon, `${id}: treeClear lon mismatch`);
  assert.equal(treeClear[2], 28, `${id}: treeClear radius must be 28`);
  assert.equal(treeClear[3], `병원 ${hero.name}`, `${id}: treeClear label mismatch`);

  assert.ok(typeof i18n?.[hero.name] === 'string' && i18n[hero.name].length > 0, `${id}: missing name i18n`);
  assert.ok(typeof i18n?.[hero.gu] === 'string' && i18n[hero.gu].length > 0, `${id}: missing gu i18n`);
  assert.equal(catalog.i18n?.[hero.name], i18n[hero.name], `${id}: top-level catalog i18n missing name`);
  assert.equal(catalog.i18n?.[hero.gu], i18n[hero.gu], `${id}: top-level catalog i18n missing gu`);
  assert.equal(seenEnNames.has(i18n[hero.name]), false, `${id}: duplicate English name ${i18n[hero.name]}`);
  seenEnNames.add(i18n[hero.name]);

  const xz = latLonToXZ(hero.lat, hero.lon);
  for (const ex of otherExistingXZ) {
    const d = Math.hypot(xz[0] - ex.xz[0], xz[1] - ex.xz[1]);
    if (d < minExternalClearance) minExternalClearance = d;
    assert.ok(d >= MIN_CLEARANCE_M, `${id}: only ${d.toFixed(1)} m from existing landmark ${ex.id} (< ${MIN_CLEARANCE_M} m)`);
  }
  for (const prev of siteXZ) {
    const d = Math.hypot(xz[0] - prev.xz[0], xz[1] - prev.xz[1]);
    if (d < minSiblingClearance) minSiblingClearance = d;
    assert.ok(d >= MIN_CLEARANCE_M, `${id}: only ${d.toFixed(1)} m from ${prev.id} (< ${MIN_CLEARANCE_M} m)`);
  }
  siteXZ.push({ id, xz });

  // 3. If integrated into public/data/, verify registration in world-static, landmarks-meta, tree-clear, and en.json.
  if (isIntegrated && sharedOnly([entry]).length) {
    assert.equal(worldStatic.heroLandmarks.filter(h => h.id === id).length, 1, `${id}: missing in world-static.json`);
    assert.equal(typeof worldStatic.landmarkDemY[id], 'number', `${id}: missing landmarkDemY`);
    const regMeta = metaDoc.meta.find(m => m.id === id);
    assert.ok(regMeta, `${id}: missing in landmarks-meta.json`);
    if (regMeta.glb === `models/heroes/${id}.glb`) continue; // the site has since gained its own model
    assert.equal(regMeta.glb, meta.glb, `${id}: integrated glb mismatch`);
    assert.equal(regMeta.yOff, meta.yOff, `${id}: integrated yOff mismatch`);
    assert.ok(treeClearDoc.circles.some(c => Math.abs(c[0] - hero.lat) < 0.001 && Math.abs(c[1] - hero.lon) < 0.001), `${id}: missing treeClear circle`);
    assert.equal(enDoc[hero.name], i18n[hero.name], `${id}: missing en.json name`);
    assert.equal(enDoc[hero.gu], i18n[hero.gu], `${id}: missing en.json gu`);
  }
}

for (const variant of own) usedVariants.add(variant);
assert.equal(usedVariants.size, 3, 'All 3 shared hospital variants must be used across the 18 placements');

console.log(
  `[PASS] Reusable KR Hospitals (${catalog.landmarks.length} placements across 3 shared GLBs, minExtClear=${Math.round(minExternalClearance)}m, minSibClear=${Math.round(minSiblingClearance)}m, ${isIntegrated ? 'integrated' : 'pre-integration'})`,
  archSummary
);
