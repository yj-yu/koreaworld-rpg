// Itaewon c_2_7. The upstairs bakery sign sits closer to the ground-floor
// restaurant's handle than its own board. Coordinates rounded to centimetres.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createShopFronts } from '../src/shop-fronts.js';
import { createShopClock } from '../public/props-ext/shop-clock.js';
import { createCityInteract } from '../public/interact/city-interact.js';
import { createShopDoor, FRAMELESS } from '../public/interact/shop-door.js';
import { createDoorway, doorOf } from '../public/interact/doorway.js';

const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const el = () => ({ ownerDocument: globalThis.document, style: {}, dataset: {}, setAttribute() {}, addEventListener() {},
  classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, appendChild() {} });
const D = globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, defaultView: globalThis,
  head: el(), body: el(), createElement: el, getElementById: () => null };
Object.assign(globalThis, { window: globalThis, location: { search: '?npc=0' }, addEventListener() {},
  ResizeObserver: class { observe() {} disconnect() {} }, fetch: async () => ({ json: () => J }), requestIdleCallback() {} });
const st = { mode: 'walk', pos: new THREE.Vector3(1350.24, 58.04, 3507.34) };
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), group = new THREE.Group();
camera.position.copy(st.pos);
const L = Math.hypot(.5, 5.1), nx = 5.1 / L, nz = -.5 / L;
const ground = [1349.62, 3508.64, 61.1, '카바나소셜클럽', 0, nx, nz, 1];
const upper = [1349.56, 3508.04, 63.6, '더브레드', 0, nx, nz, 2];
upper.floorY = 62.1;
const mesh = new THREE.Group(), geo = new THREE.BufferGeometry(), mats = { shop: new THREE.MeshBasicMaterial() };
mesh.userData.signInfo = [upper, ground];
group.userData.shopGeo = geo;
group.add(new THREE.Mesh(geo, mats.shop), mesh);
const attr = (key, a, n = 3) => geo.setAttribute(key, new THREE.Float32BufferAttribute(a, n));
attr('position', [1349.4,57.9,3506.4, 1349.9,57.9,3511.5, 1349.9,62.1,3511.5, 1349.4,62.1,3506.4]);
attr('normal', Array(4).fill([nx,0,nz]).flat());
attr('color', Array(12).fill(.3));
attr('uv', [6,1024, 7,1024, 7,1025, 6,1025], 2);
geo.computeBoundingSphere();
geo.userData.occupants = new Uint32Array([0, 1]);
geo.userData.rooms = new Float32Array(Array(4).fill([-7, 9, 0]).flat());
const tile = { tx: 2, tz: 7, group, signMesh: mesh };
const relief = { tiles: new Map([['2,7', tile]]), updateRooms() {} };
const streamer = { root: { children: [group] }, relief, mats, committedCount: 1,
  hasTerrainAt: () => true, *roadWaysAround() {}, nearestRoad: () => null };
let npc;
const g = globalThis.__game = { scene, camera, st, streamer, THREE, keys: new Set(), hour: 15, clockH: () => g.hour, weekday: 5,
  heightAt: () => 58.04, toXZ: () => [1e5, 1e5], toLL: () => [37.53, 126.99], traffic: () => ({}),
  quests: async () => ({}), npc: () => npc, env: { tod: 'noon' }, toast: text => assert.fail(text) };
const ci = g.interact = await createCityInteract(g), clock = createShopClock();
const fronts = createShopFronts({ ...g, coll: {}, isLowSpec: () => true, shopFrontsPed: null });
async function settle(hour) {
  g.hour = hour;
  for (let i = 0; i < 32; i++) {
    clock(g, 10);
    fronts.update(1 / 60, st.pos);
    await Promise.resolve();
  }
}
const scan = (x = 1350.24, y = 58.04, z = 3507.34) => {
  st.pos.set(x, y, z);
  ci.update(.2);
  return ci.current?.name;
};
// Three boards on one Yeoksam wall, projected centres 5 to 15 cm apart.
// Before any glass has streamed in it must still be possible to choose
// the shop below both of its neighbours, from either side of the door.
{
  const x = 4667.312, z = 7709.874, y = 28.77, nx = -.36767, nz = -.92996;
  const row = (t, h, name, fl) => [x + nz * t, z - nx * t, y + h, name, 0, nx, nz, fl];
  const store = row(0, 2.39, '세븐일레븐', 1), sign = row(.1, 3.69, '진남관', 1), grill = row(-.05, 5.79, '화로구이', 2);
  const point = (d, t = 0) => scan(x + nx*d + nz*t, y, z + nz*d - nx*t);
  const at = mesh.userData.signInfo;
  mesh.userData.signInfo = [grill, store, sign];
  assert.equal(point(.72, -.08), store[3]);
  assert.equal(point(.72, .69), store[3]);
  assert.deepEqual([ci.current.x, ci.current.z], [x, z]);
  assert.equal(ci.current.groundFloor, true);
  assert.equal(point(3), sign[3]);
  assert.equal(point(4.3), grill[3]);
  assert.ok(!ci.current.groundFloor);
  assert.equal(point(3.6), grill[3], 'keep the floor at the boundary');
  assert.equal(point(3), sign[3]);
  assert.equal(point(1.9), store[3]);
  assert.equal(point(2.41), store[3]);
  mesh.userData.signInfo.reverse();
  assert.equal(point(3), sign[3]);
  assert.equal(point(.8), store[3]);
  const stop = { name: grill[3], shop: 'food', x: grill[0], z: grill[1] };
  npc = { life: { goal: stop } };
  assert.equal(point(.8), grill[3], 'saved destination');
  npc = null;
  assert.equal(point(6), undefined);
  const side = row(.6, 3.69, '안경원', 1);
  mesh.userData.signInfo = [store, side];
  assert.equal(point(.8, .6), side[3], 'a separate sign down the wall');
  const corner = row(.1, 3.69, '꽃집', 1);
  corner[5] = nz; corner[6] = -nx;
  mesh.userData.signInfo = [store, corner];
  assert.equal(point(.05, .8), corner[3], 'the other wall of a corner');
  mesh.userData.signInfo = at;
  scan();
}
await settle(15);
const first = scene.userData.shopEntrances, landings = scene.userData.shopLandings;
const entrance = first.get(ground)[0];
assert.ok(landings.includes(entrance), 'keep the handle and the step back free');
await settle(15.25);
assert.notEqual(scene.userData.shopEntrances, first, 'repainted the glass');
assert.equal(scene.userData.shopLandings, landings, 'stable street layout');
await settle(15);
assert.equal(scan(1351.5), upper[3]);
assert.equal(ci.current.floorY, 62.1);
assert.equal(ci.current.signY, 63.6);
assert.equal(scan(), ground[3]);
assert.equal(ci.current.floorY, undefined);
assert.deepEqual([ci.current.x, ci.current.z, ci.current.r], [ground[0], ground[1], 5]);
const leaf = createShopDoor({ THREE }), way = createDoorway({ D, g, st, leaf });
// Another opening is nearer the board. Never take it, even with the
// restaurant door already in someone else's hand.
const neighbour = scene.getObjectByName(FRAMELESS);
neighbour.setMatrixAt(neighbour.count++, new THREE.Matrix4().makeRotationY(Math.atan2(nx,nz))
  .setPosition(ground[0], st.pos.y, ground[1]));
const at = way.front(doorOf(ci.current, st.pos), ci.current);
assert.ok(at.leaf && Math.hypot(at.x - st.pos.x, at.z - st.pos.z) < .02);
const other = createDoorway({ D, g, st, leaf: createShopDoor({ THREE }) });
assert.ok(!other.front(doorOf(ci.current, st.pos), ci.current).leaf);
way.shut();
// A tap from the pavement selects the same restaurant by its sign, outside
// the handle zone. The closer neighbouring leaf must still stay put.
assert.equal(scan(1351, 58.04, 3508.64), ground[3]);
assert.equal(ci.current.entrance, undefined);
assert.deepEqual(way.front(doorOf(ci.current, st.pos), ci.current).door, at.door);
assert.ok(!other.front(doorOf(ci.current, st.pos), ci.current).leaf);
way.shut();
neighbour.count--;
assert.equal(scan(1351.5), upper[3], 'step back to reach the bakery again');
// The upper sign is within 1 m of the restaurant glass. Selecting the
// bakery still approaches its sign, leaving that handle free.
const bakery = doorOf(ci.current, st.pos);
assert.deepEqual(way.front(bakery, ci.current), bakery, 'no downstairs glass for the bakery');
assert.equal(scene.userData.doorsInUse.size, 0);
// Put the closer, unrelated opening back. A registered shared entrance
// takes priority over it, without changing the ground-floor prompt.
neighbour.count++;
const entries = scene.userData.shopEntrances;
entries.set(upper, entries.get(ground));
assert.equal(scan(1351.5), upper[3]);
assert.deepEqual(way.front(doorOf(ci.current, st.pos), ci.current).door, at.door);
way.shut();
assert.equal(scan(), ground[3], 'the ground tenant still owns the handle');
entries.delete(upper);
neighbour.count--;
assert.equal(scan(1351.5), upper[3]);
assert.equal(scan(1349.2), upper[3], 'behind the wall');
assert.equal(scan(1350.24, 59.1), upper[3], 'above the landing');
const stop = { name: upper[3], shop: 'bakery', x: upper[0], z: upper[1] };
npc = { life: { goal: stop } };
assert.equal(scan(), upper[3], 'quest');
npc = { life: { lastWalk: { shop: stop } }, takeCompanion: () => true };
assert.equal(scan(), upper[3], 'companion');
npc = null;
assert.equal(scan(), ground[3]);
g.hour = 8;
assert.equal(scan(), upper[3], 'closing is effective even before the glass updates');
await settle(8);
assert.equal(scene.userData.shopEntrances.get(ground), undefined);
assert.ok(!scene.userData.shopLandings.some(d => d.x === entrance.x && d.z === entrance.z), 'retire the old landing');
await settle(15);
assert.equal(scan(), ground[3], 'reopening');
assert.equal(scan(1356), undefined, 'outside the existing radius');
assert.equal(scan(), ground[3]);
assert.ok(ci.use(), 'E');
assert.equal(scene.userData.doorsInUse.size, 1);
ci.beforeBody();
const end = performance.now() + 1500;
while (st.seat && performance.now() < end) await new Promise(resolve => setTimeout(resolve, 5));
assert.equal(scene.userData.doorsInUse.size, 0, 'cancelled before entering');
fronts.dispose();
assert.equal(scene.userData.shopEntrances, undefined);
assert.equal(scene.userData.shopLandings, undefined);
console.log('Shop selection at the glass, upstairs, during a walk and after closing OK');
