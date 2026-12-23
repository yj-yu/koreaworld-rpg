import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';

const bytes = path => readFileSync('public/' + path);
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

async function checkHeritage({ id, name, enName, gu, h, maxTris, maxBytes, boxes = 1 }) {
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
  assert.ok(asset.approxFacade && asset.approxDims && !asset.far && asset.coll.length === boxes);
  assert.equal(asset.yOff, -1.5, `${id}: expected yOff=-1.5`);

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
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 emissive material`);

  let minY = Infinity, maxY = -Infinity;
  for (const node of model.nodes) {
    const a = model.accessors[model.meshes[node.mesh].primitives[0].attributes.POSITION];
    const yAt = y => (node.translation?.[1] || 0) + (node.scale?.[1] || 1) * y / (a.normalized ? 32767 : 1);
    minY = Math.min(minY, yAt(a.min[1]));
    maxY = Math.max(maxY, yAt(a.max[1]));
  }
  assert.ok(minY >= -0.05 && minY <= 0.1, `${id}: base should sit at Y=0 (got ${minY})`);
  assert.ok(Math.abs(maxY - h) < 0.5, `${id}: model height mismatch (${maxY} vs ${h})`);
  return { id, triangles, bytes: glb.length, height: +maxY.toFixed(2) };
}

const sudeoksa = await checkHeritage({
  id: 'yesan-sudeoksa-daeungjeon',
  name: '예산 수덕사 대웅전',
  enName: 'Yesan Sudeoksa Daeungjeon Hall',
  gu: '충남 예산군',
  h: 10.8,
  maxTris: 2000,
  maxBytes: 80000
});
const samseonghyeol = await checkHeritage({
  id: 'jeju-samseonghyeol',
  name: '제주 삼성혈 삼성전',
  enName: 'Jeju Samseonghyeol Samseongjeon Shrine',
  gu: '제주 제주시',
  h: 9.2,
  maxTris: 20600,
  maxBytes: 720000,
  boxes: 30
});
console.log('[PASS] Chungnam and Jeju heritage landmarks (Sudeoksa Daeungjeon, Jeju Samseonghyeol)', sudeoksa, samseonghyeol);
