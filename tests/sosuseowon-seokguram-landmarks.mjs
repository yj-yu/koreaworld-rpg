import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';

const bytes = path => readFileSync('public/' + path);
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

async function checkHeritage({ id, name, enName, gu, h, maxTris, maxBytes }) {
  const heroes = worldStatic.heroLandmarks.filter(e => e.id === id);
  assert.equal(heroes.length, 1, `${id}: expected single heroLandmarks entry`);
  const [hero] = heroes;
  assert.equal(hero.name, name);
  assert.equal(hero.gu, gu);
  assert.equal(en[name], enName);
  assert.ok(en[gu], `${id}: missing English translation for ${gu}`);
  assert.equal(hero.kr, 1, `${id}: expected kr=1`);
  assert.equal(hero.est, 1, `${id}: expected est=1`);
  assert.ok(Math.abs(hero.h - h) < 0.5, `${id}: height mismatch`);
  assert.ok(typeof worldStatic.landmarkDemY[id] === 'number', `${id}: missing landmarkDemY`);

  const entries = meta.filter(e => e.id === id);
  assert.equal(entries.length, 1, `${id}: expected single landmarks-meta entry`);
  const [asset] = entries;
  assert.ok(asset.approxFacade && asset.approxDims && !asset.far && asset.coll.length === (id === 'gyeongju-seokguram' ? 2 : 1));
  assert.equal(asset.yOff, 0);
  const grotto = id === 'gyeongju-seokguram';
  const [landing, ...steps] = asset.plat;
  assert.equal(landing.h, grotto ? .57 : .79);
  const count = grotto ? 19 : 5;
  assert.equal(steps.length, grotto ? count : count + 7);
  for (let i = 0; i < count; i++) {
    const rise = (i === 0 ? landing.h : steps[i-1].h) - steps[i].h;
    assert.ok(Math.abs(rise - (grotto ? .22 : .17)) < .001);
  }

  const manifest = JSON.parse(readFileSync(`contributions/assets/${id}.json`, 'utf8'));
  assert.equal(manifest.id, id);
  assert.equal(manifest.license, 'CC-BY-SA-4.0');
  assert.deepEqual(manifest.files, [asset.glb]);

  const glb = bytes(asset.glb);
  const report = await validateBytes(glb);
  assert.equal(report.issues.numErrors, 0, `${id}: gltf-validator errors`);
  assert.equal(report.issues.numWarnings, 0, `${id}: gltf-validator warnings`);

  const model = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const draws = model.meshes.flatMap(m => m.primitives);
  const triangles = draws.reduce((sum, p) => sum + model.accessors[p.indices].count / 3, 0);
  assert.equal(draws.length, 2, `${id}: expected 2 draw calls (panel + glow)`);
  assert.ok(triangles <= maxTris && glb.length <= maxBytes, `${id}: budget exceeded (${triangles} tris, ${glb.length} bytes)`);
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 2, `${id}: missing interior or exterior lighting`);

  const surface = draws.find(p => model.materials[p.material].emissiveTexture);
  assert.ok(surface && surface.attributes.TEXCOORD_0 != null && surface.attributes.TEXCOORD_1 != null);
  assert.ok(model.materials[surface.material].pbrMetallicRoughness.baseColorTexture.texCoord === 1);

  let minY = Infinity, maxY = -Infinity;
  for (const node of model.nodes) {
    const a = model.accessors[model.meshes[node.mesh].primitives[0].attributes.POSITION];
    const yAt = y => (node.translation?.[1] || 0) + (node.scale?.[1] || 1) * y / (a.normalized ? 32767 : 1);
    minY = Math.min(minY, yAt(a.min[1]));
    maxY = Math.max(maxY, yAt(a.max[1]));
  }
  assert.ok(Math.abs(minY - (grotto ? -4.45 : -1)) < .01, `${id}: terrain skirt mismatch (got ${minY})`);
  assert.ok(Math.abs(maxY - h) < 0.5, `${id}: model height mismatch (${maxY} vs ${h})`);
  return { id, triangles, bytes: glb.length, height: +maxY.toFixed(2) };
}

const sosuseowon = await checkHeritage({
  id: 'yeongju-sosuseowon',
  name: '영주 소수서원 강학당',
  enName: 'Yeongju Sosuseowon Ganghakdang Lecture Hall',
  gu: '경북 영주시',
  h: 8.2,
  maxTris: 15000,
  maxBytes: 1300000
});
const seokguram = await checkHeritage({
  id: 'gyeongju-seokguram',
  name: '경주 석굴암 석굴 전실',
  enName: 'Gyeongju Seokguram Grotto Sanctuary Pavilion',
  gu: '경북 경주시',
  h: 10.6,
  maxTris: 15000,
  maxBytes: 1300000
});
console.log('[PASS] Gyeongbuk UNESCO heritage landmarks (Sosuseowon, Seokguram)', sosuseowon, seokguram);
