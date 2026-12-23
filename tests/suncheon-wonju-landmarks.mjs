import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';

const bytes = path => readFileSync('public/' + path);
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

async function checkRegional({ id, name, enName, gu, h, maxTris, maxBytes, yOff = -1.5, colls = 1 }) {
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
  assert.ok(asset.approxFacade && asset.approxDims && !asset.far && asset.coll.length >= colls);
  assert.equal(asset.yOff, yOff, `${id}: expected yOff=${yOff}`);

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
  return { id, triangles, bytes: glb.length };
}

const suncheon = await checkRegional({
  id: 'suncheon-dream-bridge', name: '순천만국가정원 꿈의다리', enName: 'Suncheon Bay National Garden Bridge of Dreams',
  gu: '전남 순천시', h: 8.2, maxTris: 20500, maxBytes: 780000
});
const wonju = await checkRegional({
  id: 'wonju-sogeumsan-bridge', name: '원주 소금산 출렁다리', enName: 'Wonju Sogeumsan Suspension Bridge',
  gu: '강원 원주시', h: 9.54, maxTris: 18000, maxBytes: 700 * 1024, yOff: 0.6, colls: 4
});
console.log('[PASS] Nationwide regional landmarks (Suncheon Dream Bridge, Wonju Sogeumsan Suspension Bridge)', suncheon, wonju);
