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

// Guard generator and test source files against forbidden punctuation.
for (const srcFile of ['scripts/gen-reusable-kr-beaches.mjs', 'tests/reusable-kr-beaches.mjs']) {
  const src = readFileSync(srcFile, 'utf8');
  assert.equal(FORBIDDEN_PUNCT.test(src), false, `${srcFile}: forbidden punctuation found`);
}

// 1. Validate all 3 shared Korean beach archetype GLBs and CC-BY-SA-4.0 manifests.
const ARCHETYPES = [
  { variant: 'pavilion', id: 'shared-kr-beach-pavilion', expectedH: 10.5 },
  { variant: 'boardwalk', id: 'shared-kr-beach-boardwalk', expectedH: 7.5 },
  { variant: 'surf', id: 'shared-kr-beach-surf', expectedH: 7.8 },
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
  assert.deepEqual(manifest.files, [glbRel], `${manifestRel}: files mismatch`);

  const glbBuf = readFileSync(glbDisk);
  const report = await validateBytes(new Uint8Array(glbBuf));
  assert.equal(report.issues.numErrors, 0, `${glbDisk}: gltf-validator errors`);
  assert.equal(report.issues.numWarnings, 0, `${glbDisk}: gltf-validator warnings`);

  const stats = inspectGlb(glbBuf);
  const gCheck = checkGlbStats(stats, 'landmark', glbDisk);
  assert.deepEqual(gCheck.errors, [], `${glbDisk}: asset-checks errors: ${gCheck.errors.join('; ')}`);
  assert.deepEqual(gCheck.warnings, [], `${glbDisk}: asset-checks warnings: ${gCheck.warnings.join('; ')}`);

  assert.equal(stats.drawCalls, 2, `${glbDisk}: expected 2 draw calls (panel + glow), got ${stats.drawCalls}`);
  assert.equal(stats.textures.length, 0, `${glbDisk}: expected 0 embedded textures`);
  assert.ok(stats.bytes < 100 * 1024, `${glbDisk}: size ${stats.bytes} B exceeds 100 KB lean budget`);
  assert.ok(stats.min[1] <= -4.0 && stats.min[1] >= -10.0, `${glbDisk}: minY ${stats.min[1]} outside deep coastal skirt range [-10, -4]`);
  assert.ok(Math.abs(stats.max[1] - arch.expectedH) <= 0.6, `${glbDisk}: maxY ${stats.max[1]} deviates from expected ${arch.expectedH} m`);

  validGlbs.set(glbRel, { arch, stats });
  archSummary.push({
    id: arch.id,
    tris: stats.tris,
    bytes: stats.bytes,
    kb: +(stats.bytes / 1024).toFixed(1),
    draws: stats.drawCalls,
    minY: +stats.min[1].toFixed(2),
    maxY: +stats.max[1].toFixed(2),
  });
}

// 2. Validate declarative placement catalog: scripts/regional-landmarks/reusable/beaches.json.
const catalogPath = 'scripts/regional-landmarks/reusable/beaches.json';
assert.equal(existsSync(catalogPath), true, `Missing placement catalog: ${catalogPath}`);
const catalog = readJsonChecked(catalogPath);
// Sites with their own model are checked by tests/leveled-landmarks.mjs.
const own = Object.values({ ...catalog.own, ...catalog.standalone });
assert.equal(catalog.batch, 'reusable-kr-beaches');
assert.equal(catalog.reusable, true);
assert.equal(catalog.testFile, 'tests/reusable-kr-beaches.mjs');
assert.ok(Array.isArray(catalog.landmarks) && catalog.landmarks.length + own.length >= 24, `Expected >= 24 beach sites, got ${catalog.landmarks?.length}`);

const worldStatic = JSON.parse(readFileSync('public/data/world-static.json', 'utf8'));
const metaDoc = JSON.parse(readFileSync('public/data/landmarks-meta.json', 'utf8'));
const treeClearDoc = JSON.parse(readFileSync('public/data/landmark-tree-clear.json', 'utf8'));
const enDoc = JSON.parse(readFileSync('public/i18n/en.json', 'utf8'));

const catalogIds = new Set(catalog.landmarks.map(l => l.hero.id));
const mergedCount = catalog.landmarks.filter(l => worldStatic.heroLandmarks.some(h => h.id === l.hero.id)).length;
const isIntegrated = mergedCount > 0;

// Check the mapped Gyeongpo pair and the 250 m default for all other pairs.
const otherExistingXZ = worldStatic.heroLandmarks
  .filter(h => !catalogIds.has(h.id) && sharedOnly([{ hero: h }]).length)
  .map(h => ({ id: h.id, xz: latLonToXZ(h.lat, h.lon), site: h }));

const seenIds = new Set();
const seenNames = new Set();
const seenEnNames = new Set();
const siteXZ = [];
const usedVariants = new Set();

for (const entry of catalog.landmarks) {
  const { variant, hero, demY, meta, treeClear, i18n } = entry;
  const id = hero.id;

  assert.ok(['pavilion', 'boardwalk', 'surf'].includes(variant), `${id}: invalid variant ${variant}`);
  usedVariants.add(variant);
  assert.equal(seenIds.has(id), false, `${id}: duplicate id in catalog`);
  assert.equal(seenNames.has(hero.name), false, `${id}: duplicate Korean name ${hero.name}`);
  seenIds.add(id);
  seenNames.add(hero.name);

  assert.equal(meta.id, id, `${id}: meta.id mismatch`);
  assert.equal(hero.kr, 1, `${id}: kr must be 1`);
  assert.equal(hero.est, 1, `${id}: est must be 1`);
  assert.equal(hero.exclusionRadius, 18, `${id}: exclusionRadius must be 18`);
  assert.ok(hero.lat > 33 && hero.lat < 39 && hero.lon > 124 && hero.lon < 132, `${id}: coordinates outside Korea`);
  assert.ok(Number.isFinite(demY) && demY >= -5 && demY <= 2000, `${id}: invalid demY ${demY}`);

  assert.equal(validGlbs.has(meta.glb), true, `${id}: glb ${meta.glb} is not one of the 3 shared beach GLBs`);
  assert.equal(meta.glb, `models/heroes/shared-kr-beach-${variant}.glb`, `${id}: glb/variant mismatch`);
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
  assert.equal(treeClear[2], 20, `${id}: treeClear radius must be 20`);
  assert.equal(treeClear[3], `해수욕장 ${hero.name}`, `${id}: treeClear label mismatch`);

  assert.ok(typeof i18n?.[hero.name] === 'string' && i18n[hero.name].length > 0, `${id}: missing name i18n`);
  assert.ok(typeof i18n?.[hero.gu] === 'string' && i18n[hero.gu].length > 0, `${id}: missing gu i18n`);
  assert.equal(catalog.i18n?.[hero.name], i18n[hero.name], `${id}: top-level catalog i18n missing name`);
  assert.equal(catalog.i18n?.[hero.gu], i18n[hero.gu], `${id}: top-level catalog i18n missing gu`);
  assert.equal(seenEnNames.has(i18n[hero.name]), false, `${id}: duplicate English name ${i18n[hero.name]}`);
  seenEnNames.add(i18n[hero.name]);

  const xz = latLonToXZ(hero.lat, hero.lon);
  for (const ex of otherExistingXZ) {
    const d = Math.hypot(xz[0] - ex.xz[0], xz[1] - ex.xz[1]);
    if (id === 'beach-gangneung-gyeongpo' && ex.id === 'gangneung-skybay') {
      assert.ok(Math.abs(d - 157.34) < 0.1, 'preserve the actual Gyeongpo hotel and plaza spacing');
      assert.ok(d - ex.site.exclusionRadius - hero.exclusionRadius > 75, 'reserve the intervening street');
      assert.ok(ex.site.exclusionOutline.every(p => Math.hypot(...p) <= ex.site.exclusionRadius));
    } else {
      assert.ok(d >= MIN_CLEARANCE_M, `${id}: only ${d.toFixed(1)} m from existing landmark ${ex.id} (< ${MIN_CLEARANCE_M} m)`);
    }
  }
  for (const prev of siteXZ) {
    const d = Math.hypot(xz[0] - prev.xz[0], xz[1] - prev.xz[1]);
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

assert.equal(usedVariants.size, 3, 'All 3 shared beach variants must be used across the 24 placements');

console.log(
  `[PASS] Reusable KR Beaches (${catalog.landmarks.length} placements across 3 shared GLBs, ${isIntegrated ? 'integrated' : 'pre-integration'})`,
  archSummary
);
