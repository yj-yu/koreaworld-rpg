import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { validateBytes } from 'gltf-validator';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { inspectGlb, checkGlbStats } from '../public/contribute/asset-checks.mjs';
import { checkManifest } from '../scripts/validate-assets.mjs';
import { getManifestOrigin } from '../scripts/lib/heritage-park-kit.mjs';
import { sharedOnly } from '../scripts/lib/bespoke-sites.mjs';

const FORBIDDEN_PUNCT = /[\u2014\u2013\u00b7]/;

function readJsonClean(rel) {
  const raw = readFileSync(rel, 'utf8');
  assert.equal(FORBIDDEN_PUNCT.test(raw), false, `${rel}: contains forbidden punctuation`);
  return JSON.parse(raw);
}

// Verify generator and test files themselves contain zero forbidden punctuation.
for (const srcRel of ['scripts/gen-reusable-kr-tollgates.mjs', 'tests/reusable-kr-tollgates.mjs']) {
  assert.equal(
    FORBIDDEN_PUNCT.test(readFileSync(srcRel, 'utf8')),
    false,
    `${srcRel}: contains forbidden punctuation`
  );
}

const EXPECTED_ARCHETYPES = [
  {
    variant: 'mainline',
    id: 'shared-kr-tollgate-mainline',
    glb: 'models/heroes/shared-kr-tollgate-mainline.glb',
    minH: 11.8,
    maxH: 13.2,
    minSpanX: 46.0,
    minSpanZ: 15.0,
    clearHalfX: 14.0,
  },
  {
    variant: 'hanok',
    id: 'shared-kr-tollgate-hanok',
    glb: 'models/heroes/shared-kr-tollgate-hanok.glb',
    minH: 12.8,
    maxH: 14.2,
    minSpanX: 42.0,
    minSpanZ: 15.0,
    clearHalfX: 14.0,
  },
  {
    variant: 'ic',
    id: 'shared-kr-tollgate-ic',
    glb: 'models/heroes/shared-kr-tollgate-ic.glb',
    minH: 9.8,
    maxH: 11.2,
    minSpanX: 32.0,
    minSpanZ: 13.0,
    clearHalfX: 10.5,
  },
];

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

const io = new NodeIO().registerExtensions([KHRMeshQuantization]);

// 1) Verify all 3 shared archetype GLBs, drive-through geometry clearance, and CC-BY-SA-4.0 manifests.
const archStatsByGlb = new Map();
const archSummary = [];
for (const spec of EXPECTED_ARCHETYPES) {
  const glbPath = path.join('public', spec.glb);
  const manifestRel = `contributions/assets/${spec.id}.json`;
  assert.equal(existsSync(glbPath), true, `${glbPath}: missing shared GLB`);
  assert.equal(existsSync(manifestRel), true, `${manifestRel}: missing manifest`);

  const manifestDoc = readJsonClean(manifestRel);
  const mCheck = checkManifest(path.resolve(manifestRel), manifestDoc);
  assert.deepEqual(mCheck.errors, [], `${manifestRel}: manifest errors: ${mCheck.errors.join('; ')}`);
  assert.deepEqual(mCheck.warnings, [], `${manifestRel}: manifest warnings: ${mCheck.warnings.join('; ')}`);
  assert.equal(manifestDoc.license, 'CC-BY-SA-4.0', `${manifestRel}: expected CC-BY-SA-4.0 license`);
  assert.equal(manifestDoc.kind, 'landmark', `${manifestRel}: expected landmark kind`);
  assert.equal(manifestDoc.ownWork, true, `${manifestRel}: expected ownWork true`);
  assert.equal(manifestDoc.noBrands, true, `${manifestRel}: expected noBrands true`);
  assert.deepEqual(manifestDoc.files, [spec.glb], `${manifestRel}: files mismatch`);

  const glbBuf = readFileSync(glbPath);
  const report = await validateBytes(new Uint8Array(glbBuf));
  assert.equal(report.issues.numErrors, 0, `${spec.id}: gltf-validator errors: ${JSON.stringify(report.issues.messages)}`);
  assert.equal(report.issues.numWarnings, 0, `${spec.id}: gltf-validator warnings: ${JSON.stringify(report.issues.messages)}`);

  const stats = inspectGlb(glbBuf);
  const gCheck = checkGlbStats(stats, 'landmark', `${spec.id}.glb`);
  assert.deepEqual(gCheck.errors, [], `${spec.id}: asset-checks errors: ${gCheck.errors.join('; ')}`);
  assert.deepEqual(gCheck.warnings, [], `${spec.id}: asset-checks warnings: ${gCheck.warnings.join('; ')}`);

  assert.equal(stats.drawCalls, 2, `${spec.id}: expected exactly 2 draw calls (panel + glow), got ${stats.drawCalls}`);
  assert.equal(stats.textures.length, 0, `${spec.id}: expected 0 embedded textures`);
  assert.ok(stats.bytes < 100 * 1024, `${spec.id}: ${stats.bytes} bytes >= 100 KB lean budget`);
  assert.ok(stats.tris >= 800 && stats.tris <= 10000, `${spec.id}: unexpected triangle count ${stats.tris}`);
  assert.ok(stats.min[1] <= -4.5 && stats.min[1] >= -10.0, `${spec.id}: deep outer skirt minY=${stats.min[1]} not in [-10, -4.5]`);
  assert.ok(stats.max[1] >= spec.minH && stats.max[1] <= spec.maxH, `${spec.id}: maxY=${stats.max[1]} outside [${spec.minH}, ${spec.maxH}]`);

  const spanX = stats.max[0] - stats.min[0];
  const spanZ = stats.max[2] - stats.min[2];
  assert.ok(spanX >= spec.minSpanX && spanZ >= spec.minSpanZ, `${spec.id}: footprint ${spanX.toFixed(1)}x${spanZ.toFixed(1)} too small`);

  // Verify 100% open drive-through central carriageway below y = 5.4 m (no solid walls/geometry on road!).
  const doc = await io.read(glbPath);
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION').getArray();
      for (let i = 0; i < pos.length; i += 3) {
        const px = pos[i], py = pos[i + 1], pz = pos[i + 2];
        assert.equal(
          Math.abs(px) < spec.clearHalfX && py < 5.4,
          false,
          `${spec.id}: vertex (${px.toFixed(2)}, ${py.toFixed(2)}, ${pz.toFixed(2)}) intrudes into drive-through roadway (|x| < ${spec.clearHalfX}, y < 5.4)`
        );
      }
    }
  }

  archStatsByGlb.set(spec.glb, { spec, stats, spanX, spanZ });
  archSummary.push({
    id: spec.id,
    tris: stats.tris,
    kb: +(stats.bytes / 1024).toFixed(1),
    draws: stats.drawCalls,
    minY: +stats.min[1].toFixed(2),
    maxY: +stats.max[1].toFixed(2),
    footprint: `${spanX.toFixed(1)}x${spanZ.toFixed(1)}`,
  });
}

// 2) Verify declarative placement catalog across 18 iconic Korean expressway tollgates.
const catalog = readJsonClean('scripts/regional-landmarks/reusable/tollgates.json');
assert.equal(catalog.catalog, 'reusable-kr-tollgates');
assert.equal(catalog.batch, 'reusable-kr-tollgates');
assert.equal(catalog.testFile, 'tests/reusable-kr-tollgates.mjs');
assert.ok(Array.isArray(catalog.landmarks), 'tollgates.json: landmarks must be an array');
// Sites with their own model are checked by tests/leveled-landmarks.mjs.
const own = Object.values({ ...catalog.own, ...catalog.standalone });
assert.equal(catalog.landmarks.length + own.length, 18, `tollgates.json: expected 18 sites, got ${catalog.landmarks.length}`);

const worldStatic = JSON.parse(readFileSync('public/data/world-static.json', 'utf8'));
const metaDoc = JSON.parse(readFileSync('public/data/landmarks-meta.json', 'utf8'));
const treeClearDoc = JSON.parse(readFileSync('public/data/landmark-tree-clear.json', 'utf8'));
const enDoc = JSON.parse(readFileSync('public/i18n/en.json', 'utf8'));
const O = getManifestOrigin();
const distM = (lat1, lon1, lat2, lon2) => Math.hypot((lon1 - lon2) * O.kx, (lat2 - lat1) * O.kz);

const existingHeroes = Array.isArray(worldStatic.heroLandmarks) ? worldStatic.heroLandmarks : [];
const catalogIdSet = new Set(catalog.landmarks.map(e => e.hero.id));
assert.equal(catalogIdSet.size, catalog.landmarks.length, 'tollgates.json: duplicate landmark IDs detected');

const variantCounts = { mainline: 0, hanok: 0, ic: 0 };
const seenNames = new Set();
const seenEnNames = new Set();
const seenI18n = new Map();
let minHeroClearance = Infinity;
let minSiblingClearance = Infinity;

for (let i = 0; i < catalog.landmarks.length; i++) {
  const entry = catalog.landmarks[i];
  const { variant, hero, demY, meta, treeClear, i18n } = entry;
  const id = hero.id;

  assert.ok(variant in variantCounts, `${id}: unknown variant ${variant}`);
  variantCounts[variant]++;

  const archInfo = archStatsByGlb.get(meta.glb);
  assert.ok(archInfo, `${id}: meta.glb "${meta.glb}" is not one of the 3 shared tollgate GLBs`);
  assert.equal(archInfo.spec.variant, variant, `${id}: variant "${variant}" does not match glb "${meta.glb}"`);

  assert.equal(meta.id, id, `${id}: meta.id mismatch`);
  assert.equal(hero.kr, 1, `${id}: hero.kr must be 1`);
  assert.equal(hero.est, 1, `${id}: hero.est must be 1`);
  assert.equal(hero.exclusionRadius, 12, `${id}: hero.exclusionRadius must be 12`);
  assert.equal(hero.gu.startsWith('서울'), false, `${id}: must be outside Seoul 25-gu chunks`);
  assert.ok(Number.isFinite(hero.lat) && hero.lat > 33 && hero.lat < 39, `${id}: invalid lat`);
  assert.ok(Number.isFinite(hero.lon) && hero.lon > 124 && hero.lon < 132, `${id}: invalid lon`);
  assert.ok(Number.isFinite(demY) && demY >= -5 && demY <= 2000, `${id}: invalid demY ${demY}`);
  assert.equal(seenNames.has(hero.name), false, `${id}: duplicate Korean name ${hero.name}`);
  seenNames.add(hero.name);

  assert.equal(meta.far, false, `${id}: meta.far must be false`);
  assert.equal(meta.approxFacade, true, `${id}: meta.approxFacade must be true`);
  assert.equal(meta.approxDims, true, `${id}: meta.approxDims must be true`);
  assert.equal(meta.yOff, 0, `${id}: meta.yOff must be 0 so road drive-through floor stays flush at y=0`);
  assert.ok(Number.isFinite(meta.ry), `${id}: meta.ry must be finite`);
  assert.ok(Number.isFinite(meta.scale) && meta.scale >= 0.95 && meta.scale <= 1.12, `${id}: scale ${meta.scale} outside [0.95, 1.12]`);
  assert.ok(meta.emissiveNight > 0, `${id}: meta.emissiveNight must be > 0`);

  const expectedH = archInfo.stats.max[1] * meta.scale;
  assert.ok(Math.abs(hero.h - expectedH) < 0.15, `${id}: hero.h ${hero.h} vs scaled height ${expectedH.toFixed(2)}`);

  // Outer-only drive-through-safe collision boxes: NEVER block central carriageway (|x| < 10 m)!
  assert.ok(Array.isArray(meta.coll) && meta.coll.length >= 2 && JSON.stringify(meta.coll).length < 1500, `${id}: invalid coll`);
  const scaledMinX = archInfo.stats.min[0] * meta.scale - 1.5;
  const scaledMaxX = archInfo.stats.max[0] * meta.scale + 1.5;
  const scaledMinZ = archInfo.stats.min[2] * meta.scale - 1.5;
  const scaledMaxZ = archInfo.stats.max[2] * meta.scale + 1.5;
  const minClearHalfX = variant === 'ic' ? 10.0 : 14.0;
  for (const box of meta.coll) {
    assert.ok(Array.isArray(box) && box.length === 5, `${id}: coll box must be [x0, x1, z0, z1, h]`);
    assert.ok(box[0] < box[1] && box[2] < box[3] && box[4] > 0, `${id}: invalid coll box ${JSON.stringify(box)}`);
    assert.ok(box[0] >= scaledMinX && box[1] <= scaledMaxX && box[2] >= scaledMinZ && box[3] <= scaledMaxZ, `${id}: coll box outside scaled footprint`);
    // Strict drive-through assertion: box must stay completely on left (x1 <= -minClearHalfX) or right (x0 >= minClearHalfX)
    assert.ok(
      box[1] <= -minClearHalfX || box[0] >= minClearHalfX,
      `${id}: coll box ${JSON.stringify(box)} blocks central carriageway (|x| < ${minClearHalfX} m)`
    );
  }
  const collRatio = rectUnionArea(meta.coll) / (archInfo.spanX * meta.scale * archInfo.spanZ * meta.scale);
  assert.ok(collRatio > 0.10 && collRatio < 0.55, `${id}: coll ratio ${(collRatio * 100).toFixed(1)}% outside expected outer-wing range (10%, 55%)`);

  // Tree clear tuple check: [lat, lon, 20, '톨게이트 ' + name].
  assert.ok(Array.isArray(treeClear) && treeClear.length === 4, `${id}: invalid treeClear`);
  assert.ok(Math.abs(treeClear[0] - hero.lat) < 1e-5 && Math.abs(treeClear[1] - hero.lon) < 1e-5, `${id}: treeClear coords mismatch`);
  assert.equal(treeClear[2], 20, `${id}: treeClear radius must be 20`);
  assert.equal(treeClear[3], `톨게이트 ${hero.name}`, `${id}: treeClear label mismatch`);

  // i18n completeness, unique English names, and consistency with public/i18n/en.json.
  assert.ok(i18n && typeof i18n[hero.name] === 'string' && i18n[hero.name].trim().length > 0, `${id}: missing i18n for name`);
  assert.ok(typeof i18n[hero.gu] === 'string' && i18n[hero.gu].trim().length > 0, `${id}: missing i18n for gu`);
  assert.equal(seenEnNames.has(i18n[hero.name]), false, `${id}: duplicate English name ${i18n[hero.name]}`);
  seenEnNames.add(i18n[hero.name]);
  for (const [k, v] of Object.entries(i18n)) {
    if (seenI18n.has(k)) assert.equal(seenI18n.get(k), v, `${id}: conflicting batch i18n for "${k}"`);
    else seenI18n.set(k, v);
    if (Object.prototype.hasOwnProperty.call(enDoc, k)) {
      assert.equal(enDoc[k], v, `${id}: i18n["${k}"] conflicts with public/i18n/en.json ("${enDoc[k]}" vs "${v}")`);
    }
  }

  // Clearance >= 250 m vs all sibling sites.
  for (let j = i + 1; j < catalog.landmarks.length; j++) {
    const other = catalog.landmarks[j];
    const d = distM(hero.lat, hero.lon, other.hero.lat, other.hero.lon);
    if (d < minSiblingClearance) minSiblingClearance = d;
    assert.ok(d >= 250, `${id} vs ${other.hero.id}: distance ${d.toFixed(1)} m < 250 m`);
  }

  // Clearance >= 250 m vs all other landmarks in world-static.json.
  for (const h of existingHeroes) {
    if (catalogIdSet.has(h.id) || !sharedOnly([{ hero: h }]).length) continue;
    const d = distM(hero.lat, hero.lon, h.lat, h.lon);
    if (d < minHeroClearance) minHeroClearance = d;
    assert.ok(d >= 250, `${id} vs existing ${h.id}: distance ${d.toFixed(1)} m < 250 m`);
  }
}

for (const variant of own) variantCounts[variant]++;
assert.equal(variantCounts.mainline, 9, `expected 9 mainline tollgates, got ${variantCounts.mainline}`);
assert.equal(variantCounts.hanok, 5, `expected 5 hanok tollgates, got ${variantCounts.hanok}`);
assert.equal(variantCounts.ic, 4, `expected 4 ic tollgates, got ${variantCounts.ic}`);

// 3) Conditional post-integration verification when merged into public/data/*.json and public/i18n/en.json.
const registeredInWorld = existingHeroes.filter(h => catalogIdSet.has(h.id)).length;
const registeredInMeta = (metaDoc.meta || []).filter(m => catalogIdSet.has(m.id)).length;
const isIntegrated = registeredInWorld > 0 || registeredInMeta > 0;

if (isIntegrated) {
  for (const entry of sharedOnly(catalog.landmarks)) {
    const { hero, meta, i18n } = entry;
    const id = hero.id;
    const wMatches = existingHeroes.filter(h => h.id === id);
    const mMatches = (metaDoc.meta || []).filter(m => m.id === id);
    assert.equal(wMatches.length, 1, `${id}: expected 1 entry in world-static.json, got ${wMatches.length}`);
    assert.equal(typeof worldStatic.landmarkDemY?.[id], 'number', `${id}: missing landmarkDemY in world-static.json`);
    assert.equal(mMatches.length, 1, `${id}: expected 1 entry in landmarks-meta.json, got ${mMatches.length}`);
    if (mMatches[0].glb === `models/heroes/${id}.glb`) continue; // the site has since gained its own model
    assert.equal(mMatches[0].glb, meta.glb, `${id}: landmarks-meta.json glb mismatch`);
    assert.equal(mMatches[0].scale, meta.scale, `${id}: landmarks-meta.json scale mismatch`);
    assert.equal(mMatches[0].ry, meta.ry, `${id}: landmarks-meta.json ry mismatch`);
    assert.equal(mMatches[0].yOff, 0, `${id}: landmarks-meta.json yOff mismatch`);
    assert.ok(
      (treeClearDoc.circles || []).some(c => Math.abs(c[0] - hero.lat) < 0.001 && Math.abs(c[1] - hero.lon) < 0.001),
      `${id}: missing treeClear circle in landmark-tree-clear.json`
    );
    assert.equal(enDoc[hero.name], i18n[hero.name], `${id}: missing name in public/i18n/en.json`);
    assert.equal(enDoc[hero.gu], i18n[hero.gu], `${id}: missing gu in public/i18n/en.json`);
  }
}

console.log(
  `[PASS] Reusable Korean Expressway Tollgates (${isIntegrated ? 'integrated' : 'pre-integration'}): 3 shared GLBs, ${catalog.landmarks.length} regional sites, 100% open drive-through clearance`,
  {
    archetypes: archSummary,
    variantCounts,
    minHeroClearanceM: Math.round(minHeroClearance),
    minSiblingClearanceM: Math.round(minSiblingClearance),
  }
);
