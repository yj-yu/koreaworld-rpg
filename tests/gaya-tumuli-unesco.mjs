import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Raycaster, ShaderLib, Vector3 } from 'three';
import { prepareLandmarkMaterial } from '../src/surface-highlights.js';
import { terracePads } from '../src/korea-stream.js';
import { sampleTri } from '../src/streamer.js';
import { verifyGlbBuffer } from '../scripts/lib/glb-watermark.mjs';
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

const EXPECTED_SPECS = [
  { id: 'gimhae-daeseongdong-tumuli', gu: '경남 김해시', enGu: 'Gimhae, Gyeongnam', maxSkirtY: -6.0, yOff: 0.025 },
  { id: 'hapcheon-okjeon-tumuli', gu: '경남 합천군', enGu: 'Hapcheon, Gyeongnam', maxSkirtY: -6.0, yOff: 0.025 },
  { id: 'goseong-songhakdong-tumuli', gu: '경남 고성군', enGu: 'Goseong, Gyeongnam', maxSkirtY: -6.0, yOff: 0.025 },
  { id: 'namwon-yugok-durak-tumuli', gu: '전북 남원시', enGu: 'Namwon, Jeonbuk', maxSkirtY: -6.2, yOff: 0.025 },
  { id: 'changnyeong-gyodong-tumuli', gu: '경남 창녕군', enGu: 'Changnyeong, Gyeongnam', maxSkirtY: -6.0, yOff: 0.025 },
];
const SPEC_BY_ID = new Map(EXPECTED_SPECS.map(s => [s.id, s]));

function readCleanText(rel) {
  const raw = readFileSync(rel, 'utf8');
  assert.equal(FORBIDDEN_PUNCT.test(raw), false, `${rel}: contains forbidden punctuation`);
  assert.equal(PRIVATE_PATH_RE.test(raw), false, `${rel}: contains private filesystem path`);
  return raw;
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

// 1) Hygiene checks on generator, test, and batch manifest.
readCleanText('scripts/gen-gaya-tumuli-unesco.mjs');
readCleanText('tests/gaya-tumuli-unesco.mjs');

const batchPath = 'scripts/regional-landmarks/batches/gaya-tumuli-unesco.json';
const batch = JSON.parse(readCleanText(batchPath));
assert.equal(batch.batch, 'gaya-tumuli-unesco');
assert.equal(batch.testFile, 'tests/gaya-tumuli-unesco.mjs');
assert.deepEqual(batch.landmarks.map(l => l.hero.id), EXPECTED_SPECS.map(s => s.id));

const worldStatic = JSON.parse(readFileSync('public/data/world-static.json', 'utf8'));
const landmarksMeta = JSON.parse(readFileSync('public/data/landmarks-meta.json', 'utf8')).meta;
const treeClear = JSON.parse(readFileSync('public/data/landmark-tree-clear.json', 'utf8')).circles;
const enJson = JSON.parse(readFileSync('public/i18n/en.json', 'utf8'));
const chunksManifest = JSON.parse(readFileSync('public/chunks/manifest.json', 'utf8'));
const bakedChunks = chunksManifest.chunks || {};
const O = getManifestOrigin();
const distM = (lat1, lon1, lat2, lon2) => Math.hypot((lon1 - lon2) * O.kx, (lat2 - lat1) * O.kz);

const seenNames = new Set();
const seenEnNames = new Set();
const batchIdSet = new Set(EXPECTED_SPECS.map(s => s.id));
const summary = [];

for (let i = 0; i < batch.landmarks.length; i++) {
  const entry = batch.landmarks[i];
  const { hero, demY, meta, treeClear: tc, i18n } = entry;
  const id = hero.id;
  const spec = SPEC_BY_ID.get(id);
  assert.ok(spec, `${id}: unexpected landmark id`);

  // Hero & spatial checks
  assert.equal(meta.id, id, `${id}: hero.id/meta.id mismatch`);
  assert.equal(hero.kr, 1, `${id}: kr must be 1`);
  assert.equal(hero.est, 1, `${id}: est must be 1`);
  assert.equal(hero.gu, spec.gu, `${id}: gu mismatch`);
  assert.equal(hero.gu.startsWith('서울'), false, `${id}: must be outside Seoul`);
  assert.equal(templeName(hero.name), null, `${id}: hero.name "${hero.name}" falsely triggers templeName()`);
  assert.ok(Number.isFinite(hero.lat) && hero.lat > 33 && hero.lat < 39, `${id}: invalid lat`);
  assert.ok(Number.isFinite(hero.lon) && hero.lon > 124 && hero.lon < 132, `${id}: invalid lon`);
  const inSeoul25Gu = hero.lat > 37.413 && hero.lat < 37.715 && hero.lon > 126.764 && hero.lon < 127.184;
  assert.equal(inSeoul25Gu, false, `${id}: lies inside Seoul 25-gu bounding box`);
  const [sx, sz] = latLonToXZ(hero.lat, hero.lon);
  const ck = `${Math.floor(sx / 500)},${Math.floor(sz / 500)}`;
  assert.equal(Object.prototype.hasOwnProperty.call(bakedChunks, ck), false, `${id}: lands inside baked chunk ${ck}`);
  assert.ok(Number.isFinite(demY) && demY >= -5 && demY <= 2000, `${id}: invalid demY=${demY}`);

  assert.equal(seenNames.has(hero.name), false, `${id}: duplicate Korean name`);
  seenNames.add(hero.name);

  // CC-BY-SA-4.0 manifest checks
  const manPath = `contributions/assets/${id}.json`;
  assert.equal(existsSync(manPath), true, `${manPath}: missing manifest`);
  const manifest = JSON.parse(readCleanText(manPath));
  const mVal = checkManifest(path.resolve(manPath), manifest);
  assert.deepEqual(mVal.errors, [], `${manPath}: checkManifest errors: ${mVal.errors.join('; ')}`);
  assert.deepEqual(mVal.warnings, [], `${manPath}: checkManifest warnings: ${mVal.warnings.join('; ')}`);
  const mDoc = checkManifestDoc(manifest, id, manPath, rel => readFileSync(`public/${rel}`));
  assert.equal(mDoc.errors.length, 0, `${manPath}: checkManifestDoc errors: ${mDoc.errors.join('; ')}`);
  assert.equal(manifest.kind, 'landmark');
  assert.equal(manifest.license, 'CC-BY-SA-4.0');
  assert.equal(manifest.author, 'yj-yu');
  assert.equal(manifest.ownWork, true);
  assert.equal(manifest.noBrands, true);
  assert.equal(manifest.aiAssisted, true);
  assert.deepEqual(manifest.files, [meta.glb]);
  assert.ok(
    Math.abs(manifest.origin[0] - hero.lon) < 1e-4 && Math.abs(manifest.origin[1] - hero.lat) < 1e-4,
    `${id}: manifest origin must be [lon, lat]`
  );

  // GLB binary, gltf-validator, asset-checks, draw-call & skirt checks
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
  assert.equal(stats.textures.length, 0, `${id}: expected 0 embedded textures, got ${stats.textures.length}`);
  assert.ok(glbBuf.length < 100 * 1024, `${id}: bytes=${glbBuf.length} >= 100 KB`);
  assert.ok(stats.tris >= 1100 && stats.tris <= 4500, `${id}: tris=${stats.tris} outside [1100, 4500]`);
  assert.ok(spanX >= 28 && spanZ >= 26, `${id}: footprint ${spanX.toFixed(1)}x${spanZ.toFixed(1)} m too small`);
  assert.ok(minY <= spec.maxSkirtY && minY >= -10.0, `${id}: minY=${minY.toFixed(2)} not in [-10.0, ${spec.maxSkirtY}]`);
  assert.ok(Math.abs(maxY - hero.h) <= 0.15, `${id}: maxY=${maxY.toFixed(2)} vs hero.h=${hero.h}`);

  const gltfJson = JSON.parse(glbBuf.toString('utf8', 20, 20 + glbBuf.readUInt32LE(12)));
  const mats = gltfJson.materials || [];
  assert.equal(mats.length, 2, `${id}: expected 2 materials`);
  assert.equal(mats.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 emissive material`);

  // Meta, walkable colliders, treeClear, i18n
  assert.equal(meta.far, false);
  assert.equal(meta.approxFacade, true);
  assert.equal(meta.approxDims, true);
  assert.equal(meta.yOff, spec.yOff, `${id}: yOff mismatch`);
  assert.ok(meta.emissiveNight > 0);
  assert.ok(meta.r >= Math.ceil(halfDiag), `${id}: meta.r=${meta.r} < ceil(halfDiag)=${Math.ceil(halfDiag)}`);
  assert.ok(Array.isArray(meta.coll) && meta.coll.length >= 2 && JSON.stringify(meta.coll).length < 1500, `${id}: invalid coll`);
  for (const box of meta.coll) {
    assert.ok(Array.isArray(box) && box.length === 5, `${id}: coll box must be 5-tuple`);
    assert.ok(box[0] < box[1] && box[2] < box[3] && box[4] > 0, `${id}: degenerate coll box`);
    assert.ok(
      box[0] >= minX - 0.5 && box[1] <= maxX + 0.5 && box[2] >= minZ - 0.5 && box[3] <= maxZ + 0.5,
      `${id}: coll box ${JSON.stringify(box)} exceeds GLB bounds [${minX.toFixed(1)}..${maxX.toFixed(1)}, ${minZ.toFixed(1)}..${maxZ.toFixed(1)}]`
    );
  }
  const collRatio = rectUnionArea(meta.coll) / (spanX * spanZ);
  assert.ok(collRatio > 0.15 && collRatio < 0.65, `${id}: coll union ratio ${(collRatio * 100).toFixed(1)}% outside (15%, 65%)`);

  assert.ok(Array.isArray(tc) && tc.length === 4 && tc[2] >= Math.ceil(halfDiag), `${id}: invalid treeClear`);
  assert.equal(tc[3], `지방 랜드마크 ${hero.name}`, `${id}: treeClear comment mismatch`);

  assert.equal(i18n[hero.gu], spec.enGu, `${id}: gu i18n mismatch`);
  assert.equal(enJson[hero.gu], spec.enGu, `${id}: gu i18n differs from en.json`);
  for (const key of [hero.name, hero.gu]) {
    const tr = i18n[key];
    assert.ok(typeof tr === 'string' && tr.trim().length > 0 && !HANGUL_RE.test(tr), `${id}: invalid i18n for "${key}"`);
    assert.equal(FORBIDDEN_PUNCT.test(key) || FORBIDDEN_PUNCT.test(tr), false, `${id}: forbidden punctuation in i18n`);
  }
  assert.equal(seenEnNames.has(i18n[hero.name]), false, `${id}: duplicate English name`);
  seenEnNames.add(i18n[hero.name]);

  // Pairwise and existing-landmark clearance checks (>= 250 m)
  for (let j = i + 1; j < batch.landmarks.length; j++) {
    const other = batch.landmarks[j];
    const d = distM(hero.lat, hero.lon, other.hero.lat, other.hero.lon);
    assert.ok(d >= 250, `${id} vs ${other.hero.id}: distance ${d.toFixed(1)} m < 250 m`);
  }
  for (const h of worldStatic.heroLandmarks || []) {
    if (batchIdSet.has(h.id)) continue;
    const d = distM(hero.lat, hero.lon, h.lat, h.lon);
    assert.ok(d >= 250, `${id} vs existing ${h.id}: distance ${d.toFixed(1)} m < 250 m`);
  }

  // Pre-integration vs live registered checks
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
    collPct: +(collRatio * 100).toFixed(1),
    y: `${minY.toFixed(2)}..${maxY.toFixed(2)}m`,
  });
}

if (!preIntegration) {
  const { pads } = JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg;
  const { assets } = JSON.parse(readFileSync('data/asset-watermark-registry.json'));
  const sites = [...batch.landmarks, ...JSON.parse(readFileSync(
    'scripts/regional-landmarks/batches/yeongnam-heritage-parks.json'
  )).landmarks.filter(e => e.hero.id.endsWith('-tumuli'))];
  assert.equal(sites.length, 7);
  for (const { hero, meta } of sites) {
    const id = hero.id;
    const live = landmarksMeta.find(t => t.id === id);
    assert.deepEqual(live.coll, meta.coll, id);
    assert.equal(live.yOff, .025, id);
    const [x,z] = latLonToXZ(hero.lat, hero.lon);
    const tx = Math.floor(x/1000), tz = Math.floor(z/1000);
    const ground = new Float32Array(105*105), cover = new Uint8Array(ground.length);
    for (let i=0; i<ground.length; i++) ground[i] = (i%105)*3 - Math.floor(i/105)*2;
    terracePads(tx,tz,ground,cover,cover,pads);
    const height = (u,v) => sampleTri(ground,105,105,tx*1000-20,tz*1000-20,10,x+u,z+v,cover);
    for (const u of [-17,0,17]) for (const v of [-12,0,12])
      assert.ok(Math.abs(height(u,v)-height(0,0)) < .001, id+' exposed paths');

    const glb = readFileSync('public/'+meta.glb);
    const credit = verifyGlbBuffer(glb);
    assert.ok(credit.passed, id);
    assert.equal(assets.find(a=>a.path===meta.glb)?.sha256, credit.sha256, id);
    const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(glb).buffer, '');
    scene.updateMatrixWorld(true);
    const panel = scene.children.find(o=>o.material.name.endsWith('_panel'));
    const glow = scene.children.find(o=>o.material.name.endsWith('_glow'));
    const light = glow.material.emissive.clone();
    for (const obj of [panel,glow]) prepareLandmarkMaterial(obj.material,false,null,null,id);
    assert.ok(light.equals(glow.material.emissive), id);
    const shader = { ...ShaderLib.standard, uniforms:{} };
    panel.material.onBeforeCompile(shader);
    assert.equal(shader.uniforms.uRidgeLamps.value.length, 8, id);
    assert.match(shader.fragmentShader, /totalEmissiveRadiance \*= diffuseColor.rgb/, id);
    const top = (a,b) => 15 - new Raycaster(new Vector3(a,15,b),new Vector3(0,-1,0)).intersectObject(panel)[0].distance;
    // Sample the mound itself. Tree canopies can overhang its outer edges.
    const [cx,cz] = {
      'gimhae-daeseongdong-tumuli': [-1,-6],
      'hapcheon-okjeon-tumuli': [-4.8,-7.4],
      'goseong-songhakdong-tumuli': [-4,-6.2],
      'namwon-yugok-durak-tumuli': [-5.4,-5.8],
      'changnyeong-gyodong-tumuli': [-6.8,-5.2],
      'goryeong-jisan-tumuli': [-2.2,-4.2],
      'haman-marisan-tumuli': [-10.6,-3.6],
    }[id];
    const high = top(cx,cz), h = live.coll[0][4];
    assert.ok(Math.abs(high-h)<.2, id+' crown '+high+' vs '+h);
    if (id==='goseong-songhakdong-tumuli') {
      for (const [u,v] of [[-7,-4.4],[-1,-7.1]]) assert.ok(top(u,v)>2,'continuous saddle');
    }
  }
}

console.log(`[PASS] Wave G Batch G2 Gaya Tumuli UNESCO (${preIntegration ? 'pre-integration' : 'integrated'})`, summary);
