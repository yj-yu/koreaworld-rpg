// Actual shop edges and terrain. The adjacent strips of the near worker's
// sidewalk are rounded to millimetres. No rendering or external requests.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import '../scripts/lib/node-shim.mjs';
import { heightAt } from '../scripts/bake-props.mjs';
import { decodeChunk } from '../src/chunk-format.js';
import { ChunkCollider } from '../src/streamer.js';
import { createShopFronts, placeShopFronts } from '../src/shop-fronts.js';
import { createShopFrames, roomSlot, shopFronts } from '../public/props-ext/shop-frames.js';
import { AREAS, createStorefronts } from '../public/props-ext/storefronts.js';
import { threshold } from '../public/props-ext/incline.js';
import { createShopDoor, FRAMED, FRAMELESS } from '../public/interact/shop-door.js';
import { createDoorway, doorOf } from '../public/interact/doorway.js';
import { DOOR } from '../public/props/shop-fronts.js';

const close = (a, b, eps = .003) => assert.ok(Math.abs(a - b) < eps, a + ' vs ' + b);
const sides = {
  42: [1438.253,58.285,3491.564, 1438.472,57.863,3497.861,
    1441.212,57.927,3491.461, 1441.432,57.538,3497.758, 1444.172,57.785,3491.358, 1444.391,57.498,3497.654],
  763: [1218.823,60.735,3509.400, 1220.611,60.734,3509.194,
    1218.490,61.147,3506.500, 1220.278,61.143,3506.294, 1218.156,61.560,3503.600, 1219.944,61.553,3503.394,
    1217.823,61.971,3500.700, 1219.611,61.964,3500.494],
  767: [1220.907,58.254,3526.850, 1222.694,58.248,3526.637,
    1220.560,58.667,3523.944, 1222.347,58.662,3523.731, 1220.213,59.081,3521.039, 1222.000,59.075,3520.825],
};
globalThis.cancelAnimationFrame = () => {};
let walks = 0, probes = 0;
for (const [tz, id, edge, i, y, u, v, target] of [
  [6, 42, 3, 2, 58.83149, 13, 30736, 57.984],
  [7, 763, 8, 0, 61.63553, 9, 29712, 61.472],
  [7, 767, 0, 0, 59.52700, 0, 20496, 58.741],
]) {
  const bytes = readFileSync(new URL('../public/chunks/c_2_' + tz + '.bin', import.meta.url));
  const host = decodeChunk(Uint8Array.from(bytes).buffer).buildings[id], a = host.pts;
  const ax = a[edge * 2], az = a[edge * 2 + 1], bx = a[(edge * 2 + 2) % a.length], bz = a[(edge * 2 + 3) % a.length];
  const L = Math.hypot(ax - bx, az - bz), n = Math.round(L / 4.5), nx = (bz - az) / L, nz = (ax - bx) / L;
  const shop = new THREE.BufferGeometry(), top = y + 4.2;
  const attr = (k, data, size = 3) => shop.setAttribute(k, new THREE.Float32BufferAttribute(data, size));
  attr('position', [ax,y,az, bx,y,bz, bx,top,bz, ax,top,az]);
  attr('normal', Array(4).fill([nx, 0, nz]).flat());
  attr('color', Array(12).fill(.3));
  attr('uv', [u, v, u + n, v, u + n, v + 1, u, v + 1], 2);
  shop.computeBoundingSphere();
  const { position, normal, uv } = shop.attributes;
  const [f] = shopFronts(position.array, normal.array, uv.array, ax, az);
  const coll = new ChunkCollider(), tx = 2, key = tx + ',' + tz;
  const x = a.filter((_, j) => !(j & 1)), z = a.filter((_, j) => j & 1);
  coll.setChunk(key, [{ ...host, x0: Math.min(...x), x1: Math.max(...x), z0: Math.min(...z), z1: Math.max(...z), top: top + 15 }]);
  const idx = [0,3,2,0,1,3, 2,5,4,2,3,5];
  if (id === 763) idx.push(4,7,6,4,5,7);
  const points = sides[id].length / 3;
  coll.setRoad(key, { pos: sides[id], norm: Array(points).fill([0, 1, 0]).flat(), idx, detail: Array(points).fill(1) });
  const surfaceAt = (x, z) => Math.max(heightAt(x, z), coll.roadAt(x, z), coll.solids?.top(x, z, Infinity) ?? -Infinity);
  const ent = threshold(f, i, [], coll, heightAt);
  assert.ok(ent);
  close(ent.y, target);
  const point = (s, d) => [ent.x + nz * s + nx * d, ent.z - nx * s + nz * d];
  const signs = [ent.x, ent.z, y + 3.2, y + 4, 1.8, nx, nz];
  const lowSign = signs.slice(); lowSign[2] = ent.y + 1.83;
  assert.ok(!threshold(f, i, lowSign, coll, heightAt));
  assert.ok(!threshold(f, i, [], coll, () => y), 'ordinary wall');
  assert.ok(!threshold(f, i, [], coll, () => y - 3), 'unsafe drop');
  assert.ok(!threshold(f, i, [], coll, heightAt, id === 42 ? 'walk' : 'ground'), 'missing or unexpected raised pavement');
  const push = coll.push;
  coll.push = () => true;
  assert.ok(!threshold(f, i, [], coll, heightAt), 'no room to pull the door');
  coll.push = push;
  const lane = coll.inTrafficLane;
  coll.inTrafficLane = () => true;
  assert.ok(!threshold(f, i, [], coll, heightAt), 'vehicle space');
  coll.inTrafficLane = lane;
  const ctx = { tx, tz, shop, coll: [], bAt: () => [], rd: () => false, H: heightAt, ter: () => true, rm: [] };
  assert.ok(!placeShopFronts(ctx).some(p => p.door && Math.hypot(p.x - ent.x, p.z - ent.z) < .2));
  const scene = new THREE.Scene(), group = new THREE.Group();
  const mats = { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() };
  mats.shop.emissiveIntensity = .04;
  group.add(new THREE.Mesh(shop, mats.shop)); group.userData.shopGeo = shop;
  const tile = { tx, tz, group, signMesh: { id: 1, userData: { rects: signs } } };
  const tiles = new Map([[key, tile]]), relief = { night: { value: 0 }, hoursRevision: 0, tiles };
  const streamer = { collider: coll, root: { children: [group] }, mats, relief, committedCount: 1,
    hasTerrainAt: () => true, *roadWaysAround() {} };
  const eye = new THREE.Vector3(ent.x + nx * 4, y + 1.5, ent.z + nz * 4);
  const st = { mode: 'walk', pos: new THREE.Vector3(), yaw: 0, camYaw: 0, camPitch: .15, camDist: 3 };
  const g = globalThis.__game = { scene, streamer, st, coll, keys: new Set(), heightAt, surfaceAt,
    env: { quality: 'high' }, camera: { position: eye } };
  const fit = createStorefronts({ THREE }, scene), view = globalThis.__storefronts;
  const frames = createShopFrames({ THREE }, scene);
  const shops = createShopFronts({ scene, streamer, coll, isLowSpec: () => false, heightAt, shopFrontsPed: null });
  shops.mesh.name = FRAMED; shops.meshes[DOOR].name = FRAMELESS;
  const settle = async () => {
    for (let k = 0; k < 35; k++) {
      fit.tick(Infinity); frames.tick(Infinity); shops.update(1 / 60, eye);
      if (!(k % 4)) await new Promise(resolve => setImmediate(resolve));
    }
  };
  const shift = open => {
    shop.userData.hours = new Map(Array.from({ length: n }, (_, j) => [roomSlot(0, n - 1 - j), open && i === j]));
    relief.hoursRevision++;
  };
  shift(true);
  fit.tick();
  await AREAS.find(a => a.box[0] === 1216).load();
  await settle();
  const leaf = createShopDoor({ THREE });
  assert.equal(view.leaves.length, 1);
  assert.equal(view.thresholds.length, 1);
  assert.equal(leaf.near(ent.x, ent.z, .3).length, 1);
  close(leaf.find(ent.x, ent.z, nx, nz).base[13], target);
  if (id === 767) {
    // Adjacent sign as placed on the same wall. The housing is 2.32 m
    // along the original quad and 3.90 m wide. Test both oblique views.
    const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(fit.mesh.geometry, mat), ray = new THREE.Raycaster();
    mesh.position.copy(fit.mesh.position); mesh.updateMatrixWorld();
    for (const edge of [-.9, 0, .9]) for (const h of [3.4, 3.74, 4.08]) for (const side of [-.48, .48]) {
      const t = 2.32 + 1.95 * edge;
      const target = new THREE.Vector3(ax - nz * t + .075 * nx, y + h, az + nx * t + .075 * nz);
      const x = target.x + 1.65 * nx + side * nz, z = target.z + 1.65 * nz - side * nx;
      const eye = new THREE.Vector3(x, surfaceAt(x, z) + 1.63, z);
      ray.far = target.distanceTo(eye) - .003;
      ray.set(eye, target.sub(eye).normalize());
      assert.equal(ray.intersectObject(mesh).length, 0, 'awning over the downhill sign');
    }
    mat.dispose();
  }
  const registry = coll.solids, body = registry.list[0];
  assert.equal(registry.list.length, 1);
  const field = scene.getObjectByName('shop-frames');
  for (let k = 0; k < (field?.count || 0); k++) {
    const B = field.instanceMatrix.array, dx = B[k * 16 + 12] - ent.x, dz = B[k * 16 + 14] - ent.z;
    assert.ok(Math.abs(dx * nz - dz * nx) > .6 || dx * nx + dz * nz < .2 || B[k * 16 + 13] > y + 2.5, 'rail in the way');
  }
  assert.equal(scene.userData.shopDoors.length, 4);
  close(scene.userData.shopDoors[0], ent.x); close(scene.userData.shopDoors[1], ent.z);
  const D = { createElement: () => ({ style: {} }), body: { prepend() {} } };
  const door = createDoorway({ D, st, g, leaf, getGame: () => g });
  const depth = () => (st.pos.x - ent.x) * nx + (st.pos.z - ent.z) * nz;
  const drive = async promise => {
    let done = false;
    promise.then(() => { done = true; });
    for (let k = 0; k < 180 && !done; k++) {
      const h = st.pos.y;
      door.step(1 / 60);
      assert.ok(Math.abs(st.pos.y - h) < .16);
      assert.ok(!coll.inTrafficLane(st.pos.x, st.pos.z, st.pos.y));
      await Promise.resolve();
    }
    assert.ok(done);
  };
  const walk = async () => {
    // The outer toe and the visible cap meet the same slope as the sidewalk.
    for (const s of [-.22, -.08, .18]) {
      let h;
      for (let k = 0; k <= 36; k++) {
        const [x, z] = point(s, .36 + k * .05), y = surfaceAt(x, z);
        assert.ok(!coll.push({ x, z }, .35, y + .5));
        assert.ok(!coll.inTrafficLane(x, z, y));
        if (k) assert.ok(Math.abs(h - y) < .16);
        h = y; probes++;
      }
    }
    const start = point(-.22, 2.03);
    st.pos.set(start[0], surfaceAt(...start), start[1]);
    const c = { x: ent.x, z: ent.z, nx, nz };
    const at = door.front(doorOf(c, st.pos), c);
    assert.ok(at.leaf);
    close(at.door.x, ent.x); close(at.door.z, ent.z);
    await drive(door.approach(at)); close(depth(), .74, .065);
    const hand = leaf.handle(true);
    assert.ok(hand.y - st.pos.y > .8 && hand.y - st.pos.y < 1.36);
    await drive(door.pull()); close(depth(), 1.12, .08);
    assert.ok(leaf.open > 1.22);
    door.release(); door.shut();
    const before = st.pos.y;
    const out = door.stepOut(at);
    assert.ok(Math.abs(st.pos.y - before) < .16);
    await drive(out); close(depth(), 2.2, .09);
    door.shut(); walks++;
  };
  for (const t of [.05, .5, .95]) {
    const d = ent.p + (ent.q - ent.p) * t, s = (t - .5) * 1.15;
    const h = ent.y + ent.a + (ent.b - ent.a) * t;
    close(registry.top(...point(s, d - .03), Infinity), h);
    assert.equal(registry.top(...point(s, d + .015), Infinity), -Infinity);
    close(surfaceAt(...point(s, d + .015)), h, .018);
  }
  await walk();
  tiles.set(key, { tx, tz, waiting: true, back: tile });
  g.env.quality = 'low';
  await settle();
  assert.equal(registry.list.length, 1);
  assert.equal(registry.list[0], body, 'same stone on both quality levels');
  tiles.set(key, tile); relief.night.value = 1; mats.shop.emissiveIntensity = 1.15;
  shift(true); await settle();
  await walk();
  assert.equal(scene.userData.shopDoors.length, 0, 'retire the old door positions on reduced quality');
  shift(false); await settle();
  assert.equal(scene.userData.shopDoors.length, 0);
  assert.equal(leaf.near(ent.x, ent.z, .3).length, 0);
  assert.equal(registry.list.length, 1, 'shutting the door must not remove the stone');
  if (id === 763) {
    // The next bay uses an ordinary moving door. Its old landing crossed
    // the leaf and the uphill edge of the walk hid a third of a metre.
    const m = f[8] + .8, X = f[0] + f[2] * m, Z = f[1] + f[3] * m;
    shift(true); shop.userData.hours.set(roomSlot(0, 0), true);
    g.env.quality = 'high'; await settle();
    const door = leaf.find(X, Z, nx, nz);
    close(door.base[13], 61.676, .006);
    assert.ok(leaf.take(X, Z, nx, nz));
    for (let j = 0; j < 30; j++) {
      leaf.swing(1.45, .02);
      const A = door.m.instanceMatrix.array, k = door.i * 16;
      for (let a = -.46; a <= .461; a += .115) {
        const x = A[k + 12] + a * A[k] + .03 * A[k + 8] * door.flip;
        const z = A[k + 14] + a * A[k + 2] + .03 * A[k + 10] * door.flip;
        assert.ok(A[k + 13] > surfaceAt(x, z), 'leaf below paving on the swing');
      }
    }
    assert.ok(leaf.open > 1.4);
    // A change elsewhere on this street rewrites the instance buffer.
    // A door held fully open has stopped moving, but must keep its pose.
    const pose = () => {
      const k = door.i * 16;
      return door.m.instanceMatrix.array.slice(k, k + 16);
    };
    const angle = pose(), grip = leaf.handle(true);
    relief.hoursRevision++;
    shops.update(1 / 60, eye);
    assert.deepEqual(pose(), angle);
    assert.deepEqual(leaf.handle(true), grip);
    leaf.shut();
    assert.equal(registry.list.length, 1, 'retain the adjoining sloped landing');

    // Make the frames win the loading race. Their old landing must go
    // in the same frame as the new leaf, even on a one-yield budget.
    const blocked = () => {
      const f = scene.getObjectByName('shop-frames');
      for (let j = 0; f?.visible && j < f.count; j++) {
        const B = f.instanceMatrix.array, k = j * 16, dx = B[k + 12] - X, dz = B[k + 14] - Z;
        if (Math.abs(dx * nz - dz * nx) < .6 && dx * nx + dz * nz > .025 &&
            B[k + 13] - B[k + 5] / 2 < y + .75) return true;
      }
      return false;
    };
    tiles.clear(); fit.tick(Infinity);
    assert.ok(!view.sillAt(X, Z));
    tiles.set(key, tile); relief.hoursRevision++;
    for (let j = 0; j < 14; j++) { frames.tick(Infinity); shops.update(1 / 60, eye); }
    assert.ok(blocked(), 'the old landing is visible before the district arrives');
    for (let j = 0; j < 36 && !view.sillAt(X, Z); j++) fit.tick(0);
    close(view.sillAt(X, Z).y, 61.676, .006);
    assert.ok(!blocked(), 'no old rail or step on first reveal');
    close(leaf.find(X, Z, nx, nz).base[13], door.base[13]);

    // A different quad order changes both room slots without moving
    // the wall. Keep the elevation while the prop buffer catches up.
    for (const reverse of [false, true]) {
      const geo = new THREE.BufferGeometry();
      for (const [key, attr] of Object.entries(shop.attributes)) {
        const a = Array.from(attr.array), away = a.map((v, i) => key === 'position' && !(i % 3) ? v + 26 : v);
        geo.setAttribute(key, new THREE.Float32BufferAttribute(reverse ? [...away, ...a] : [...a, ...away], attr.itemSize));
      }
      geo.computeBoundingSphere();
      geo.userData.hours = new Map([0, 1].map(j => [roomSlot(reverse ? 4 : 0, j), true]));
      group.children[0].geometry = group.userData.shopGeo = geo;
      streamer.committedCount++; relief.hoursRevision++;
      for (let j = 0; j < 42; j++) {
        fit.tick(0); frames.tick(0); shops.update(1 / 60, eye);
        if (!reverse && !view.sillAt(X, Z)) continue;
        close(view.sillAt(X, Z).y, door.base[13]);
        const d = leaf.find(X, Z, nx, nz);
        close(d.base[13], door.base[13]); close(d.tall, door.tall);
        assert.ok(!blocked());
        assert.equal(leaf.near(X, Z, .15).length, 1);
      }
      close(view.sillAt(X, Z).y, door.base[13]);
    }
  }
  tiles.clear(); await settle();
  assert.equal(registry.list.length, 0, 'retired tile');
  assert.equal(view.leaves.length, 0);
  fit.dispose(); frames.dispose(); shops.dispose();
  delete globalThis.__game;
}
console.log('[PASS] Itaewon thresholds', walks, 'entry/exit pairs', probes, 'walk samples');
