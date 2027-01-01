// Check the actual streamed podium and the upper storeys jointly. Only the
// dedicated office wing should reach the skyline, including on low-end LOD.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { Scene, Vector3 } from 'three';
import { createFlightStep, withinRoofRange } from '../src/autofly.js';
import { ChunkCollider } from '../src/streamer.js';
import { decodeChunk, decodeHLOD, decodeTerrainOverview } from '../src/chunk-format.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import '../scripts/lib/world-static.mjs';

const json = p => JSON.parse(fs.readFileSync('public/' + p));
const file = p => new Uint8Array(fs.readFileSync('public/chunks/' + p + '.bin')).buffer;
const id = 'gangbyeon-techno-mart', tower = 'jeongdong-legation-tower';
const meta = json('data/landmarks-meta.json');
const sindorim = 'sindorim-techno-mart', dcube = 'dcube-city', lotte = 'sogong-lotte';
meta.meta = meta.meta.filter(m => [id, tower, 'asem-tower', sindorim, dcube, lotte].includes(m.id));
const source = file('c_20_6'), manifest = json('chunks/manifest.json');
const { buildings, roads } = decodeChunk(source);
assert.equal(buildings.length, 200);
assert.equal(roads.length, 103);
assert.equal(buildings[96].pts.length, 122);
assert.equal(buildings[96].h, 43.5);
assert.ok(buildings[96].hEst);
assert.equal(manifest.chunks['20,6'].maxH, Math.round(Math.max(...buildings.map(b => b.h))));
// The old count of 245 omitted 47 records already in the tile on disk.
const signs = json('chunks/s_20_6.json');
assert.equal(signs.length, 292);
assert.equal(new Set(signs.map(s => JSON.stringify(s))).size, signs.length);
assert.equal(manifest.chunks['20,6'].s, signs.length);
const sha = createHash('sha256').update(new Uint8Array(source)).digest('hex');
assert.equal(json('data/arch-map/index.json').chunks['c_20_6.bin'].chunkSha256, sha);
assert.equal(fs.readFileSync('public/data/arch-inst/20_6.bin').toString('hex', 16, 48), sha);
const skyline = decodeHLOD(file('hlod'));
const blocks = skyline.filter(b => Math.hypot(b.cx - 10375, b.cz - 3401) < 100);
assert.equal(blocks.length, 1);
assert.equal(blocks[0].h, 43.5);
assert.ok(!json('data/tower-names.json').some(row =>
  row[7] === '테크노마트' && Math.hypot(row[0] - 10375, row[1] - 3401) < 100 ||
  row[7] === '아셈타워' && Math.hypot(row[0] - 7217, row[1] - 5942) < 60));

// Only the low floors remain in the streamed buildings and the global HLOD.
// Keep their real shop footprints and the architecture instance order intact.
const arch = json('data/arch-map/index.json').chunks;
for (const [key, index, n, h, x, z] of [
  ['-16_13', 16, 28, 56, -7753, 6590], ['-16_12', 42, 119, 40, -7790, 6388],
  ['0_0', 19, 67, 19, 307, 132], ['0_0', 17, 6, 56.5, 323, 187]
]) {
  const source = file('c_' + key), { buildings } = decodeChunk(source);
  const b = buildings[index];
  assert.equal(b.pts.length, n * 2);
  assert.equal(b.h, h);
  assert.ok(b.hEst);
  assert.equal(manifest.chunks[key.replace('_', ',')].maxH, Math.round(Math.max(...buildings.map(b => b.h))));
  const sha = createHash('sha256').update(new Uint8Array(source)).digest('hex');
  assert.equal(arch['c_' + key + '.bin'].chunkSha256, sha);
  assert.equal(fs.readFileSync('public/data/arch-inst/' + key + '.bin').toString('hex', 16, 48), sha);
  assert.deepEqual(skyline.filter(b => Math.hypot(b.cx - x, b.cz - z) < 1).map(b => b.h), [h]);
}
assert.ok(!json('data/tower-names.json').some(r => r[7] === '서부금융센터' && Math.hypot(r[0] + 7753, r[1] - 6590) < 100));

const { fetch, document } = globalThis;
globalThis.fetch = async () => Response.json(meta);
globalThis.document = { createElement: () => ({ getContext: () => ({
  fillRect() {}, createLinearGradient: () => ({ addColorStop() {} })
}) }) };
const coll = new ChunkCollider();
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const lm = createLandmarkManager({ scene: new Scene(), coll, nearScale: () => .6 });
globalThis.document = document;
globalThis.fetch = fetch;
try {
  const mall = lm.get(id), spire = lm.get(tower);
  const overview = decodeTerrainOverview(file('terrain_overview'));
  const load = await createRealChunkReader({ init: { overview }, variant: 'gangbyeon' });
  const tile = (i, j) => file('height_' + i + '_' + j);
  const chunk = load(20, 6, { demBuf: tile(10, 3), extraDemBufs: [tile(9, 3), tile(10, 2), tile(9, 2)] });
  coll.setChunk('20,6', chunk.coll);
  const roof = (x, z, y = Infinity) => coll.roofAt(x, z, y);
  const retail = roof(10375, 3401);
  assert.ok(Math.abs(retail - mall.y - 43.5) < 2, 'retail roof ' + retail);
  assert.equal(roof(10376, 3477), mall.y + 168, 'office roof, not retail');
  assert.equal(roof(10364, 3453), mall.y + 188.7, 'crown');
  assert.equal(roof(10376, 3477, 100), retail, 'no snapping from podium to tower');
  assert.equal(roof(10376, 3477, 26), -Infinity, 'no ground-level snapping');
  assert.equal(roof(10310.8, 3473.8), -Infinity, 'station exit 1');
  assert.equal(roof(spire.x, spire.z), spire.y + 14.1, 'flat centre of legation roof');
  assert.ok(!coll.push({ x: 10375, z: 3401 }, .35, retail + .5));
  assert.ok(coll.push({ x: 10376, z: 3477 }, .35, retail + .5), 'office wall');
  // Fly just inside the wall at elevations on either side of the old cut-off.
  const main = fs.readFileSync('src/main.js', 'utf8');
  assert.ok(main.includes('const advanceFlight = createFlightStep(st, velVec, coll, heightAt, coverAt, surfaceAt, clampW)'));
  assert.ok(main.split('function updateFly(dt) {')[1].includes('advanceFlight(dt, input, agl, autoFly)'));
  const flight = createFlightStep.toString();
  assert.ok(flight.includes('const nearSkyline = withinRoofRange(P.y, g0);'));
  // The same descent has to reach the same roof on elevated terrain.
  // The lot next to Hyesan station has a ridge above 700 m.
  for (const ground of [0, 687, 1350]) {
    assert.ok(withinRoofRange(ground + 699.99, ground));
    assert.equal(withinRoofRange(ground + 700, ground), false);
    const state = { pos:new Vector3(0, ground + 18.73, 0), flyVel:new Vector3(), camYaw:0, camPitch:0 };
    const block = { roofAt:()=>ground + 18.48, roadCeilAt:()=>Infinity, push:()=>false };
    const descend = createFlightStep(state, new Vector3(), block, () => ground, () => 0, () => ground, () => {});
    // The suit sinks the last metre slowly. Half a second is plenty from here.
    let frame;
    for (let n = 0; n < 30 && !(frame?.land > 0); n++) frame = descend(1/60, [0,0,false,-1], state.pos.y - ground);
    assert.ok(Math.abs(frame.land - 18.48) < 1e-6);
    assert.ok(Math.abs(state.pos.y - (ground + 18.48)) < 1e-6);
  }
  assert.ok(withinRoofRange(699.99, -2));
  assert.ok(flight.includes('rf = nearSkyline ? coll.roofAt('));
  assert.ok(flight.includes('if (nearSkyline) coll.push(P, .6, P.y)'));
  const crown = mall.y + 188.7;
  const airborne = { pos:new Vector3(10364, crown + .25, 3453), flyVel:new Vector3(), camYaw:0, camPitch:0 };
  const step = createFlightStep(airborne, new Vector3(), coll, () => 0, () => 0, () => 0, () => {});
  let landing;
  for (let n = 0; n < 30 && !(landing?.land > 0); n++) landing = step(1/60, [0,0,false,-1], airborne.pos.y);
  assert.equal(landing.land, crown);
  assert.equal(airborne.pos.y, crown);
  for (const y of [199, 200, 205, 212, 213]) {
    const p = { x: 10364, z: 3453, y };
    assert.equal(!!coll.push(p, .6, y), y < mall.y + 188.7, 'crown side at ' + y);
  }
  // Include neighbours with buildings that straddle tile boundaries.
  for (const [i, j] of [[20, 7], [14, 11], [14, 12], [-2, -1], [-1, -1], [-16, 13], [-16, 12], [0, 0], [0, -1]]) {
    const a = Math.floor(i / 2), b = Math.floor(j / 2);
    const c = a + (i & 1 ? 1 : -1), d = b + (j & 1 ? 1 : -1);
    const neighbour = load(i, j, { demBuf: tile(a, b), extraDemBufs: [tile(c, b), tile(a, d), tile(c, d)] });
    coll.setChunk(i + ',' + j, neighbour.coll);
  }
  for (const [key, x, z, h] of [
    [sindorim, -7737, 6523, 181.72], [dcube, -7788, 6380, 189.48],
    [dcube, -7831, 6428, 56.48], [lotte, 220, 136, 138], [lotte, 300, 120, 130],
    [lotte, 292, 120, 135], [lotte, 346, 145, 56.5]
  ]) {
    const model = lm.get(key);
    assert.equal(roof(x, z), model.y + h, key + ' roof at ' + [x, z] + ' was ' + roof(x, z));
    assert.ok(!coll.push({ x, z }, .35, model.y + h + .5), key + ' on roof');
    assert.ok(coll.push({ x, z }, .35, model.y + h - .5), key + ' wall');
    model.farMesh.geometry.computeBoundingBox();
    assert.ok(model.farMesh.geometry.boundingBox.max.y >= model.h - 6, key + ' far silhouette');
  }
  const { jumpSpots } = json('data/world-static.json');
  const origin = manifest.origin;
  for (const [name, model, target] of [
    ['강변테크노마트', mall, [10375, 3477]], ['아셈타워', lm.get('asem-tower')], ['서울 구 러시아 공사관', spire],
    ['신도림테크노마트', lm.get(sindorim), [-7737, 6523]], ['디큐브시티 타워동', lm.get(dcube), [-7787, 6379]],
    ['롯데호텔 및 백화점 본관동', lm.get(lotte), [261, 128]]
  ]) {
    const pins = jumpSpots.filter(s => s[0] === name);
    assert.equal(pins.length, 1, name);
    const [, , lon, lat, yaw] = pins[0];
    const x = (lon - origin.lon) * origin.kx, z = (origin.lat - lat) * origin.kz;
    assert.ok(Math.hypot(x - model.x, z - model.z) < 100, name + ' close enough to see');
    const aim = target || [model.x, model.z];
    assert.ok(Math.abs(Math.atan2(x - aim[0], z - aim[1]) - yaw) < .01, name + ' facing entrance');
    for (const r of [0, 1.5, 3, 4]) for (let k = 0; k < (r ? 16 : 1); k++) {
      const p = { x: x + r * Math.cos(k * Math.PI / 8), z: z + r * Math.sin(k * Math.PI / 8) };
      assert.ok(!coll.hits(p, .45), name + ' blocked');
      assert.equal(roof(p.x, p.z), -Infinity, name + ' landed on roof');
      assert.ok(!coll.push(p, .45, model.y + .35), name + ' inside a wall');
    }
  }
  const { geometry } = mall.farMesh;
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  assert.ok(Math.abs(max.y - 188.7) < .01 && min.z > 38 && max.z > 110, 'slender far silhouette');
  console.log('Gangbyeon roof heights', retail, roof(10376, 3477), roof(10364, 3453));
} finally {
  lm.dispose();
}
assert.equal(coll.extra.length, 0);
