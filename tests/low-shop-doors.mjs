// A low lintel leaves room for the glass, not a roller housing above it.
// Two real industrial shop walls and a sign bridging two opposing hands.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import '../scripts/lib/node-shim.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { createShopFronts, placeShopFronts } from '../src/shop-fronts.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { createStorefronts, AREAS } from '../public/props-ext/storefronts.js';
import { shopFronts, roomSlot } from '../public/props-ext/shop-frames.js';
import { shortLeaf } from '../public/props-ext/low-glass.js';
import { createShopDoor, FRAMED, FRAMELESS } from '../public/interact/shop-door.js';
import { DOOR } from '../public/props/shop-fronts.js';

globalThis.cancelAnimationFrame = () => {};
function wall(ax, az, bx, bz, y, high, u, v, n) {
  const L = Math.hypot(ax - bx, az - bz), nx = (bz - az) / L, nz = (ax - bx) / L;
  const b = new THREE.BufferGeometry();
  const atr = (name, data, count = 3) => b.setAttribute(name, new THREE.Float32BufferAttribute(data, count));
  atr('position', [ax, y, az, bx, y, bz, bx, y + high, bz, ax, y + high, az]);
  atr('normal', Array(4).fill([nx, 0, nz]).flat());
  atr('color', Array(12).fill(.3));
  atr('uv', [u, v, u + n, v, u + n, v + 1, u, v + 1], 2);
  b.computeBoundingSphere();
  const { position, normal, uv } = b.attributes;
  const [f] = shopFronts(position.array, normal.array, uv.array, ax, az);
  return { b, f };
}

// The north end of the Namdaemun canopy crosses this four-bay wall.
// Keep glass doors even where the market supplies the stands.
{
  const { b } = wall(-64, 690, -64, 708, 0, 4.2, 0, 4112, 4);
  const items = placeShopFronts({ tx: -1, tz: 1, shop: b, coll: [], H: () => 0, ter: () => true, bAt: () => [], rd: () => false, rm: [] });
  assert.deepEqual(items.filter(i => i.door).map(i => i.bay[1]), [0, 1, 2, 3], 'four entrances across the roof line');
  assert.deepEqual(items.filter(i => i.t === 1 && i.ph === 2).map(i => i.bay[1]), [0, 1], 'only the uncovered bays get ordinary stands');
}

const close = (a, b, d = .002) => assert.ok(Math.abs(a - b) < d, a + ' vs ' + b);
for (const [tx, tz, args] of [
  [-15, 11, [-7401.8, 5830.2, -7415.4, 5821.7, 14.814, 2.9585, 6, 4112, 4]],
  [13, 5, [6895, 2761.4, 6898.4, 2750.9, 17.2615, 3.02975, 15, 29712, 2]],
]) {
  const { b, f } = wall(...args), [x, z, rx, rz, nx, nz, y, , w, , dir, n] = f;
  const X = x + rx * n * w / 2, Z = z + rz * n * w / 2;
  const position = new THREE.Vector3(X + nx * 4, y + 1.64, Z + nz * 4);
  const scene = new THREE.Scene(), coll = new ChunkCollider(), group = new THREE.Group();
  const mats = { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() };
  mats.shop.emissiveIntensity = .04;
  group.add(new THREE.Mesh(b, mats.shop)); group.userData.shopGeo = b;
  const signMesh = { id: 1, userData: { rects: [X, Z, y + 2.015, y + 2.72, 2, nx, nz] } };
  const tile = { tx, tz, group, signMesh }, key = tx + ',' + tz;
  const tiles = new Map([[key, tile]]), relief = { night: { value: 0 }, hoursRevision: 0, tiles };
  coll.setChunk(key, []);
  const streamer = { collider: coll, root: { children: [group] }, mats, relief, committedCount: 1,
    hasTerrainAt: () => true, *roadWaysAround() {} };
  globalThis.__game = { scene, streamer, heightAt, surfaceAt: heightAt, camera: { position }, env: { quality: 'high' } };
  const fit = createStorefronts({ THREE }, scene);
  const view = globalThis.__storefronts;
  const shops = createShopFronts({ scene, streamer, coll, isLowSpec: () => false, heightAt, shopFrontsPed: null });
  shops.mesh.name = FRAMED;
  shops.meshes[DOOR].name = FRAMELESS;
  const ctx = { tx, tz, shop: b, coll: [], H: heightAt, ter: () => true, bAt: () => [], rd: () => false, rm: [] };
  const raw = placeShopFronts(ctx);
  assert.equal(raw.filter(a => a.door).length, 0, 'no ordinary housing on a low wall');
  const doors = createShopDoor({ THREE });
  const settle = async () => {
    for (let j = 0; j < 32; j++) {
      fit.tick(Infinity); shops.update(1 / 60, position);
      if (!(j % 4)) await new Promise(resolve => setImmediate(resolve));
    }
  };
  const shift = mask => {
    b.userData.hours = new Map(mask.map((v, i) => [roomSlot(0, dir > 0 ? i : n - 1 - i), v]));
    relief.hoursRevision++;
  };
  shift(Array(n).fill(true));
  fit.tick();
  // A lane can share its 500 m tile with a wider JSON district.
  const modules = AREAS.filter(({ load, box: [x0, x1, z0, z1] }) => load && X >= x0 && X <= x1 && Z >= z0 && Z <= z1);
  assert.equal(modules.length, 1, "one fitted lane covers this wall");
  await modules[0].load();
  await settle();
  assert.equal(view.bays, n);
  assert.equal(view.leaves.length, n);
  assert.equal(shops.meshes[DOOR].count, n);
  const leaves = view.leaves.slice();
  const moving = leaves[0], at = doors.find(moving.x, moving.z, nx, nz);
  assert.ok(at && at.bare);
  close(at.base[13], moving.y); close(at.base[5] * 2.12, moving.h);
  const revision = view.rev;
  await settle();
  assert.equal(view.rev, revision, 'an idle street does not redraw the door pool');
  for (const it of leaves) {
    const along = Math.abs((it.x - X) * rx + (it.z - Z) * rz);
    if (along < 2.5) assert.ok(it.y + it.h <= y + 1.986, 'under a sign');
    assert.ok(it.h >= 1.85 && it.h <= 2.15);
    assert.ok(doors.take(it.x, it.z, nx, nz));
    const pull = doors.handle(true), at = doors.at(.22, .74);
    assert.ok(pull.y - heightAt(at.x, at.z) > .65 && pull.y - heightAt(at.x, at.z) < 1.55);
    assert.ok(doors.swing(1.3, 1) > 1.29);
    assert.ok(scene.getObjectByName('shop-door-pane')?.visible);
    doors.shut();
  }
  const flat = () => 0, ground = () => y;
  assert.ok(!shortLeaf(f, 0, 2.13, [X, Z, y + 1.7, y + 2.6, 12, nx, nz], flat, ground));
  assert.ok(!shortLeaf(f, 0, 2.13, [], flat, () => y - 1), 'housing can fit downhill');
  const normal = f.slice(); normal[7] = 4.2;
  assert.ok(!shortLeaf(normal, 0, 2.13, [], flat, ground));
  // Hold the rightmost door as the other shops close. Its hinge stays put
  // even when the new, shorter instance buffer puts it in the first slot.
  const row = shops.meshes[DOOR];
  const along = it => (it.x - X) * rx + (it.z - Z) * rz;
  const late = leaves.reduce((a, b) => along(a) > along(b) ? a : b);
  const slot = doors.find(late.x, late.z, nx, nz).i;
  assert.notEqual(slot, 0);
  assert.ok(doors.take(late.x, late.z, nx, nz));
  const angle = doors.swing(1.2, 1);
  assert.ok(angle > 1);
  const open = new THREE.Matrix4();
  row.getMatrixAt(slot, open);
  row.instanceMatrix.clearUpdateRanges();
  row.instanceColor.clearUpdateRanges();
  relief.night.value = 1;
  mats.shop.emissiveIntensity = 1.15;
  shift(Array.from({ length: n }, (_, i) => i === n - 1));
  await settle();
  assert.equal(shops.meshes[DOOR].count, 1, 'a single late trade');
  assert.equal(doors.open, angle);
  const held = new THREE.Matrix4();
  row.getMatrixAt(0, held);
  assert.deepEqual(held.elements, open.elements);
  for (const a of [row.instanceMatrix, row.instanceColor])
    assert.deepEqual(a.updateRanges, [{ start: 0, count: a.itemSize }]);
  doors.shut();
  const visible = doors.near(X, Z, 30);
  assert.equal(visible.length, 1);
  assert.ok((visible[0].x - X) * rx + (visible[0].z - Z) * rz > 0, 'right-hand bay on a reversed quad');
  globalThis.__game.env.quality = 'low'; await settle();
  assert.equal(shops.meshes[DOOR].count, 1);
  shift(Array(n).fill(false)); await settle();
  assert.equal(doors.near(X, Z, 30).length, 0, 'no ghost door after closing');
  shift(Array(n).fill(true)); await settle();
  assert.equal(shops.meshes[DOOR].count, n);
  tiles.clear(); await settle();
  assert.equal(shops.meshes[DOOR].count, 0, 'retired wall');
  fit.dispose(); shops.dispose();
  delete globalThis.__game;
}
console.log('[PASS] Low shop fronts, sign clearance, moving glass, hours and retirement');
