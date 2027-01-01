import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';

const bytes = path => readFileSync('public/' + path);
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

async function checkHeritage({ id, name, enName, gu, h, maxTris, maxBytes, hall }) {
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
  assert.ok(asset.approxFacade && asset.approxDims && !asset.far);
  assert.equal(asset.yOff, hall ? 0 : -1.5);
  if (!hall) assert.ok(asset.coll.length >= 1);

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
  assert.equal(draws.length, hall ? 3 : 2);
  assert.ok(triangles <= maxTris && glb.length <= maxBytes, `${id}: budget exceeded (${triangles} tris, ${glb.length} bytes)`);
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, hall ? 2 : 1);

  if (hall) {
    assert.ok(model.images.some(t => t.name === 'Tile courses'));
    assert.ok(model.images.some(t => t.name === 'Temple plaques'));
    assert.equal(model.materials.filter(m => m.extras?.receiveShadow).length, 2);
    const blocked = (x, z) => asset.coll.some(([l,r,a,b]) => x >= l && x <= r && z >= a && z <= b);
    const heights = asset.plat.map(p => p.h);
    assert.ok(draws.some(p => model.accessors[p.indices].count === 24));
    assert.deepEqual(heights, [1.4, ...[1.225,1.05,.875,.7,.525,.35,.175].flatMap(h => [h,h]),
      2.04,1.88,1.72,1.56,1.4]);
    assert.ok(blocked(0, -28.8) && blocked(0, -5.7));
    assert.ok(!blocked(0, 9.36) && !blocked(6.47, 0) && !blocked(0, -9.36));
    assert.ok(!blocked(5.4, -5.7) && blocked(2, 9.36));
  }

  let minY = Infinity, maxY = -Infinity;
  for (const node of model.nodes) {
    if (node.mesh == null) continue;
    const a = model.accessors[model.meshes[node.mesh].primitives[0].attributes.POSITION];
    const yAt = y => (node.translation?.[1] || 0) + (node.scale?.[1] || 1) * y / (a.normalized ? 32767 : 1);
    minY = Math.min(minY, yAt(a.min[1]));
    maxY = Math.max(maxY, yAt(a.max[1]));
  }
  assert.ok(Math.abs(minY - (hall ? -2 : 0)) <= .05, `${id}: base at ${minY}`);
  assert.ok(Math.abs(maxY - h) < 0.5, `${id}: model height mismatch (${maxY} vs ${h})`);
  return { id, triangles, bytes: glb.length, height: +maxY.toFixed(2) };
}

const tongdosa = await checkHeritage({
  id: 'yangsan-tongdosa-daeungjeon',
  name: '양산 통도사 대웅전',
  enName: 'Yangsan Tongdosa Daeungjeon Hall',
  gu: '경남 양산시',
  h: 11.78,
  hall: true,
  maxTris: 33000,
  maxBytes: 1536 * 1024
});
const songgwangsa = await checkHeritage({
  id: 'suncheon-songgwangsa-daeungbojeon',
  name: '순천 송광사 대웅보전',
  enName: 'Suncheon Songgwangsa Daeungbojeon Hall',
  gu: '전남 순천시',
  h: 13.2,
  maxTris: 20846,
  maxBytes: 800000
});
console.log('[PASS] Three Jewel Temples heritage landmarks (Tongdosa Daeungjeon, Songgwangsa Daeungbojeon)', tongdosa, songgwangsa);
