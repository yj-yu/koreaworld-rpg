// Trace the real Naksan steps past the 500 m tile edge. The previous
// dirt paths cut across the treads even when the terrain passed the test.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { decodeChunk, decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { initTerrainOverview } from '../src/streamer.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { shapes } from '../public/visit/kit.js';
import { build, HALL } from '../public/visit/naksan-build.js';
import { holdStairs } from '../public/visit/naksan.js';
import { SQUARE } from '../public/visit/naksan-line.js';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const ab = name => Uint8Array.from(read(name)).buffer;
const m = JSON.parse(read('chunks/manifest.json')), ov = ab(m.terrain.overview);
initTerrainOverview(m.grid, ov);
let result;
globalThis.self = { postMessage: r => { result = r; } };
globalThis.postMessage = self.postMessage;
await import('../src/chunk-worker.js');
await self.onmessage({ data: {
  type: 'init', grid: m.grid, overview: decodeTerrainOverview(ov),
  roofPalette: ROOF_PALETTE, tables: WORKER_TABLES, structs: ab('data/road-structures.bin'),
  sm: new URL('../public/structs/road-structs.js', import.meta.url).href,
} });
assert.equal(result.type, 'ready');
const paths = [];
for (const tz of [-3, -4]) {
  await self.onmessage({ data: {
    type: 'build', id: 1, key: '5,' + tz, lod: 'near',
    buffer: ab('chunks/c_5_' + tz + '.bin'), demBuf: ab('chunks/height_2_-2.bin'),
  } });
  assert.equal(result.type, 'built', result.message);
  paths.push(result.road);
}
const K = { THREE, shapes: () => shapes(THREE), G: () => ({ heightAt, st: { pos: { x: 2560, z: -1520 } } }), ground: heightAt };
const it = build(K, null);
let next;
do next = it.next(); while (!next.done);
const { first, solids, ramps } = next.value;
assert.equal(ramps.length, 2);
// Hold the roofs on both sun layers, with no duplicate colour draw.
// Validate the three real world positions after the kit rebases geometry.
const shade = first.getObjectByName('naksan-plaza-shadow');
assert.ok(!first.castShadow && first.receiveShadow && shade?.castShadow);
assert.equal(shade.layers.mask, (1 << 28) | (1 << 29));
assert.ok(shade.geometry.attributes.position.count <= 3 * 120);
assert.equal(Object.keys(shade.geometry.attributes).length, 1);
first.updateMatrixWorld(true);
for (const [x, z, h] of [[2549, -1534.5, 5.8], [HALL.x, HALL.z, 4.27], [2577, -1519.5, 3.14], [2562, -1524, 0]]) {
  const ray = new THREE.Raycaster(new THREE.Vector3(x, SQUARE.y + 12, z), new THREE.Vector3(0, -1, 0));
  const hits = [];
  THREE.Mesh.prototype.raycast.call(shade, ray, hits);
  assert.equal(hits.length > 0, h > 0);
  for (const hit of hits) assert.ok(Math.abs(hit.point.y - SQUARE.y - h) < .11);
}

const g = first.geometry;
assert.ok((g.index?.count ?? g.attributes.position.count) / 3 < 52000);
g.translate(...first.position.toArray());

const { min, max, hypot } = Math;
// The wooded staircase behind the cafe stays clear of the rock bank
// in the draw mesh as well as the collision list.
const hill = decodeChunk(ab('chunks/c_5_-4.bin')).roads.find(({ c, pts }) =>
  c === 7 && hypot(pts[0] - 2579.8, pts[1] + 1525.8) < .1);
assert.ok(hill);
const [ax, az, bx, bz] = hill.pts;
const dx = bx - ax, dz = bz - az;
function checkBank(x, z) {
  if (x < 2583.9 || x > bx) return;
  const offset = Math.abs((z - az) * dx - (x - ax) * dz) / hypot(dx, dz);
  assert.ok(offset > hill.w / 2 + .15, 'rock on the stairs ' + [x, z]);
}
const vertices = g.attributes.position;
for (let i = 0; i < vertices.count; i++)
  if (vertices.getY(i) > SQUARE.y + .15) checkBank(vertices.getX(i), vertices.getZ(i));
for (const { pts } of solids)
  for (let i = 0; i < pts.length; i += 2) checkBank(pts[i], pts[i + 1]);

// Limit ray tests to the two entrances. Keep triangles crossing the
// boundary even if none of their vertices is inside it.
function nearby(way, input) {
  const [x, z] = way.from, [u, v] = way.to, h = way.half, vertices = [];
  for (const { pos, idx } of input) {
    const count = idx ? idx.length : pos.length / 3;
    for (let i = 0; i < count; i += 3) {
      const a = 3 * (idx ? idx[i] : i), b = 3 * (idx ? idx[i + 1] : i + 1), c = 3 * (idx ? idx[i + 2] : i + 2);
      if (max(pos[a], pos[b], pos[c]) < min(x, u) - h || min(pos[a], pos[b], pos[c]) > max(x, u) + h ||
          max(pos[a + 2], pos[b + 2], pos[c + 2]) < min(z, v) - h || min(pos[a + 2], pos[b + 2], pos[c + 2]) > max(z, v) + h) continue;
      for (const j of [a, b, c]) vertices.push(pos[j], pos[j + 1], pos[j + 2]);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
}

const collider = {}, release = holdStairs(collider, ramps), ray = new THREE.Raycaster();
const hits = [];
ray.ray.direction.set(0, -1, 0);
function sample(mesh) {
  hits.length = 0;
  return ray.intersectObject(mesh, false, hits)[0]?.point.y ?? -Infinity;
}
let steps = 0;
for (const way of SQUARE.ways) {
  const [x, z] = way.from, [u, v] = way.to, length = hypot(u - x, v - z);
  const stairs = nearby(way, [{ pos: g.attributes.position.array, idx: g.index?.array }]);
  const road = nearby(way, paths);
  let painted = 0;
  for (const offset of [-way.half + .23, -.68, .68, way.half - .23]) {
    let last;
    for (let j = 0; j < 420; j++) {
      const t = (j + .5) / 420;
      const px = x + (u - x) * t + (v - z) * offset / length;
      const pz = z + (v - z) * t - (u - x) * offset / length;
      const y = collider.solids.top(px, pz, Infinity);
      assert.ok(Number.isFinite(y) && (last === undefined || (last >= y && last - y < .03)));
      last = y;
      ray.ray.origin.set(px, y + .48, pz);
      const tread = sample(stairs), path = sample(road);
      if (Number.isFinite(path)) painted++;
      assert.ok(Math.abs(tread - y) < .17, 'step separated from walking height ' + [px, pz, tread, y]);
      assert.ok(tread > max(heightAt(px, pz), path) + .01, 'path through granite ' + [px, pz, tread, path]);
      steps++;
    }
  }
  assert.ok(painted > 600, 'path must continue under the steps');
}
release();
assert.equal(collider.solids.list.length, 0);
holdStairs(collider, ramps)();
assert.equal(collider.solids.list.length, 0);

// All corners of the hall outline should follow OSM way 608632437.
const hall = solids.find(p => Math.abs(p.top - SQUARE.y - 4.2) < .001 && p.x0 < HALL.x && p.x1 > HALL.x);
assert.ok(hall);
for (const [x, z] of [[2564.1, -1552.2], [2559.3, -1546.7], [2572.3, -1535.3], [2577.4, -1540.3]]) {
  assert.ok(hall.pts.some((a, i) => i % 2 === 0 && hypot(a - x, hall.pts[i + 1] - z) < .5), 'hall corner ' + [x, z]);
}
console.log('[PASS] Naksan hall, two paths, ramp disposal and', steps, 'stair samples');
