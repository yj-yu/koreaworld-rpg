import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { validateBytes } from 'gltf-validator';
import { inspectGlb, checkGlbStats } from '../public/contribute/asset-checks.mjs';
import { templeName } from '../public/journey/bell-core.js';
import { checkManifest } from '../scripts/validate-assets.mjs';
import { getManifestOrigin, latLonToXZ } from '../scripts/lib/heritage-park-kit.mjs';
import { sharedOnly } from '../scripts/lib/bespoke-sites.mjs';

const FORBIDDEN_PUNCT = /[\u2014\u2013\u00b7]/;
const PRIVATE_PATH_RE = new RegExp(['', 'home', ''].join('/') + '|' + ['', 'Users', ''].join('/') + '|[A-Za-z]:\\\\Users\\\\');

function readJsonClean(rel) {
  const raw = readFileSync(rel, 'utf8');
  assert.equal(FORBIDDEN_PUNCT.test(raw), false, `${rel}: contains forbidden punctuation`);
  return JSON.parse(raw);
}

// Verify generator and test source files themselves have zero forbidden punctuation and zero private paths.
for (const srcRel of [
  'scripts/gen-reusable-kr-temple-ruins-stone-pagodas.mjs',
  'tests/reusable-kr-temple-ruins-stone-pagodas.mjs',
]) {
  const src = readFileSync(srcRel, 'utf8');
  assert.equal(FORBIDDEN_PUNCT.test(src), false, `${srcRel}: contains forbidden punctuation`);
  assert.equal(PRIVATE_PATH_RE.test(src), false, `${srcRel}: contains private filesystem path`);
}

const EXPECTED_ARCHETYPES = [
  {
    variant: 'ruin-twin-pagoda',
    id: 'shared-kr-ruin-twin-pagoda',
    glb: 'models/heroes/shared-kr-ruin-twin-pagoda.glb',
    minH: 11.8,
    maxH: 12.6,
    minSkirtY: -10.0,
    maxSkirtY: -8.5,
    minSpanX: 38.0,
    minSpanZ: 34.0,
    exR: 25,
    tcR: 28,
    near: 1700,
    pre: 340,
    ev: 680,
    emissiveNight: 1.25,
    treePrefix: '사지',
  },
  {
    variant: 'cliff-buddha-shrine',
    id: 'shared-kr-cliff-buddha-shrine',
    glb: 'models/heroes/shared-kr-cliff-buddha-shrine.glb',
    minH: 12.2,
    maxH: 13.0,
    minSkirtY: -14.5,
    maxSkirtY: -12.5,
    minSpanX: 28.0,
    minSpanZ: 26.0,
    exR: 23,
    tcR: 26,
    near: 1650,
    pre: 330,
    ev: 660,
    emissiveNight: 1.25,
    treePrefix: '마애불',
  },
  {
    variant: 'stupa-stele-pavilion',
    id: 'shared-kr-stupa-stele-pavilion',
    glb: 'models/heroes/shared-kr-stupa-stele-pavilion.glb',
    minH: 9.4,
    maxH: 10.2,
    minSkirtY: -10.0,
    maxSkirtY: -8.5,
    minSpanX: 34.0,
    minSpanZ: 30.0,
    exR: 24,
    tcR: 27,
    near: 1650,
    pre: 330,
    ev: 660,
    emissiveNight: 1.25,
    treePrefix: '승탑지',
  },
];

// Steep mountain/cliff temple-ruin sites requiring verified skirt burial depth below center elevation.
const STEEP_BURIAL_FLOORS = {
  'ruin-gyeongju-chilbulam': -14.60, // 14.08 m Namsan cliff drop + >0.50 m margin
  'ruin-uiseong-bingsansaji': -7.80,
  'ruin-seosan-yonghyeonri-buddha': -8.20,
  'ruin-andong-icheondong-buddha': -7.50,
  'ruin-yeongcheon-geojoam': -7.50,
  'ruin-wonju-beopcheonsaji': -6.90,
};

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

// 1) Verify all 3 shared archetype GLBs and their CC-BY-SA-4.0 manifests.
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
  assert.equal(manifestDoc.author, 'yj-yu', `${manifestRel}: expected author yj-yu`);
  assert.equal(manifestDoc.ownWork, true, `${manifestRel}: expected ownWork true`);
  assert.equal(manifestDoc.noBrands, true, `${manifestRel}: expected noBrands true`);
  assert.equal(manifestDoc.aiAssisted, true, `${manifestRel}: expected aiAssisted true`);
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
  assert.ok(stats.tris >= 1100 && stats.tris <= 2300, `${spec.id}: triangle count ${stats.tris} outside [1100, 2300]`);
  assert.ok(
    stats.min[1] <= spec.maxSkirtY && stats.min[1] >= spec.minSkirtY,
    `${spec.id}: deep skirt minY=${stats.min[1]} not in [${spec.minSkirtY}, ${spec.maxSkirtY}]`
  );
  assert.ok(stats.max[1] >= spec.minH && stats.max[1] <= spec.maxH, `${spec.id}: maxY=${stats.max[1]} outside [${spec.minH}, ${spec.maxH}]`);

  const spanX = stats.max[0] - stats.min[0];
  const spanZ = stats.max[2] - stats.min[2];
  assert.ok(spanX >= spec.minSpanX && spanZ >= spec.minSpanZ, `${spec.id}: footprint ${spanX.toFixed(1)}x${spanZ.toFixed(1)} too small`);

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

// 2) Verify declarative placement catalog across 18 regional Korean temple-ruin/pagoda sites.
const catalog = readJsonClean('scripts/regional-landmarks/reusable/temple-ruins-stone-pagodas.json');
// Sites with their own model are checked by tests/leveled-landmarks.mjs.
const own = Object.values(catalog.own || {});
assert.equal(catalog.catalog, 'reusable-kr-temple-ruins-stone-pagodas');
assert.equal(catalog.batch, 'reusable-kr-temple-ruins-stone-pagodas');
assert.equal(catalog.testFile, 'tests/reusable-kr-temple-ruins-stone-pagodas.mjs');
assert.ok(Array.isArray(catalog.landmarks), 'temple-ruins-stone-pagodas.json: landmarks must be an array');
assert.equal(catalog.landmarks.length + own.length, 18, `temple-ruins-stone-pagodas.json: expected 18 sites, got ${catalog.landmarks.length}`);

const worldStatic = JSON.parse(readFileSync('public/data/world-static.json', 'utf8'));
const metaDoc = JSON.parse(readFileSync('public/data/landmarks-meta.json', 'utf8'));
const treeClearDoc = JSON.parse(readFileSync('public/data/landmark-tree-clear.json', 'utf8'));
const enDoc = JSON.parse(readFileSync('public/i18n/en.json', 'utf8'));
const manifestDoc = JSON.parse(readFileSync('public/chunks/manifest.json', 'utf8'));
const bakedChunks = manifestDoc.chunks || {};
const O = getManifestOrigin();
const distM = (lat1, lon1, lat2, lon2) => Math.hypot((lon1 - lon2) * O.kx, (lat2 - lat1) * O.kz);

const existingHeroes = Array.isArray(worldStatic.heroLandmarks) ? worldStatic.heroLandmarks : [];
const catalogIdSet = new Set(catalog.landmarks.map(e => e.hero.id));
assert.equal(catalogIdSet.size, catalog.landmarks.length, 'temple-ruins-stone-pagodas.json: duplicate landmark IDs detected');

const variantCounts = { 'ruin-twin-pagoda': 0, 'cliff-buddha-shrine': 0, 'stupa-stele-pavilion': 0 };
for (const variant of own) variantCounts[variant]++;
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
  assert.ok(archInfo, `${id}: meta.glb "${meta.glb}" is not one of the 3 shared GLBs`);
  assert.equal(archInfo.spec.variant, variant, `${id}: variant "${variant}" does not match glb "${meta.glb}"`);

  assert.equal(meta.id, id, `${id}: meta.id mismatch`);
  assert.equal(hero.kr, 1, `${id}: hero.kr must be 1`);
  assert.equal(hero.est, 1, `${id}: hero.est must be 1`);
  assert.equal(hero.exclusionRadius, archInfo.spec.exR, `${id}: hero.exclusionRadius must be ${archInfo.spec.exR}`);
  assert.equal(hero.gu.startsWith('서울'), false, `${id}: gu "${hero.gu}" must be outside Seoul`);
  assert.equal(templeName(hero.name), null, `${id}: hero.name "${hero.name}" falsely triggers bell-core templeName()`);
  assert.equal(hero.name.includes('[SUB]'), false, `${id}: hero.name must not include [SUB] marker`);
  assert.ok(Number.isFinite(hero.lat) && hero.lat > 33 && hero.lat < 39, `${id}: invalid lat`);
  assert.ok(Number.isFinite(hero.lon) && hero.lon > 124 && hero.lon < 132, `${id}: invalid lon`);
  const inSeoul25Gu = hero.lat > 37.413 && hero.lat < 37.715 && hero.lon > 126.764 && hero.lon < 127.184;
  assert.equal(inSeoul25Gu, false, `${id}: lies inside exact Seoul 25-gu bounding box`);
  const [sx, sz] = latLonToXZ(hero.lat, hero.lon);
  const ck = `${Math.floor(sx / 500)},${Math.floor(sz / 500)}`;
  assert.equal(Object.prototype.hasOwnProperty.call(bakedChunks, ck), false, `${id}: lands inside baked chunk ${ck}`);
  assert.ok(Number.isFinite(demY) && demY >= 0 && demY <= 2000, `${id}: invalid demY ${demY}`);
  assert.equal(seenNames.has(hero.name), false, `${id}: duplicate Korean name ${hero.name}`);
  seenNames.add(hero.name);

  assert.equal(meta.far, false, `${id}: meta.far must be false`);
  assert.equal(meta.near, archInfo.spec.near, `${id}: meta.near must be ${archInfo.spec.near}`);
  assert.equal(meta.pre, archInfo.spec.pre, `${id}: meta.pre must be ${archInfo.spec.pre}`);
  assert.equal(meta.ev, archInfo.spec.ev, `${id}: meta.ev must be ${archInfo.spec.ev}`);
  assert.equal(meta.approxFacade, true, `${id}: meta.approxFacade must be true`);
  assert.equal(meta.approxDims, true, `${id}: meta.approxDims must be true`);
  assert.ok(Number.isFinite(meta.yOff) && meta.yOff <= -1.0 && meta.yOff >= -4.5, `${id}: meta.yOff ${meta.yOff} outside [-4.5, -1.0]`);
  assert.equal(meta.emissiveNight, archInfo.spec.emissiveNight, `${id}: meta.emissiveNight must be ${archInfo.spec.emissiveNight}`);
  assert.ok(Number.isFinite(meta.ry), `${id}: meta.ry must be finite`);
  assert.ok(Number.isFinite(meta.scale) && meta.scale >= 0.90 && meta.scale <= 1.12, `${id}: scale ${meta.scale} outside [0.90, 1.12]`);

  if (Object.prototype.hasOwnProperty.call(STEEP_BURIAL_FLOORS, id)) {
    const skirtFloor = meta.yOff + archInfo.stats.min[1] * meta.scale;
    assert.ok(
      skirtFloor <= STEEP_BURIAL_FLOORS[id],
      `${id}: steep skirt bottom ${skirtFloor.toFixed(2)} m exceeds required floor ${STEEP_BURIAL_FLOORS[id]} m`
    );
  }

  const expectedH = archInfo.stats.max[1] * meta.scale;
  assert.ok(Math.abs(hero.h - expectedH) < 0.15, `${id}: hero.h ${hero.h} vs scaled height ${expectedH.toFixed(2)}`);

  // Walkable collision boxes validation.
  assert.ok(Array.isArray(meta.coll) && meta.coll.length >= 2 && JSON.stringify(meta.coll).length < 1500, `${id}: invalid coll`);
  const scaledMinX = archInfo.stats.min[0] * meta.scale - 1.5;
  const scaledMaxX = archInfo.stats.max[0] * meta.scale + 1.5;
  const scaledMinZ = archInfo.stats.min[2] * meta.scale - 1.5;
  const scaledMaxZ = archInfo.stats.max[2] * meta.scale + 1.5;
  for (const box of meta.coll) {
    assert.ok(Array.isArray(box) && box.length === 5, `${id}: coll box must be [x0, x1, z0, z1, h]`);
    assert.ok(box[0] < box[1] && box[2] < box[3] && box[4] > 0, `${id}: invalid coll box ${JSON.stringify(box)}`);
    assert.ok(box[0] >= scaledMinX && box[1] <= scaledMaxX && box[2] >= scaledMinZ && box[3] <= scaledMaxZ, `${id}: coll box outside scaled footprint`);
  }
  // Confirm central archaeological plaza, prayer court, and front stair approaches stay walkable!
  if (variant === 'ruin-twin-pagoda') {
    for (const box of meta.coll) {
      const blocksSouthApproach = box[0] < 3.0 * meta.scale && box[1] > -3.0 * meta.scale && box[2] < 14.0 * meta.scale && box[3] > 3.0 * meta.scale;
      assert.equal(blocksSouthApproach, false, `${id}: coll box ${JSON.stringify(box)} blocks central pagoda plaza`);
    }
  } else if (variant === 'cliff-buddha-shrine') {
    for (const box of meta.coll) {
      const blocksPrayerCourt = box[0] < 3.6 * meta.scale && box[1] > -3.6 * meta.scale && box[2] < 11.0 * meta.scale && box[3] > -3.5 * meta.scale;
      assert.equal(blocksPrayerCourt, false, `${id}: coll box ${JSON.stringify(box)} blocks central prayer court and stairs`);
    }
  } else if (variant === 'stupa-stele-pavilion') {
    for (const box of meta.coll) {
      const blocksCentralStairs = box[0] < 2.2 * meta.scale && box[1] > -2.2 * meta.scale && box[2] < 12.0 * meta.scale && box[3] > -8.0 * meta.scale;
      assert.equal(blocksCentralStairs, false, `${id}: coll box ${JSON.stringify(box)} blocks central stairs and terrace axis`);
    }
  }

  const collRatio = rectUnionArea(meta.coll) / (archInfo.spanX * meta.scale * archInfo.spanZ * meta.scale);
  assert.ok(collRatio > 0.05 && collRatio < 0.65, `${id}: coll ratio ${(collRatio * 100).toFixed(1)}% outside walkable range (5%, 65%)`);

  // Tree clear tuple check.
  assert.ok(Array.isArray(treeClear) && treeClear.length === 4, `${id}: invalid treeClear`);
  assert.ok(Math.abs(treeClear[0] - hero.lat) < 1e-5 && Math.abs(treeClear[1] - hero.lon) < 1e-5, `${id}: treeClear coords mismatch`);
  assert.equal(treeClear[2], archInfo.spec.tcR, `${id}: treeClear radius must be ${archInfo.spec.tcR}`);
  assert.equal(treeClear[3], `${archInfo.spec.treePrefix} ${hero.name}`, `${id}: treeClear label mismatch`);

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

assert.equal(variantCounts['ruin-twin-pagoda'], 6, `expected 6 ruin-twin-pagoda sites, got ${variantCounts['ruin-twin-pagoda']}`);
assert.equal(variantCounts['cliff-buddha-shrine'], 6, `expected 6 cliff-buddha-shrine sites, got ${variantCounts['cliff-buddha-shrine']}`);
assert.equal(variantCounts['stupa-stele-pavilion'], 6, `expected 6 stupa-stele-pavilion sites, got ${variantCounts['stupa-stele-pavilion']}`);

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
    assert.equal(mMatches[0].yOff, meta.yOff, `${id}: landmarks-meta.json yOff mismatch`);
    assert.ok(
      (treeClearDoc.circles || []).some(c => Math.abs(c[0] - hero.lat) < 0.001 && Math.abs(c[1] - hero.lon) < 0.001),
      `${id}: missing treeClear circle in landmark-tree-clear.json`
    );
    assert.equal(enDoc[hero.name], i18n[hero.name], `${id}: missing name in public/i18n/en.json`);
    assert.equal(enDoc[hero.gu], i18n[hero.gu], `${id}: missing gu in public/i18n/en.json`);
  }
}

console.log(
  `[PASS] Reusable Korean Temple Ruins & Stone Pagodas (${isIntegrated ? 'integrated' : 'pre-integration'}): 3 shared GLBs, ${catalog.landmarks.length} regional sites`,
  {
    archetypes: archSummary,
    variantCounts,
    minHeroClearanceM: Math.round(minHeroClearance),
    minSiblingClearanceM: Math.round(minSiblingClearance),
  }
);
