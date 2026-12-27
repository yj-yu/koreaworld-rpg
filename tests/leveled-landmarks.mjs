// Landmarks built with scripts/lib/leveled-kit.mjs: one file holds the standard
// model and the close-up parts, split at node.extras.standardCount.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { checkManifestDoc, inspectGlb } from '../public/contribute/asset-checks.mjs';

const json = path => JSON.parse(readFileSync(path, 'utf8'));
const world = json('public/data/world-static.json');
const { meta } = json('public/data/landmarks-meta.json');
const en = json('public/i18n/en.json');

// Sites that never shared a model, then those that left a shared one.
const ids = ['andong-wolyeonggyo', 'busan-bifc', 'busan-cinema-center', 'busan-tower', 'changwon-ceco',
  'daegu-83-tower', 'dongdaegu-station-ktx', 'gyeongju-oksanseowon', 'gyeongju-tower', 'haeundae-lct',
  'miryang-yeongnamnu', 'pohang-space-walk', 'tongyeong-cablecar-station', 'uljin-jukbyeon-lighthouse',
  'ulsan-bridge-observatory'];
const dir = 'scripts/regional-landmarks/reusable/';
for (const file of readdirSync(dir).filter(f => f.endsWith('.json'))) {
  const { own = {}, landmarks } = json(dir + file);
  for (const id in own) {
    assert.ok(!landmarks.some(e => e.hero.id === id), `${id}: still listed under a shared model in ${file}`);
    ids.push(id);
  }
}
assert.equal(new Set(ids).size, ids.length);

let total = 0;
for (const id of ids) {
  const heroes = world.heroLandmarks.filter(e => e.id === id), entries = meta.filter(e => e.id === id);
  assert.equal(heroes.length, 1, `${id}: one world entry`);
  assert.equal(entries.length, 1, `${id}: one model entry`);
  const [hero] = heroes, [asset] = entries;
  assert.equal(asset.glb, `models/heroes/${id}.glb`);
  assert.ok(en[hero.name] && en[hero.gu], `${id}: English name`);
  assert.ok(hero.kr === 1 && hero.est === 1 && asset.approxFacade && asset.approxDims, `${id}: estimate flags`);
  assert.ok(Number.isFinite(world.landmarkDemY[id]), `${id}: ground height`);

  const file = `contributions/assets/${id}.json`;
  const { errors, warnings } = checkManifestDoc(json(file), id, file, f => readFileSync('public/' + f));
  assert.deepEqual([...errors, ...warnings], [], id);

  const glb = readFileSync('public/' + asset.glb), stats = inspectGlb(glb);
  const { issues } = await validateBytes(new Uint8Array(glb));
  assert.equal(issues.numErrors + issues.numWarnings, 0, `${id}: glTF validator`);
  assert.ok(stats.tris <= 16000 && stats.drawCalls <= 3 && glb.length < 640 * 1024,
    `${id}: ${stats.tris} triangles, ${stats.drawCalls} draws, ${glb.length} bytes`);
  // The listed height counts from the ground. A model whose base is a floor below it (the UECO car park) is set down by yOff.
  const tall = [stats.max[1], stats.max[1] + (asset.yOff || 0)];
  assert.ok(tall.some(h => Math.abs(h - hero.h) < 1.5), `${id}: ${tall.join(' or ')} m tall, listed as ${hero.h}`);
  assert.ok(Math.max(-stats.min[0], stats.max[0], -stats.min[2], stats.max[2]) <= asset.r, `${id}: outside culling radius`);

  // The part kept at a distance must be a real share of whole triangles.
  const model = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  for (const { mesh, extras } of model.nodes.filter(n => n.mesh !== undefined)) {
    const count = model.meshes[mesh].primitives.reduce((n, p) => n + model.accessors[p.indices].count, 0);
    const standard = extras?.standardCount ?? count;
    assert.ok(Number.isInteger(standard / 3) && standard >= 0 && standard <= count, `${id}: standardCount ${standard} of ${count}`);
  }
  for (const c of asset.coll) {
    if (!Array.isArray(c)) assert.ok(c.pts.length >= 3 && c.pts.flat().every(Number.isFinite) && c.h > (c.low ?? -Infinity), `${id}: collision outline`);
    else assert.ok(c[0] < c[1] && c[2] < c[3] && Number.isFinite(c[4]), `${id}: collision box ${c}`);
  }
  total += stats.tris;
}
console.log(`[PASS] ${ids.length} landmarks with close-up detail, ${total} triangles in all`);
