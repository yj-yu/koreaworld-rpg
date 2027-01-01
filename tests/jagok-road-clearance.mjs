// Node 22, from the repository root. Check the game worker, actual terrain, HD links and fleet radii.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Ray, Vector3 } from 'three';
import { loadWorkerData } from '../src/worker-init-data.js';
import { decodeChunk, decodeTerrainTile, decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider, createDeckSampler, getTerrainOverview, heightAt, initTerrainOverview, pickY } from '../src/streamer.js';
import { hdNear, hdChunk } from '../public/traffic-ext/hd-roads.js';

const read = f => Uint8Array.from(fs.readFileSync('public/' + f)).buffer;
const data = f => JSON.parse(fs.readFileSync('public/' + f));
const manifest = data('chunks/manifest.json'), key = '20,22', cell = manifest.chunks[key];
const widths = data('data/world-static.json').fleetSpecs.filter(([id]) => ['sedan_c', 'shuttle'].includes(id)).map(r => r[3]);
assert.equal(widths.length, 2);
let msg, hd, links, init;
const saved = globalThis.fetch;
try {
  globalThis.fetch = async u => {
    const path = new URL(u);
    assert.equal(path.protocol, 'file:');
    return fs.existsSync(path) ? new Response(fs.readFileSync(path)) : new Response('', { status: 404 });
  };
  init = await loadWorkerData(f => new URL('../public/' + f, import.meta.url).href);
  assert.ok(init.tables && init.structs);
  hd = await hdChunk(cell);
  ({ links } = await hdNear(10314, 11148, 190));
} finally { globalThis.fetch = saved; }
const scope = globalThis.self = { postMessage: m => { msg = m; } };
await import('../src/chunk-worker.js');
scope.onmessage({ data: { type: 'init', grid: manifest.grid, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
const near = (buffer, demBuf, hd) => {
  scope.onmessage({ data: { type: 'build', lod: 'near', buffer, demBuf, hd } });
  assert.equal(msg.type, 'built', msg.message);
  return msg;
};

// This footprint was already collapsed before the Jagok-ro adjustment. Its point was only
// 14 cm from the centre of road 72, pushing a sedan 1.47 m sideways. Retain solid neighbours.
const old = near(read('chunks/c_12_3.bin'), read('chunks/height_6_1.bin'));
assert.ok(old.coll.length);
assert.ok(!old.coll.some(b => b.x0 === b.x1 && b.z0 === b.z1), 'zero-area collider in 12,3');
const probe = new ChunkCollider();
probe.setChunk('12,3', old.coll);
assert.ok(!probe.push({ x: 6310.257, z: 1846.084 }, 1.606, 18.396), 'invisible obstacle in through lane');

const buffer = read('chunks/' + cell.file), dem = read('chunks/height_10_11.bin');
// Include the pier and barrel geometry for the underpass check.
globalThis.postMessage = scope.postMessage;
await scope.onmessage({ data: { type: 'init', ...init, grid: manifest.grid,
  overview: decodeTerrainOverview(read(manifest.terrain.overview)),
  sm: new URL('../public/structs/road-structs.js', import.meta.url).href } });
assert.equal(msg.type, 'ready', msg.message);
const { coll, roadSegs: rs, road } = near(buffer, dem, hd);
assert.ok(!coll.some(b => b.x0 === b.x1 && b.z0 === b.z1), 'zero-area collider in ' + key);
const decoded = decodeChunk(buffer);
assert.equal(decoded.buildings.length, cell.b);
for (const id of [56, 64, 66, 68, 69, 70, 71]) {
  const p = decoded.buildings[id].pts;
  assert.ok(coll.some(b => b.x1 > b.x0 && b.pts.length === p.length && p.every((v, j) => b.pts[j] === v)), 'missing neighbour ' + id);
}
const cc = new ChunkCollider();
cc.setChunk(key, coll);
cc.setRoad(key, road, rs);
const t = decodeTerrainTile(dem, 1);
initTerrainOverview(manifest.grid, read(manifest.terrain.overview));
Object.assign(getTerrainOverview(), t, { nx: t.n, nz: t.n });
const deck = createDeckSampler(new Map([[key, { ...cell, rs, lod: 'near' }]]), () => 1);
let samples = 0;
for (const [north, lane, sx, sz] of [[1,1,10350.1,11233.7], [1,2,10353.1,11232.6], [0,1,10266.8,11042.2], [0,2,10264.7,11044.2]]) {
  let a = sx, b = sz, y = heightAt(a, b) + .1, length = 0, last;
  while (north ? b > 11042 : b < 11232) {
    const part = links.find(([x,z,u,v,l]) => x === a && z === b && l === lane && (north ? v < b : v > b));
    assert.ok(part, 'HD lane discontinuity ' + [north, lane, a, b]);
    const [, , u, v] = part, dist = Math.hypot(u - a, v - b), n = Math.ceil(dist * 4);
    length += dist;
    assert.ok(length < 220);
    for (let i = 0; i < n; i++) {
      const f = (i + .5) / n, x = a + (u - a) * f, z = b + (v - b) * f, g = heightAt(x, z);
      const floor = Math.max(g, pickY(cc.surfaceAt(x,z,y,3.2), deck(x,z,y,3.2), y));
      y = floor + (floor > g + .35 ? .02 : .09);
      assert.ok(Number.isFinite(y));
      if (last !== undefined) assert.ok(Math.abs(floor - last) < .025, 'abrupt deck step');
      last = floor;
      // The deck sampler can mask a visible hole. A real asphalt triangle must
      // support each centre, plus both sides clear of the two junction tapers.
      const probe = offset => {
        const px = x - (v - b) * offset / dist, pz = z + (u - a) * offset / dist;
        let found = false;
        cc._sc(px, pz, (yy,c,k) => {
          if (c.d[k / 3] >= 10 && Math.abs(yy - floor) < .2) found = true;
        });
        assert.ok(found, 'missing deck ' + [north, lane, px, pz]);
      };
      probe(0);
      if (z >= 11049 && z <= 11229) { probe(-1.25); probe(1.25); }
      for (const w of widths) {
        assert.ok(!cc.push({ x, z }, w * .88, y + .6), 'blocked HD lane ' + [north, lane, w, x, z]);
        samples++;
      }
    }
    a = u; b = v;
  }
  assert.ok(length > 200);
}
console.log('Jagok-ro HD through lanes, clear body samples', samples);

// Segokcheon north bank, rays from the actual walking surface. Include pier caps
// and the beveled edge, as well as the conservative game ceiling.
const { pos, idx } = road, tris = [];
for (let i = 0; i < idx.length; i += 3) {
  const t = [0, 1, 2].map(j => new Vector3().fromArray(pos, 3 * idx[i+j]));
  if (t.every(p => p.x < 10318) || t.every(p => p.x > 10365) ||
      t.every(p => p.z < 11199) || t.every(p => p.z > 11226)) continue;
  tris.push(t);
}
const ray = new Ray(new Vector3(), new Vector3(0, 1, 0)), hit = new Vector3();
const [x0,z0,x1,z1] = decoded.roads[34].pts.slice(8,12);
assert.ok(Math.abs(x0 - 10361.6) < .01 && Math.abs(z1 - 11219.6) < .01);
const dx = x1 - x0, dz = z1 - z0, length = Math.hypot(dx, dz), n = Math.ceil(length / .25);
let min = Infinity;
for (const s of [-2.25, -2, -1.5, -1, -.5, 0, .5, 1, 1.5, 2, 2.25]) {
  let roofCount = 0, last;
  for (let i = 0; i <= n; i++) {
    const x = x0 + dx * i / n - dz * s / length, z = z0 + dz * i / n + dx * s / length;
    const g = heightAt(x,z), floor = Math.max(g, cc.surfaceAt(x,z,g,.65));
    if (last !== undefined) assert.ok(Math.abs(floor - last) < .025, 'stepped footpath');
    last = floor;
    assert.ok(!cc.push({x,z}, .43, floor+.65), 'pier in walking path');
    assert.ok(!(cc.roadCeilAt(x,z,floor,floor+1.85) < floor+1.85), 'low game ceiling');
    ray.origin.set(x, floor + .2, z);
    let roof = Infinity;
    for (const tri of tris) if (ray.intersectTriangle(...tri, false, hit)) roof = Math.min(roof, hit.y);
    if (Number.isFinite(roof)) {
      min = Math.min(min, roof - floor);
      roofCount++;
    }
  }
  assert.ok(roofCount > 60, 'missing deck over footpath');
}
assert.ok(min > 2, 'minimum clearance ' + min);
console.log('Segokcheon path across both decks', 11 * (n+1), 'samples, min', min.toFixed(3), 'm');

// The HD player lanes alone do not exercise ambient traffic. At this one-way
// crossing lane zero also used to run into the opposing carriageway.
const id = 12173, r = manifest.mapRoads[id], [left,right] = manifest.laneBounds[id];
assert.deepEqual(r, [2,14,10266,11038,10331,11208,10346,11241,10353,11251]);
assert.equal(manifest.mapOW[id], '1');
assert.equal(manifest.mapW[id], 9);
assert.deepEqual([left,right], [2.4,3.9]);
const paved = decoded.roads[22];
for (let z = 11045; z <= 11232; z += .25) {
  const j = z < r[5] ? 2 : 4, k = (r[j+2]-r[j])/(r[j+3]-r[j+1]);
  const mid = r[j] + (z-r[j+1])*k;
  for (const lane of [0,1]) {
    const d = -left + (lane+.5)*(right+left)/2;
    const x = mid - Math.hypot(1,k)*d;
    let min = Infinity;
    for (let i = 2; i < paved.pts.length; i += 2) {
      const a = paved.pts[i-2], b = paved.pts[i-1], dx = paved.pts[i]-a, dz = paved.pts[i+1]-b;
      const f = Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
      min = Math.min(min,Math.hypot(x-a-f*dx,z-b-f*dz));
    }
    assert.ok(min + 1.25 <= paved.w/2, 'southbound shuttle crosses the median');
  }
}
