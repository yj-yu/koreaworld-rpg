// Drive the real sedan across overlapping roads at 60 Hz. A smooth centreline
// can still put a wheel on an adjacent ramp or a bonnet into the ceiling.
// node tests/hannam-south-drive.mjs [--list]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { decodeChunk, decodeTerrainOverview, decodeTerrainTile, encodeTerrainOverview,
  RFLAG_CONT0, RFLAG_CONT1 } from '../src/chunk-format.js';
import { ChunkCollider, createDeckSampler, heightAt, initTerrainOverview, pickY } from '../src/streamer.js';
import { getWorkerBridges } from '../src/han-geo.js';
import { roadTiles } from '../scripts/lib/road-tiles.mjs';

const read = name => fs.readFileSync(new URL('../public/' + name, import.meta.url));
const bytes = name => Uint8Array.from(read(name)).buffer;
const manifest = JSON.parse(read('chunks/manifest.json'));
const build = await roadTiles(manifest, decodeTerrainOverview(bytes(manifest.terrain.overview)), getWorkerBridges());

// The traffic edge continues onto a broad merge. Its previous 22 m width
// let traffic span the two streets underneath the ramp.
const { roads } = decodeChunk(fs.readFileSync(new URL('../public/chunks/c_7_10.bin', import.meta.url)));
const ramp = roads.find(r => Math.hypot(r.pts[0] - 3568.5, r.pts[1] - 5123.1) < .05);
const route = manifest.mapRoads.findIndex(r => r[2] === 3569 && r[3] === 5123 &&
  r.at(-2) === 3525 && r.at(-1) === 4977);
assert.ok(ramp && route >= 0);
assert.equal(manifest.mapOW[route], '1');
assert.equal(JSON.parse(read('data/road-lanes.json')).v.slice(route * 2, route * 2 + 2), '20');
assert.equal(manifest.mapW[route], ramp.w);
assert.ok(ramp.w >= 7 && ramp.w < 10 && (ramp.flags & RFLAG_CONT0) && !(ramp.flags & RFLAG_CONT1));

// Same headless setup as drive-feel.mjs.
globalThis.document = { getElementById: () => null, createElement: () => ({
  getContext: () => new Proxy({}, { get: () => () => {} }),
}) };
globalThis.fetch = async url => new Response(read(url.replace('fleet-core', 'fleet-pack')));
const { createFleetManager, loadFleetPack, setFleetSpecs } = await import('../src/fleet/index.js');
setFleetSpecs(JSON.parse(read('data/world-static.json')).fleetSpecs);
await loadFleetPack('models/fleet-pack.fmb');

// Give the collider the actual 10 m triangles, including both sides of a tile seam.
function terrain(x0, z0, nx, nz) {
  const heights = [], cover = [], tiles = new Map();
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * 10, z = z0 + j * 10;
    const key = Math.floor(x / 1000) + '_' + Math.floor(z / 1000);
    if (!tiles.has(key)) tiles.set(key, decodeTerrainTile(bytes('chunks/height_' + key + '.bin'), 1));
    const t = tiles.get(key), k = (z - t.z0) / 10 * t.n + (x - t.x0) / 10;
    heights.push(t.heights[k]);
    cover.push(t.cover[k]);
  }
  initTerrainOverview(manifest.grid, encodeTerrainOverview({ x0, z0, nx, nz, cell: 10, heights, cover }));
}

let runs = 0;
async function check(bounds, chunks, paths) {
  terrain(...bounds);
  const coll = new ChunkCollider(), loaded = new Map();
  for (const [tx, tz] of chunks) {
    const b = await build(tx, tz), key = tx + ',' + tz;
    coll.setChunk(key, b.coll || [], b.bounds);
    coll.setRoad(key, b.road, b.roadSegs, b.roadCells);
    loaded.set(key, { tx, tz, lod: 'near', rs: b.roadSegs });
  }
  const deck = createDeckSampler(loaded, () => loaded.size);
  const surfaceAt = (x, z, y, step) => Math.max(heightAt(x, z),
    pickY(coll.surfaceAt(x, z, y, step), deck(x, z, y, step), y));
  // Check the installed mesh along the measured two-lane path, distinct
  // from the chord the sedan drives. The last point must meet the ground.
  const line = loaded.get('7,10').rs.find(r => r.ys &&
    Math.hypot(r.pts[0][0] - 3568.5, r.pts[0][1] - 5123.1) < .05);
  assert.ok(line && line.ys.length > 2);
  const P = line.pts, Y = line.ys;
  for (let j = 1; j < P.length; ++j) {
    const ds = Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]);
    assert.ok(Y[j - 1] >= Y[j] && Y[j - 1] - Y[j] <= .09 * ds, 'Sinsa descent');
  }
  assert.ok(Y[0] - heightAt(...P[0]) > 6);
  assert.ok(Math.abs(Y.at(-1) - heightAt(...P.at(-1))) < .2);

  for (const [name, ax, az, bx, bz, elevated] of paths) for (const offset of [-1.6, 0, 1.6]) {
    const length = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / length, dz = (bz - az) / length;
    const x = ax - dz * offset, z = az + dx * offset;
    const car = { pos: new THREE.Vector3(), yaw: 0, fuel: 40 };
    const st = { mode: 'drive', pos: new THREE.Vector3(), car };
    const fleet = createFleetManager({ scene: new THREE.Scene(), st, coll, heightAt, surfaceAt, clampWorld() {} });
    fleet.selectVehicle('sedan_c', true);
    const y = elevated ? deck(x, z) : heightAt(x, z);
    assert.ok(Number.isFinite(y) && (!elevated || y > heightAt(x, z) + 4), name);
    car.pos.set(x, surfaceAt(x, z, y, 1.5) + .1, z);
    st.pos.copy(car.pos);
    car.yaw = Math.atan2(-dx, -dz);
    car.speed = 60 / 3.6;
    const keys = new Set(), velocity = new THREE.Vector3();
    let distance = 0, step = 0, vertical = 0, slowest = 60;
    for (let frame = 0; frame < length * 6 && distance < length - .1; frame++) {
      if (car.speed * 3.6 < 59.7) keys.add('KeyW');
      else keys.delete('KeyW');
      const prior = car.pos.y;
      fleet.update(1 / 60, keys, velocity);
      distance = (car.pos.x - x) * dx + (car.pos.z - z) * dz;
      step = Math.max(step, Math.abs(car.pos.y - prior));
      vertical = Math.max(vertical, Math.abs(velocity.y));
      slowest = Math.min(slowest, car.speed * 3.6);
      if (slowest < 0) break;
    }
    fleet.dispose();
    const report = JSON.stringify({ name, offset, distance, length, step, vertical, slowest, hp: car.hp });
    if (process.argv.includes('--list')) console.log(report);
    assert.ok(distance >= length - .1 && slowest > 55 && step < .15 && vertical < 2 && car.hp === 100, report);
    runs++;
  }
}
await check([3440, 4930, 19, 39], [[6, 9], [7, 9], [6, 10], [7, 10]], [
  ['Sinsa underpass', 3525.1, 4977.2, 3579.3, 5203.8],
  ['Sinsa underpass return', 3579.3, 5203.8, 3525.1, 4977.2],
  ['Sinsa upper joint', 3476.6, 5286.3, 3489.9, 5270.8, true],
  ['Sinsa lower crossing', 3489.9, 5270.8, 3534.6, 5223.1, true],
  ['Sinsa upper crossing', 3515.6, 5251.5, 3521.5, 5233.0, true],
  ['Sinsa ramp joint', 3568.1, 5135.4, 3566.1, 5106.4, true],
  ['Sinsa deck', 3568.5, 5123.1, 3546.4, 5021.6, true],
  ['Sinsa side road', 3578.8, 5116, 3551.1, 5007.6],
]);
console.log('Sedan ramp drives passed', runs);
