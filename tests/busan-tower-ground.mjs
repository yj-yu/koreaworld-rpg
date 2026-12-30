// Offline companion to scripts/regional-landmarks/busan-tower-ground.mjs.
// Exercise the real shell and a known slope, without relying on network DEM data.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Group, Vector3 } from 'three';
import { CHUNK_SIZE, TERRAIN_TILE_SIZE } from '../src/chunk-decode.js';
import { collisionOutline, towerPlan, sampleSite, contactRange } from '../scripts/regional-landmarks/busan-tower-ground.mjs';

const plan = await towerPlan(fileURLToPath(new URL('../public/', import.meta.url)));
const asset = JSON.parse(readFileSync(new URL('../contributions/assets/busan-tower.json', import.meta.url)));
assert.equal(plan.id, asset.id);
assert.deepEqual([plan.lon, plan.lat], asset.origin);
assert.equal(plan.max[1], plan.height);
assert.ok(Number.isFinite(plan.baked));
const rim = plan.points.filter(([name]) => name.startsWith('base-'));
// The buried foot follows the plaza wall that also stops the player.
const meta = JSON.parse(readFileSync(new URL('../public/data/landmarks-meta.json', import.meta.url)))
  .meta.find(m => m.id === plan.id);
const [, plaza] = meta.coll;
const split = { id: plan.id, collF: 1 };
const files = { [plan.id]: meta.coll, area_test: { [plan.id]: meta.coll } };
for (const record of [meta, split, { ...split, collG: 'area_test' }])
  assert.equal(collisionOutline(record, key => files[key]), meta.coll);
assert.throws(() => collisionOutline({ ...split, collG: 'empty' }, () => ({})), /Missing plaza/);
assert.equal(rim.length, plaza.pts.length);
assert.ok(rim.every(([, x, z]) => plaza.pts.some(([u, v]) => Math.hypot(x - u, z - v) < .01)));

const base = new Group();
base.position.set(999, 40, 998);
base.rotation.y = Math.PI / 2;
const terrain = (x, z) => 40 + (x - 999) / 4;
const collider = {
  roofAt(x, z) {
    this.lastRoof = x === 999 && z === 998 ? { pts: [988, 990, 1050, 990, 1050, 1006, 988, 1006] } : null;
    return this.lastRoof ? 60 : -Infinity;
  },
  push(p) { return p.x > 1030 && p.z === 998 ? {} : null; },
};
const streamer = {
  collider, terrainHeightAt: terrain, hasTerrainAt: () => true, isChunkLoaded: () => true,
  korea: { demMissed: tx => tx === 1, macroHeightAt: () => 30 },
};
const game = {
  manifest: { origin: { lon: 127, lat: 37, kx: 88000, kz: 111000 } },
  THREE: { Vector3 }, camera: { position: new Vector3() }, heightAt: terrain, streamer,
  landmarks: { get: () => ({ x: 999, z: 998, nearGroup: base, footprints: [] }) },
};
const run = () => sampleSite({ g: game, plan, chunkSize: CHUNK_SIZE, tileSize: TERRAIN_TILE_SIZE });
const { points, approaches, tilesMissed } = run();
assert.equal(points[0].ground, 40);
assert.equal(points[0].roof, 60);
assert.equal(points[0].roofVertexMeanDistance, 20);
assert.equal(points[1].roof, null);
assert.ok(tilesMissed['1,0'] && !tilesMissed['0,0']);
assert.equal(approaches.find(p => p.bearing === 'E').blocked[0], 32);
// Local +Z becomes east after the quarter turn. Include the .4 m probe radius.
const east = approaches.find(p => p.bearing === 'E');
assert.ok(east.plaza.includes(32));
assert.ok(!east.blockedOutside.includes(32));
assert.ok(east.blockedOutside.includes(52));
const narrow = { ...plan, plaza: [[-1, 16.3], [1, 16.3], [1, 17.5], [-1, 17.5]] };
const edge = sampleSite({ g: game, plan: narrow, chunkSize: CHUNK_SIZE, tileSize: TERRAIN_TILE_SIZE });
assert.deepEqual(edge.approaches.find(p => p.bearing === 'E').plaza, [16, 17]);
assert.deepEqual(edge.approaches.find(p => p.bearing === 'N').plaza, []);
for (const [name, x, z] of rim) {
  const p = points.find(row => row.label === name);
  assert.ok(Math.abs(p.x - 999 - z) < 1e-6 && Math.abs(p.z - 998 + x) < 1e-6);
  assert.ok(Math.abs(p.gap - plan.min[1] + z / 4) < 1e-6);
}
const range = contactRange(points);
assert.ok(range.min < range.max && range.max < 0, 'the wall foot must stay below the slope');
assert.deepEqual(contactRange([...points, { label: 'NW', gap: 90 }]), range);
assert.throws(() => contactRange(points.slice(0, 5)), /Incomplete/);
streamer.hasTerrainAt = x => x < 1000;
assert.throws(run, /Terrain missing/);
streamer.hasTerrainAt = () => true;
streamer.isChunkLoaded = () => false;
assert.throws(run, /Chunk missing/);
console.log('[PASS] Busan Tower registry, podium ring, rendered transform, slope and missing terrain');
