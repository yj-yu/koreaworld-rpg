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
  gu: '강원 원주시', h: 10.75, maxTris: 10000, maxBytes: 420 * 1024, yOff: 0, colls: 4
});

// The wooden rails at each landing used yaw zero. They stopped walkers on
// bare deck but let them cross the modelled fence, even 200 m from the origin.
async function checkLandings() {
  const { Scene } = await import('three');
  await import('../scripts/lib/world-static.mjs');
  const { ChunkCollider } = await import('../src/streamer.js');
  const pack = JSON.parse(bytes('data/landmarks-meta.json'));
  pack.meta = pack.meta.filter(m => m.id === wonju.id);
  globalThis.fetch = async url => {
    assert.equal(url, 'data/landmarks-meta.json');
    return Response.json(pack);
  };
  globalThis.document = { createElement: () => ({ getContext: () => ({
    fillRect() {}, createLinearGradient: () => ({ addColorStop() {} })
  }) }) };
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  const coll = new ChunkCollider(), heightAt = () => worldStatic.landmarkDemY[wonju.id];
  const lm = createLandmarkManager({ scene: new Scene(), coll, heightAt, hasTerrainAt: () => true, nearScale: () => .6 });
  const e = lm.get(wonju.id), c = Math.cos(e.ry), s = Math.sin(e.ry);
  const point = (x, z) => ({ x: e.x + c * x + s * z, z: e.z + c * z - s * x });
  // Local metres on the generated timber landings, independent of coll.
  const rails = [[3, 2.4], [3, -2.4], [6, 3], [6, -6], [13.5, 3.5], [13.5, -10],
    [21, -5], [21, 2], [-204, 3.2], [-204, -3.2], [-200, 2], [-200, -2]];
  for (const [x, z] of rails) {
    const deck = e.y + (x < 0 ? 9.2 : 4.4);
    assert.ok(coll.push(point(x, z), .27, deck + .5), 'missing landing rail at ' + [x, z]);
    assert.ok(!coll.push(point(x, z), .27, deck - 1), 'rail below deck at ' + [x, z]);
  }
  for (const [start, end, rise] of [[.2, 20.9, 4.4], [-207.8, -200.1, 9.2]]) {
    for (let x = start; x < end; x += .1) for (const z of [-.29, 0, .29]) {
      const p = point(x, z);
      assert.ok(Math.abs(lm.platformAt(p.x, p.z) - e.y - rise) < .01, 'break at ' + [x, z]);
      assert.ok(!coll.push(p, .35, e.y + rise + .5), 'invisible rail at ' + [x, z]);
    }
  }
}
await checkLandings();
console.log('[PASS] Nationwide regional landmarks (Suncheon Dream Bridge, Wonju Sogeumsan Suspension Bridge)', suncheon, wonju);
