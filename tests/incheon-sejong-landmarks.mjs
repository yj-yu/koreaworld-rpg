import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const bytes = path => readFileSync('public/' + path);
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

function checkLandmark({ id, name, enName, gu, h, maxTris, maxBytes }) {
  const heroes = worldStatic.heroLandmarks.filter(e => e.id === id);
  assert.equal(heroes.length, 1, `${id}: expected single heroLandmarks entry`);
  const [hero] = heroes;
  assert.equal(hero.name, name);
  assert.equal(hero.gu, gu);
  assert.equal(hero.kr, 1);
  assert.equal(hero.est, 1);
  assert.ok(Math.abs(hero.h - h) < 0.5);
  assert.equal(en[name], enName);
  assert.ok(en[gu], `${id}: missing gu translation for ${gu}`);
  assert.ok(typeof worldStatic.landmarkDemY[id] === 'number', `${id}: missing landmarkDemY`);

  const entries = meta.filter(e => e.id === id);
  assert.equal(entries.length, 1, `${id}: expected single landmarks-meta entry`);
  const [asset] = entries;
  assert.ok(asset.approxFacade && asset.approxDims && asset.far && asset.near >= 1200);
  assert.ok(Array.isArray(asset.coll) && asset.coll.length > 1);

  const manifest = JSON.parse(readFileSync(`contributions/assets/${id}.json`, 'utf8'));
  assert.equal(manifest.id, id);
  assert.equal(manifest.license, 'CC-BY-SA-4.0');
  assert.deepEqual(manifest.files, [asset.glb]);

  const glb = bytes(asset.glb);
  const model = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const draws = model.meshes.flatMap(m => m.primitives);
  const triangles = draws.reduce((sum, p) => sum + model.accessors[p.indices].count / 3, 0);
  assert.equal(draws.length, 1, `${id}: expected 1 draw call`);
  assert.ok(triangles <= maxTris && glb.length <= maxBytes, `${id}: budget exceeded (${triangles} tris, ${glb.length} bytes)`);
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 emissive material`);

  let minY = Infinity, maxY = -Infinity, length = 0;
  for (const node of model.nodes) {
    const a = model.accessors[model.meshes[node.mesh].primitives[0].attributes.POSITION];
    const yAt = y => (node.translation?.[1] || 0) + (node.scale?.[1] || 1) * y / (a.normalized ? 32767 : 1);
    minY = Math.min(minY, yAt(a.min[1]));
    maxY = Math.max(maxY, yAt(a.max[1]));
    length = Math.max(length, (node.scale?.[0] || 1) * (a.max[0] - a.min[0]) / (a.normalized ? 32767 : 1));
  }
  assert.ok(minY >= -8 && minY <= 0.1, `${id}: base should reach the ground (got ${minY})`);
  assert.ok(length > 900 && length < 1200, `${id}: the terminal is about 1 km long (got ${length})`);
  assert.ok(Math.abs(maxY - h) < 1.5, `${id}: height mismatch (${maxY} vs ${h})`);
  return { id, triangles, bytes: glb.length, height: +maxY.toFixed(1), length: Math.round(length) };
}

const icn = checkLandmark({
  id: 'incheon-airport-t1', name: '인천국제공항 제1여객터미널', enName: 'Incheon International Airport Terminal 1',
  gu: '인천 중구', h: 32, maxTris: 15000, maxBytes: 700000
});
console.log('[PASS] Gateway landmark (Incheon Airport T1)', icn);
