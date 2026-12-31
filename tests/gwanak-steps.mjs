// Grounded glass doors, side rails and terrain contact on Gwanak-ro. One
// measured wall from the real footprint. No canvas, worker pool or rendering.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import '../scripts/lib/node-shim.mjs';
import { heightAt } from '../scripts/bake-props.mjs';
import { decodeChunk } from '../src/chunk-format.js';
import { ChunkCollider } from '../src/streamer.js';
import { placeShopFronts } from '../src/shop-fronts.js';
import { createShopFrames, shopFronts } from '../public/props-ext/shop-frames.js';
import { createStorefronts } from '../public/props-ext/storefronts.js';
import { doorOf } from '../public/props-ext/storefront-kit.js';
import { gwanakSteps } from '../public/props-ext/gwanak-steps.js';
import { createDoorway, doorOf as approach } from '../public/interact/doorway.js';
import { createShopDoor, FRAMED, FRAMELESS } from '../public/interact/shop-door.js';
import { frameless } from '../public/props/shop-fronts.js';

const check = (a, b, gap = .002) => assert.ok(Math.abs(a - b) < gap, a + ' vs ' + b);
const key = '-5,18', bytes = readFileSync(new URL('../public/chunks/c_-5_18.bin', import.meta.url));
const { buildings } = decodeChunk(Uint8Array.from(bytes).buffer);
const host = buildings[0], [ax, az, bx, bz] = host.pts.slice(16, 20);
const length = Math.hypot(ax - bx, az - bz), mx = (ax + bx) / 2, mz = (az + bz) / 2;
check(mx, -2028.7); check(mz, 9193.6);
// The near worker emits this clockwise strip (seed 28, U 18 through 27).
// road-structs.sill raises its midpoint by the maximum 50 cm.
const sill = Math.fround(heightAt(mx, mz) + .5), top = Math.fround(sill + 4.2);
check(sill, 45.003);
const shop = new THREE.BufferGeometry();
const attr = (k, a, n = 3) => shop.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
attr('position', [ax, sill, az, bx, sill, bz, bx, top, bz, ax, top, az]);
attr('normal', Array(4).fill([(bz - az) / length, 0, (ax - bx) / length]).flat());
attr('color', Array(12).fill(.3));
attr('uv', [18, 29712, 27, 29712, 27, 29713, 18, 29713], 2);
const [f] = shopFronts(shop.attributes.position.array, shop.attributes.normal.array, shop.attributes.uv.array, mx, mz);
const [x, z, rx, rz, nx, nz, y, , w, first, dir] = f;
const point = (a, d) => ({ x: x + rx * a + nx * d, z: z + rz * a + nz * d });
const centre = i => i * w + doorOf(w, first + i * dir)[0] + .475;
const ctx = { tx: -5, tz: 18, shop, coll: [], bAt: () => [], rd: () => false, H: heightAt, ter: () => true, rm: [] };
const props = placeShopFronts(ctx), leaves = props.filter(p => p.door);
assert.equal(leaves.length, 9);
assert.equal(props.filter(p => p.r && p.slot >= 0 && p.slot < 7).length, 0);
const scene = new THREE.Scene(), tiles = new Map(), collider = new ChunkCollider();
collider.setChunk(key, [{ ...host, x0: Math.min(ax, bx), x1: Math.max(...host.pts.filter((_, i) => !(i & 1))),
  z0: Math.min(az, bz), z1: Math.max(...host.pts.filter((_, i) => i & 1)), top: top + 20 }]);
const tile = { tx: -5, tz: 18, group: { userData: { shopGeo: shop } } };
// Floor-one sign rectangles from the near placement, rounded to 1 mm.
// Include their centres so the stairwell shader gives these trades priority.
tile.signMesh = { id: 1, userData: { rects: [
  [-2022.127, 9187.529, 48.303, 49.543, 1.44, nx, nz],
  [-2025.211, 9190.377, 48.283, 49.163, 2.054, nx, nz],
  [-2027.938, 9192.896, 48.383, 49.463, 0.862, nx, nz],
  [-2029.462, 9194.303, 48.333, 49.393, 0.862, nx, nz],
  [-2032.189, 9196.822, 48.553, 49.053, 1.76, nx, nz],
  [-2018.513, 9184.191, 48.413, 49.113, 1.694, nx, nz],
  [-2014.744, 9180.711, 48.403, 49.043, 1.68, nx, nz],
  [-2035.678, 9200.044, 48.443, 49.083, 1.546, nx, nz],
  [-2039.167, 9203.266, 48.413, 49.433, 1.27, nx, nz],
  [-2042.389, 9206.242, 48.483, 49.123, 1.546, nx, nz],
].flat() } };
tiles.set(key, tile);
const streamer = { relief: { tiles, night: { value: 0 } }, collider };
const pos = new THREE.Vector3(mx + nx * 4, y, mz + nz * 4);
const surfaceAt = (x, z, ref = Infinity, rise = 1.2) =>
  Math.max(heightAt(x, z), collider.solids?.top(x, z, ref + rise) ?? -Infinity);
globalThis.cancelAnimationFrame = () => {};
const game = globalThis.__game = { scene, streamer, heightAt, surfaceAt, env: { quality: 'high' }, camera: { position: pos } };
async function loadFronts(fronts, fixture) {
  const savedFetch = globalThis.fetch;
  globalThis.fetch = async url => ({ ok: true, json: () =>
    fixture && url.pathname.endsWith('/north.json') ? fixture : JSON.parse(readFileSync(url)) });
  try {
    fronts.tick();
    await new Promise(resolve => setImmediate(resolve));
    for (let i = 0; i < 18; i++) fronts.tick(Infinity);
    assert.equal(globalThis.__storefronts.bays, 9);
  } finally { globalThis.fetch = savedFetch; }
}
const frames = createShopFrames({ THREE }, scene);
const fronts = createStorefronts({ THREE }, scene);
// Suspend the ordinary frame reader after its first eight open shops.
// Neither the tile nor the sign changes when the fitted fronts arrive.
for (let i = 0; i < 6; i++) frames.tick(0);
assert.ok(globalThis.__shopFrames.busy);
await loadFronts(fronts);
frames.tick(Infinity);
assert.equal(globalThis.__shopFrames.boards, 0, 'no old boards over the nine new fronts');
assert.ok(scene.userData.shopDoors.length && collider.solids.list.length === 1, 'doors and steps stay');
function checkPavement(front) {
  assert.ok(front?.visible && front === scene.getObjectByName('storefronts'), 'current front in scene');
  const vertices = front.geometry.attributes.position;
  let planted = 0, signFeet = 0;
  for (let j = 0; j < vertices.count; j++) {
    const vx = front.position.x + vertices.getX(j), vz = front.position.z + vertices.getZ(j);
    const a = (vx - x) * rx + (vz - z) * rz, d = (vx - x) * nx + (vz - z) * nz;
    if (d < .13 || vertices.getY(j) > y + 2) continue;
    const bay = Math.floor(a / w), gap = Math.abs(vertices.getY(j) - heightAt(vx, vz));
    if (bay === 7 && gap < .035) signFeet++;
    if (bay === 8 && gap < .035) planted++;
    if (bay >= 2) assert.ok(Math.abs(a - centre(bay)) >= .49, 'shop furniture in door');
  }
  return { signFeet, planted };
}
// The surveyed white panels have no furniture. Check the actual wall and
// all door clearances before testing the former layout on the same slope.
assert.deepEqual(checkPavement(fronts.mesh), { signFeet: 0, planted: 0 });
function settle() { for (let i = 0; i < 15; i++) frames.tick(Infinity); }
settle();
const mesh = scene.getObjectByName('shop-frames'), registry = collider.solids;
assert.equal(registry.list.length, 1);
const [body] = registry.list;
const stone = body.parts.filter(a => !a.air), rails = body.parts.filter(a => a.air);
assert.equal(rails.length, 6);
assert.equal(stone.filter(a => a.top === 0).length, 4);
assert.ok(mesh.visible && mesh.count < 125);
const full = mesh.count;
for (const [j, value] of [[0, x + 1], [1, z + 1], [4, -nx], [6, y - .5], [9, first + 1], [11, 8]]) {
  const other = f.slice(); other[j] = value; assert.equal(gwanakSteps(other, heightAt), null);
}
// Ground and walking geometry use the same horizontal faces. No hidden steps
// in the clearance lane, inside a neighbouring stair or above a handrail.
for (const slab of stone) {
  const [[a, p], , [b, q]] = slab.pts, m = (a + b) / 2, d = (p + q) / 2;
  const u = point(m, d);
  check(surfaceAt(u.x, u.z), y + slab.top);
  for (const t of [a, m, b]) for (const v of [p, q]) {
    const { x, z } = point(t, v);
    assert.ok(y + slab.low < heightAt(x, z) && heightAt(x, z) < y + slab.top);
  }
  let matches = 0;
  for (let i = 0; i < mesh.count; i++) {
    const A = mesh.instanceMatrix.array, k = i * 16;
    if (Math.hypot(A[k + 12] - u.x, A[k + 14] - u.z) < .003 &&
        Math.abs(A[k + 13] + A[k + 5] / 2 - y - slab.top) < .002) matches++;
  }
  assert.equal(matches, 1, 'one visible cap per walking surface');
}
let probes = 0, maxRise = 0;
const sceneDoors = [FRAMED, FRAMELESS].map(name => {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 9);
  m.name = name; m.count = 0; scene.add(m); return m;
});
for (let i = 2; i < 9; i++) {
  const u = point(centre(i), 0), leaf = leaves.find(o => Math.hypot(o.x - u.x, o.z - u.z) < .003);
  assert.ok(leaf); check(leaf.y, y); check(leaf.s[1], 1);
  const bare = frameless(leaf.bay), m = sceneDoors[+bare];
  m.setMatrixAt(m.count++, new THREE.Matrix4().makeRotationY(leaf.yaw).scale(new THREE.Vector3(1, leaf.s[1], bare ? 1 : -1)).setPosition(leaf.x, leaf.y, leaf.z));
  for (const a of [.22, .08, -.2]) {
    let last;
    for (let j = 0; j <= 62; j++) {
      const d = 3.5 - .05 * j, p = point(centre(i) - a, d), h = surfaceAt(p.x, p.z, last);
      if (j) maxRise = Math.max(maxRise, Math.abs(h - last));
      assert.equal(collider.push(p, .35, (last ?? h) + .5), null, 'walk to bay ' + i + ' at ' + d);
      if (d < 1.2) check(h, sill);
      last = h; probes++;
    }
  }
}
assert.ok(maxRise < .18, 'continuous access');
for (const rail of rails) {
  const a = (rail.pts[0][0] + rail.pts[1][0]) / 2, p = point(a, .76);
  check(surfaceAt(p.x, p.z), y);
  assert.ok(collider.push(p, .35, y + .5), 'side protection');
}
// A pending replacement keeps the old tile. Changing quality keeps the same
// solid. Neither sitting still nor panning the camera accumulates copies.
tiles.set(key, { tx: -5, tz: 18, waiting: true, back: tile });
game.env.quality = 'low'; settle();
assert.equal(registry.list[0], body); assert.ok(mesh.count < full && mesh.count > 0);
const low = mesh.count;
game.env.quality = 'high'; settle(); assert.equal(mesh.count, full);
tiles.set(key, tile);
// Read the real door matrices from the placements. The last shop is more
// than .8 m above grade. Only a clear path up its actual treads qualifies.
const D = { createElement: () => ({ style: {} }), body: { prepend() {} } };
const st = { mode: 'walk', pos: new THREE.Vector3(), yaw: 0, camYaw: 0, camPitch: .15, camDist: 3 };
const g = { ...game, st, coll: collider, keys: new Set() };
const leaf = createShopDoor({ THREE, G: () => g }), door = createDoorway({ D, st, g, leaf, getGame: () => g });
const drive = async promise => {
  let done = false;
  promise.then(() => { done = true; });
  for (let i = 0; i < 180 && !done; i++) {
    const h = st.pos.y;
    door.step(1 / 60);
    assert.ok(Math.abs(st.pos.y - h) < .18);
    await Promise.resolve();
  }
  assert.ok(done);
};
const depth = () => (st.pos.x - x) * nx + (st.pos.z - z) * nz;
const last = { x: -2042.389, z: 9206.242, nx, nz };
const begin = (a, d) => {
  const u = point(centre(8) - a, d);
  st.pos.set(u.x, surfaceAt(u.x, u.z), u.z);
  return door.front(approach(last, st.pos), last);
};
assert.ok(!begin(1.37, 1.9).leaf, 'rail before the landing');
const inLane = collider.inTrafficLane;
collider.inTrafficLane = () => true;
assert.ok(!begin(.22, 3.18).leaf, 'traffic on the approach');
collider.inTrafficLane = inLane;
body.shopSteps = false;
assert.ok(!begin(.22, 3.18).leaf, 'the normal height limit elsewhere');
body.shopSteps = true;
for (const [i, a, b, d] of [[6, -2035.678, 9200.044, 3.18], [8, -2042.389, 9206.242, 3.18]]) {
  const start = point(centre(i) - .22, d);
  st.pos.set(start.x, surfaceAt(start.x, start.z), start.z);
  const c = { x: a, z: b, nx, nz }, at = door.front(approach(c, st.pos), c);
  assert.ok(at.leaf, 'an actual moving leaf');
  const expected = point(centre(i), 0);
  check(at.door.x, expected.x); check(at.door.z, expected.z);
  await drive(door.approach(at));
  check(depth(), .74, .06); check(st.pos.y, sill);
  await drive(door.pull());
  check(depth(), 1.12, .075); check(st.pos.y, sill); assert.ok(leaf.open > 1.22);
  door.release(); door.shut();
  await drive(door.stepOut(at));
  check(depth(), 2.2, .08); check(st.pos.y, surfaceAt(st.pos.x, st.pos.z));
  door.shut();
}
assert.equal(scene.userData.doorsInUse.size, 0);
pos.x += 240; settle(); assert.equal(registry.list.length, 0);
pos.x -= 240; settle(); assert.equal(registry.list.length, 1);
tiles.clear(); settle(); assert.equal(registry.list.length, 0);
tiles.set(key, tile); settle(); assert.equal(registry.list.length, 1);
// Only change the two pavement props in a fresh test copy. On this wall
// a drop beyond .8 m used to put them back up at the door level.
fronts.dispose();
const district = JSON.parse(readFileSync(new URL('../public/data/storefronts/north.json', import.meta.url)));
const wall = district.walls.find(({ at: [a, b] }) => Math.hypot(a - mx, b - mz) < .01);
wall.bays[7].out = ['banner'];
wall.bays[8].out = ['planter'];
const dressed = createStorefronts({ THREE }, scene);
await loadFronts(dressed, district);
const { signFeet, planted } = checkPavement(dressed.mesh);
assert.ok(signFeet >= 2 && planted >= 2);
frames.dispose(); dressed.dispose(); assert.equal(registry.list.length, 0); assert.ok(!mesh.parent);
delete globalThis.__storefronts; delete globalThis.__game;
console.log('[PASS] Gwanak-ro', { probes, full, low, signFeet, planted, surfaces: stone.length, rails: rails.length, maxRise });
