import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { inspectGlb, checkGlbStats, checkManifestDoc } from '../public/contribute/asset-checks.mjs';
import { latLonToXZ } from '../scripts/lib/heritage-park-kit.mjs';
import { sharedOnly } from '../scripts/lib/bespoke-sites.mjs';

const FORBIDDEN_PUNCT = /[\u2014\u2013\u00b7]/;
const MIN_CLEARANCE_M = 250;

const readJsonChecked = rel => {
  const raw = readFileSync(rel, 'utf8');
  assert.equal(FORBIDDEN_PUNCT.test(raw), false, `${rel}: forbidden punctuation (U+2014, U+2013, U+00B7) found`);
  return JSON.parse(raw);
};

// Guard generator and test scripts against forbidden punctuation.
for (const srcRel of ['scripts/gen-reusable-kr-rest-areas.mjs', 'tests/reusable-kr-rest-areas.mjs']) {
  const src = readFileSync(srcRel, 'utf8');
  assert.equal(FORBIDDEN_PUNCT.test(src), false, `${srcRel}: forbidden punctuation found`);
}

// 1. Validate all 3 shared Korean expressway rest area archetype GLBs and CC-BY-SA-4.0 manifests.
const ARCHETYPES = [
  { variant: 'modern', id: 'shared-kr-rest-modern', expectedH: 11.5, expectedSpanX: 52, expectedSpanZ: 28 },
  { variant: 'scenic', id: 'shared-kr-rest-scenic', expectedH: 11.0, expectedSpanX: 50, expectedSpanZ: 30 },
  { variant: 'hanok', id: 'shared-kr-rest-hanok', expectedH: 12.0, expectedSpanX: 48, expectedSpanZ: 28 },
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
  assert.equal(manifest.license, 'CC-BY-SA-4.0', `${manifestRel}: license must be CC-BY-SA-4.0`);
  assert.equal(manifest.kind, 'landmark', `${manifestRel}: kind must be landmark`);
  assert.equal(manifest.ownWork, true, `${manifestRel}: ownWork must be true`);
  assert.equal(manifest.noBrands, true, `${manifestRel}: noBrands must be true`);
  assert.deepEqual(manifest.files, [glbRel], `${manifestRel}: files mismatch`);

  const glbBuf = readFileSync(glbDisk);
  const report = await validateBytes(new Uint8Array(glbBuf));
  assert.equal(report.issues.numErrors, 0, `${glbDisk}: gltf-validator errors`);
  assert.equal(report.issues.numWarnings, 0, `${glbDisk}: gltf-validator warnings`);

  const stats = inspectGlb(glbBuf);
  const gCheck = checkGlbStats(stats, 'landmark', glbDisk);
  assert.deepEqual(gCheck.errors, [], `${glbDisk}: asset-checks errors: ${gCheck.errors.join('; ')}`);
  assert.deepEqual(gCheck.warnings, [], `${glbDisk}: asset-checks warnings: ${gCheck.warnings.join('; ')}`);

  const spanX = stats.max[0] - stats.min[0];
  const spanZ = stats.max[2] - stats.min[2];

  assert.equal(stats.drawCalls, 2, `${glbDisk}: expected 2 draw calls (panel + glow), got ${stats.drawCalls}`);
  assert.equal(stats.textures.length, 0, `${glbDisk}: expected 0 embedded textures`);
  assert.ok(stats.bytes < 100 * 1024, `${glbDisk}: size ${stats.bytes} B exceeds 100 KB lean budget`);
  assert.ok(stats.min[1] <= -4.0 && stats.min[1] >= -10.0, `${glbDisk}: minY ${stats.min[1]} outside deep skirt range [-10, -4.0]`);
  assert.ok(stats.min[1] <= -4.5, `${glbDisk}: minY ${stats.min[1]} must be <= -4.5 m`);
  assert.ok(Math.abs(stats.max[1] - arch.expectedH) <= 0.6, `${glbDisk}: maxY ${stats.max[1]} deviates from expected ${arch.expectedH} m`);
  assert.ok(Math.abs(spanX - arch.expectedSpanX) <= 2.5, `${glbDisk}: spanX ${spanX.toFixed(2)} deviates from expected ${arch.expectedSpanX} m`);
  assert.ok(Math.abs(spanZ - arch.expectedSpanZ) <= 2.5, `${glbDisk}: spanZ ${spanZ.toFixed(2)} deviates from expected ${arch.expectedSpanZ} m`);

  validGlbs.set(glbRel, { arch, stats });
  archSummary.push({
    id: arch.id,
    tris: stats.tris,
    bytes: stats.bytes,
    kb: +(stats.bytes / 1024).toFixed(1),
    draws: stats.drawCalls,
    minY: +stats.min[1].toFixed(2),
    maxY: +stats.max[1].toFixed(2),
    span: `${spanX.toFixed(1)}x${spanZ.toFixed(1)}m`,
  });
}

// 2. Validate declarative placement catalog: scripts/regional-landmarks/reusable/rest-areas.json.
const catalogPath = 'scripts/regional-landmarks/reusable/rest-areas.json';
assert.equal(existsSync(catalogPath), true, `Missing placement catalog: ${catalogPath}`);
const catalog = readJsonChecked(catalogPath);
assert.equal(catalog.batch, 'reusable-kr-rest-areas');
assert.equal(catalog.reusable, true);
assert.equal(catalog.testFile, 'tests/reusable-kr-rest-areas.mjs');
// Sites with their own model are checked by tests/leveled-landmarks.mjs.
const own = Object.values({ ...catalog.own, ...catalog.standalone });
assert.ok(Array.isArray(catalog.landmarks) && catalog.landmarks.length + own.length === 24, `Expected 24 rest area sites, got ${catalog.landmarks?.length}`);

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

for (const entry of catalog.landmarks) {
  const { variant, hero, demY, meta, treeClear, i18n } = entry;
  const id = hero.id;

  assert.ok(['modern', 'scenic', 'hanok'].includes(variant), `${id}: invalid variant ${variant}`);
  usedVariants.add(variant);
  assert.equal(seenIds.has(id), false, `${id}: duplicate id in catalog`);
  assert.equal(seenNames.has(hero.name), false, `${id}: duplicate Korean name ${hero.name}`);
  seenIds.add(id);
  seenNames.add(hero.name);

  assert.equal(meta.id, id, `${id}: meta.id mismatch`);
  assert.equal(hero.kr, 1, `${id}: kr must be 1`);
  assert.equal(hero.est, 1, `${id}: est must be 1`);
  assert.equal(hero.exclusionRadius, 24, `${id}: exclusionRadius must be 24, got ${hero.exclusionRadius}`);
  assert.ok(hero.lat > 33 && hero.lat < 39 && hero.lon > 124 && hero.lon < 132, `${id}: coordinates outside Korea`);

  const inSeoul25Gu = hero.lat > 37.425 && hero.lat < 37.705 && hero.lon > 126.76 && hero.lon < 127.19;
  assert.equal(inSeoul25Gu, false, `${id}: coordinates (${hero.lat}, ${hero.lon}) must be outside Seoul 25-gu bounding box`);

  assert.ok(Number.isFinite(demY) && demY >= -5 && demY <= 2000, `${id}: invalid demY ${demY}`);

  assert.equal(validGlbs.has(meta.glb), true, `${id}: glb ${meta.glb} is not one of the 3 shared rest area GLBs`);
  assert.equal(meta.glb, `models/heroes/shared-kr-rest-${variant}.glb`, `${id}: glb/variant mismatch`);
  assert.equal(meta.far, false, `${id}: far must be false`);
  assert.equal(meta.approxFacade, true, `${id}: approxFacade must be true`);
  assert.equal(meta.approxDims, true, `${id}: approxDims must be true`);
  assert.equal(meta.yOff, -1.5, `${id}: yOff must be -1.5`);
  assert.ok(Number.isFinite(meta.ry), `${id}: ry must be finite`);
  assert.ok(Number.isFinite(meta.scale) && meta.scale >= 0.90 && meta.scale <= 1.12, `${id}: scale ${meta.scale} out of [0.90, 1.12]`);
  assert.ok(meta.emissiveNight > 0, `${id}: emissiveNight must be positive`);

  const { stats } = validGlbs.get(meta.glb);
  assert.ok(Math.abs(hero.h - stats.max[1] * meta.scale) <= 0.6, `${id}: hero.h ${hero.h} vs scaled GLB height ${(stats.max[1] * meta.scale).toFixed(2)}`);

  assert.ok(Array.isArray(meta.coll) && meta.coll.length >= 1, `${id}: missing walkable coll boxes`);
  for (const box of meta.coll) {
    assert.ok(Array.isArray(box) && box.length >= 5, `${id}: invalid coll box`);
    assert.ok(box[0] < box[1] && box[2] < box[3] && box[4] > 0, `${id}: coll box dimensions invalid`);
  }

  assert.deepEqual(treeClear, [hero.lat, hero.lon, 26, `고속도로 휴게소 ${hero.name}`], `${id}: invalid treeClear`);
  assert.ok(typeof i18n?.[hero.name] === 'string' && i18n[hero.name].length > 0, `${id}: missing name i18n`);
  assert.ok(typeof i18n?.[hero.gu] === 'string' && i18n[hero.gu].length > 0, `${id}: missing gu i18n`);
  assert.equal(catalog.i18n?.[hero.name], i18n[hero.name], `${id}: top-level catalog i18n missing name`);
  assert.equal(catalog.i18n?.[hero.gu], i18n[hero.gu], `${id}: top-level catalog i18n missing gu`);
  assert.equal(seenEnNames.has(i18n[hero.name]), false, `${id}: duplicate English name ${i18n[hero.name]}`);
  seenEnNames.add(i18n[hero.name]);

  const xz = latLonToXZ(hero.lat, hero.lon);
  for (const ex of otherExistingXZ) {
    const d = Math.hypot(xz[0] - ex.xz[0], xz[1] - ex.xz[1]);
    assert.ok(d >= MIN_CLEARANCE_M, `${id}: only ${d.toFixed(1)} m from existing landmark ${ex.id} (< ${MIN_CLEARANCE_M} m)`);
  }
  for (const prev of siteXZ) {
    const d = Math.hypot(xz[0] - prev.xz[0], xz[1] - prev.xz[1]);
    assert.ok(d >= MIN_CLEARANCE_M, `${id}: only ${d.toFixed(1)} m from ${prev.id} (< ${MIN_CLEARANCE_M} m)`);
  }
  siteXZ.push({ id, xz });

  // 3. Conditional post-integration checks when merged into public/data/.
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

assert.equal(usedVariants.size, 3, 'All 3 shared rest area variants must be used across the 24 placements');

console.log(
  `[PASS] Reusable KR Expressway Rest Areas (${catalog.landmarks.length} placements across 3 shared GLBs, ${isIntegrated ? 'integrated' : 'pre-integration'})`,
  archSummary
);
