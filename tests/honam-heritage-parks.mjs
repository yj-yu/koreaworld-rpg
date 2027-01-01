import { prepareLandmarkMaterial } from '../src/surface-highlights.js';
import { terracePads } from '../src/korea-stream.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Raycaster, Vector3 } from 'three';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { inspectGlb, checkGlbStats, checkManifestDoc } from '../public/contribute/asset-checks.mjs';
import { verifyGlbBuffer } from '../scripts/lib/glb-watermark.mjs';
import { hasAiPunct } from '../scripts/lib/ai-punct.mjs';

const PRE_INTEGRATION = process.argv.includes('--pre-integration');
const EXPECTED_IDS = [
  'suncheon-seonamsa-seungseongyo',
  'haenam-daeheungsa-daeungbojeon',
  'damyang-soswaewon',
  'gochang-dolmen-park',
];
const WATER_IDS = new Set(['suncheon-seonamsa-seungseongyo', 'damyang-soswaewon']);

const batchPath = 'scripts/regional-landmarks/batches/honam-heritage-parks.json';
const batchRaw = readFileSync(batchPath, 'utf8');
assert.ok(!hasAiPunct(batchRaw), `${batchPath}: forbidden punctuation found`);
const batch = JSON.parse(batchRaw);
assert.equal(batch.batch, 'honam-heritage-parks');
assert.equal(batch.testFile, 'tests/honam-heritage-parks.mjs');
assert.deepEqual(batch.landmarks.map(l => l.hero.id), EXPECTED_IDS);

for (const file of ['scripts/gen-honam-heritage-parks.mjs', 'tests/honam-heritage-parks.mjs']) {
  assert.ok(!hasAiPunct(readFileSync(file, 'utf8')), `${file}: forbidden punctuation found`);
}

const ws = JSON.parse(readFileSync('public/data/world-static.json', 'utf8'));
const lm = JSON.parse(readFileSync('public/data/landmarks-meta.json', 'utf8'));
const tc = JSON.parse(readFileSync('public/data/landmark-tree-clear.json', 'utf8'));
const en = JSON.parse(readFileSync('public/i18n/en.json', 'utf8'));
const getPublicFile = rel => readFileSync('public/' + rel);

function rectUnionArea(boxes) {
  const xs = [...new Set(boxes.flatMap(b => [b[0], b[1]]))].sort((a, b) => a - b);
  let area = 0;
  for (let i = 0; i < xs.length - 1; i++) {
    const dx = xs[i + 1] - xs[i];
    const iv = boxes.filter(b => b[0] <= xs[i] && b[1] >= xs[i + 1]).map(b => [b[2], b[3]]).sort((a, b) => a[0] - b[0]);
    if (!iv.length) continue;
    let [s, e] = iv[0], cov = 0;
    for (let j = 1; j < iv.length; j++) {
      if (iv[j][0] <= e) e = Math.max(e, iv[j][1]);
      else { cov += e - s; [s, e] = iv[j]; }
    }
    area += dx * (cov + (e - s));
  }
  return area;
}

const summary = [];
for (const entry of batch.landmarks) {
  const { hero, demY, meta, treeClear, i18n } = entry;
  const id = hero.id;
  assert.equal(meta.id, id);
  assert.equal(hero.kr, 1);
  assert.equal(hero.est, 1);
  assert.ok(Number.isFinite(demY) && demY >= -5 && demY <= 2000, `${id}: invalid demY=${demY}`);
  assert.ok(meta.approxFacade && meta.approxDims && !meta.far && meta.emissiveNight > 0);
  assert.ok(meta.yOff >= -0.8 && meta.yOff <= 0.2, `${id}: yOff=${meta.yOff} out of [-0.8, 0.2]`);
  assert.ok(i18n[hero.name] && i18n[hero.gu], `${id}: missing i18n keys`);

  // Contribution manifest checks.
  const contribPath = `contributions/assets/${id}.json`;
  const contribRaw = readFileSync(contribPath, 'utf8');
  assert.ok(!hasAiPunct(contribRaw), `${contribPath}: forbidden punctuation found`);
  const contrib = JSON.parse(contribRaw);
  assert.equal(contrib.id, id);
  assert.equal(contrib.kind, 'landmark');
  assert.equal(contrib.license, 'CC-BY-SA-4.0');
  assert.ok(contrib.ownWork && contrib.noBrands && contrib.aiAssisted);
  assert.deepEqual(contrib.files, [meta.glb]);
  assert.ok(Math.abs(contrib.origin[0] - hero.lon) < 0.001 && Math.abs(contrib.origin[1] - hero.lat) < 0.001, `${id}: origin must be [lon, lat]`);
  const manChk = checkManifestDoc(contrib, id, contribPath, getPublicFile);
  assert.deepEqual(manChk.errors, [], `${id}: manifest errors: ${manChk.errors.join('; ')}`);

  // GLB validation, stats, bounds, materials, and water/glow buckets.
  const glbBuf = readFileSync('public/' + meta.glb);
  const report = await validateBytes(new Uint8Array(glbBuf));
  assert.equal(report.issues.numErrors, 0, `${id}: gltf-validator errors`);
  assert.equal(report.issues.numWarnings, 0, `${id}: gltf-validator warnings`);

  const st = inspectGlb(glbBuf);
  if (id === 'suncheon-seonamsa-seungseongyo') {
    const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(glbBuf).buffer, '');
    scene.updateMatrixWorld(true);
    const live = lm.meta.find(m => m.id === id);
    assert.deepEqual(live.plat, meta.plat);
    assert.equal(live.yOff, .03);
    const credit = verifyGlbBuffer(glbBuf);
    assert.ok(credit.passed);
    const registry = JSON.parse(readFileSync('data/asset-watermark-registry.json', 'utf8'));
    assert.equal(registry.assets.find(a => a.path === meta.glb)?.sha256, credit.sha256);
    assert.equal(live.plat.length, 96);
    assert.equal(live.plat.filter(({pts}) => pts[0][1] >= -7 && pts[2][1] <= 7).length, 56);
    const stone = scene.children.find(o => o.material?.name === 'seonamsa_panel');
    prepareLandmarkMaterial(stone.material, false, null, null, id);
    assert.equal(stone.material.defines.SEUNGSEONGYO, 1);
    const down = z => new Raycaster(new Vector3(-1.5, 8, z), new Vector3(0,-1,0))
      .intersectObject(stone)[0].point.y;
    const steps = [...live.plat].sort((a,b) => a.pts[0][1]-b.pts[0][1]);
    let prev = 0, end = -13.6;
    for (const {pts,h} of steps) {
      const a=pts[0][1], b=pts[2][1];
      assert.equal(a,end);
      assert.ok(Math.abs(h-prev)<.23);
      assert.ok(Math.abs(h-live.yOff-down((a+b)/2))<.002);
      if (Math.abs((a+b)/2)<7) assert.equal(pts[1][0]-pts[0][0],4);
      prev=h;
      end=b;
    }
    assert.equal(end,13.6);
    assert.ok(Math.abs(down(0)-4.7)<.002);
    const clear = new Raycaster(new Vector3(-5,3,0),new Vector3(1,0,0),0,7);
    assert.equal(clear.intersectObject(stone).length,0,'open arch under the pendant');
    const {pads}=JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg;
    const heights=new Float32Array(105*105).fill(160), cover=new Uint8Array(105*105);
    heights[68*105+41]=154;
    terracePads(32,285,heights,cover,cover,pads);
    for(let i=66;i<=70;i++) for(let j=39;j<=43;j++) assert.equal(heights[i*105+j],154);
  }
  if (id === 'gochang-dolmen-park') {
    const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(glbBuf).buffer, '');
    scene.updateMatrixWorld(true);
    const watermark = verifyGlbBuffer(glbBuf);
    const registry = JSON.parse(readFileSync('data/asset-watermark-registry.json', 'utf8'));
    assert.ok(watermark.passed, 'missing Gochang project credit');
    assert.equal(registry.assets.find(a => a.path === meta.glb)?.sha256, watermark.sha256);
    assert.ok(meta.coll.length >= 6);
    assert.equal(st.drawCalls, 2);
    for (const [i,[left,right,back,front,top]] of meta.coll.slice(0,6).entries()) {
      const x=(left+right)/2, z=(back+front)/2;
      const point = new Vector3(x,top+1,z);
      const down = new Raycaster(point,new Vector3(0,-1,0));
      const [crown] = down.intersectObject(scene,true);
      assert.ok(crown && Math.abs(crown.point.y-top)<.32, 'cap height at exhibit '+i);
      const height = [.98, .87, .74, .42, .43, .37][i];
      const up = new Raycaster(new Vector3(x,height,z),new Vector3(0,1,0));
      const [under] = up.intersectObject(scene,true);
      assert.ok(under && under.point.y<crown.point.y-.82, 'open chamber under cap '+i);
    }
  }
  const glbChk = checkGlbStats(st, 'landmark', meta.glb);
  assert.deepEqual(glbChk.errors, [], `${id}: checkGlbStats errors: ${glbChk.errors.join('; ')}`);
  const spanX = st.max[0] - st.min[0];
  const spanZ = st.max[2] - st.min[2];
  const halfDiag = Math.hypot(spanX, spanZ) / 2;
  assert.ok(st.tris >= 1200 && st.tris <= 20000, `${id}: tris=${st.tris} out of [1200, 20000]`);
  assert.ok(st.bytes <= 700000, `${id}: bytes=${st.bytes} > 700000`);
  assert.ok(spanX >= 22 || spanZ >= 22, `${id}: span ${spanX.toFixed(1)}x${spanZ.toFixed(1)}m < 22m`);
  assert.ok(st.min[1] >= -6.5 && st.min[1] <= -1.5, `${id}: minY=${st.min[1]} out of [-6.5, -1.5]`);
  assert.ok(Math.abs(st.max[1] - hero.h) <= 0.5, `${id}: maxY=${st.max[1]} vs hero.h=${hero.h}`);
  assert.ok(meta.r >= Math.ceil(halfDiag), `${id}: meta.r=${meta.r} < ${Math.ceil(halfDiag)}`);

  const json = JSON.parse(glbBuf.toString('utf8', 20, 20 + glbBuf.readUInt32LE(12)));
  if (id === 'haenam-daeheungsa-daeungbojeon') {
    const live = lm.meta.find(m => m.id === id);
    const credit = verifyGlbBuffer(glbBuf);
    const registry = JSON.parse(readFileSync('data/asset-watermark-registry.json', 'utf8'));
    assert.ok(credit.passed);
    assert.equal(registry.assets.find(a => a.path === meta.glb)?.sha256, credit.sha256);
    assert.equal(ws.heroLandmarks.find(e => e.id === id).h, 10.26);
    assert.deepEqual(live.coll, meta.coll);
    assert.deepEqual(live.plat, meta.plat);
    assert.equal(live.plat.length, 9);
    for (const [i, step] of live.plat.slice(1).entries()) {
      assert.equal(step.h, (8-i)/5);
      assert.equal(step.pts[0][1], live.plat[i].pts[2][1]);
      assert.ok(live.coll.every(([l,r,a,b]) => l>0 || r<0 || b<=step.pts[0][1] || a>=step.pts[2][1]));
    }
    const glow = json.materials.find(m => m.name === 'daeheungsa_glow');
    assert.equal(glow.emissiveTexture.index, glow.pbrMetallicRoughness.baseColorTexture.index);
    assert.equal(json.textures.length, 1);
    assert.equal(json.images[json.textures[0].source].name, 'Daeungbojeon and Chimgyeru');
  }
  const mats = json.materials || [];
  const hasWater = WATER_IDS.has(id);
  assert.equal(st.drawCalls, hasWater ? 3 : 2, `${id}: expected ${hasWater ? 3 : 2} draw calls`);
  assert.equal(mats.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 glow material`);
  if (hasWater) {
    assert.ok(mats.some(m => !m.emissiveFactor?.some(v => v > 0) && (m.pbrMetallicRoughness?.roughnessFactor ?? 1) <= 0.45), `${id}: missing glossy water material`);
  }

  // Collision boxes: multi-box, compact, inside GLB bounds + 2 m, < 85% union area.
  assert.ok(Array.isArray(meta.coll) && meta.coll.length >= 2, `${id}: expected >= 2 coll boxes`);
  assert.ok(JSON.stringify(meta.coll).length < 1500, `${id}: coll JSON too long`);
  for (const box of meta.coll) {
    assert.ok(box[0] < box[1] && box[2] < box[3] && box[4] > 0, `${id}: invalid coll box ${JSON.stringify(box)}`);
    assert.ok(box[0] >= st.min[0] - 2 && box[1] <= st.max[0] + 2 && box[2] >= st.min[2] - 2 && box[3] <= st.max[2] + 2, `${id}: coll box outside GLB bounds + 2m`);
  }
  const collRatio = rectUnionArea(meta.coll) / (spanX * spanZ);
  assert.ok(collRatio < 0.85, `${id}: coll union ratio ${(collRatio * 100).toFixed(1)}% >= 85%`);

  if (PRE_INTEGRATION) {
    assert.equal(ws.heroLandmarks.filter(h => h.id === id).length, 0, `${id}: unexpected pre-existing hero ID`);
  } else {
    assert.equal(ws.heroLandmarks.filter(h => h.id === id).length, 1, `${id}: missing from world-static.json`);
    assert.equal(typeof ws.landmarkDemY[id], 'number', `${id}: missing from landmarkDemY`);
    assert.equal(lm.meta.filter(m => m.id === id).length, 1, `${id}: missing from landmarks-meta.json`);
    assert.ok(tc.circles.some(c => c[3] === treeClear[3]), `${id}: missing from landmark-tree-clear.json`);
    assert.equal(en[hero.name], i18n[hero.name], `${id}: missing name in en.json`);
    assert.equal(en[hero.gu], i18n[hero.gu], `${id}: missing gu in en.json`);
  }

  summary.push({ id, tris: st.tris, kb: +(st.bytes / 1024).toFixed(1), draws: st.drawCalls, collPct: +(collRatio * 100).toFixed(1) });
}

console.log(`[PASS] Honam heritage parks (${PRE_INTEGRATION ? 'pre-integration' : 'post-integration'})`, summary);
