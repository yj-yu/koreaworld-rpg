// Shop outdoor air conditioner units (public/props-ext/shop-ac.js): which wall face a unit goes on
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { createConvTables, isConv } from '../public/props-ext/conv-tables.js';
import { shopFronts } from '../public/props-ext/shop-frames.js';
import { createShopAc, FAR, frontFace, piers, share, UNIT } from '../public/props-ext/shop-ac.js';

// a 12 x 10 m shop building; street (road) along its south side at z = 14 to 20 with a 4 m pavement, a 1 m gap to a neighbour on the east
const P = [0, 0, 12, 0, 12, 10, 0, 10];
const road = (x, z) => z >= 14 && z <= 20;
const free = (x, z) => !road(x, z) && !(x >= 0 && x <= 12 && z >= 0 && z <= 10) && !(x >= 13 && x <= 30);
for (const Q of [P, [0, 0, 0, 10, 12, 10, 12, 0]]) {
  const f = frontFace(Q, 6, 5, free, road);
  assert.ok(f, 'a street face');
  const [ax, az, ux, uz, nx, nz, t] = f;
  assert.ok(Math.abs(nz - 1) < 1e-9, 'faces the street (south, +z)');
  assert.ok(Math.abs(az + uz * t - 10) < 1e-9 && Math.abs(ax + ux * t - 6) < 1e-9, 'nearest point of that face');
}
// shop point near the back: still the street face, not the back yard (no road within 10 m there)
const back = frontFace(P, 6, 1, free, road);
assert.ok(back && back[5] > .99, 'back yard is not a front');
// no street within 10 m: none
assert.equal(frontFace(P, 6, 5, free, () => false), null);
// the street face blocked by a neighbour right against it: none
assert.equal(frontFace(P, 6, 5, (x, z) => free(x, z) && !(z > 10 && z < 12), road), null);
// Painted fronts: a unit stands at a pier with glass on both sides, never before a door or the middle of a window.
{
  const y = [0, 0, 4.2, 4.2], quad = (xs, us) => shopFronts(xs.flatMap((x, i) => [x, y[i], 10]), xs.flatMap(() => [0, 0, 1]), us.flatMap((u, i) => [u, 7 * 512 + (i > 1 ? 1 : 0)]), 0, 0, Infinity);
  const face = [0, 10, 1, 0, 0, 1, 5, 12];
  for (const fronts of [quad([0, 12, 12, 0], [0, 4, 4, 0]), quad([12, 0, 0, 12], [4, 0, 0, 4])]) assert.deepEqual(piers(fronts, face), [6]);
  assert.deepEqual(piers(quad([0, 12, 12, 0], [1, 5, 5, 1]), face), [3, 9]);
  assert.deepEqual(piers(quad([12, 0, 0, 12], [1, 5, 5, 1]), face), [6], 'bays counted the other way');
  assert.deepEqual(piers(quad([0, 12, 12, 0], [0, 1, 1, 0]), face), [], 'one window: no room');
  assert.equal(piers(quad([0, 12, 12, 0], [0, 4, 4, 0]), [0, 0, 1, 0, 0, -1, 5, 12]), null, 'another wall');
}
assert.equal(share(0), .45); assert.equal(share(2), .3); assert.equal(share(6), 0);
assert.ok(fs.readFileSync(new URL('../public/props-ext/sign-extras.js', import.meta.url), 'utf8').includes('acu?.dispose()'));

// Stay at one location across a near to mid switch, eviction and
// replacement by a different building list at the same coordinates.
const saved = { setInterval, clearInterval, requestAnimationFrame: globalThis.requestAnimationFrame,
  cancelAnimationFrame: globalThis.cancelAnimationFrame, __game: globalThis.__game };
const scene = new THREE.Scene(), collider = new ChunkCollider();
const other = { x0: 0, x1: 1, z0: 0, z1: 1, pts: [0, 0, 1, 0, 1, 1, 0, 1], top: 2 };
collider.addExtra([other]);
collider.kindAt = (x, z) => z >= 264 && z <= 269 ? 1 : 2;
collider.sidewalkAt = (x, z, mode) => mode === 2 ? -1e9 : 0;
collider.warmAt = () => true;
const shops = [], buildings = [];
for (let x = 80; x < 416; x += 12) {
  buildings.push({ x0: x, x1: x + 10, z0: 250, z1: 260, top: 10, pts: [x, 250, x + 10, 250, x + 10, 260, x, 260] });
  shops.push([x + 5, 259, 0, 0, '동네식당']);
}
let tick, flush, loaded = true, calls = 0, result = shops;
const streamer = { collider, isChunkLoaded: () => loaded, shopsAt() { calls++; return result; } };
try {
  globalThis.setInterval = fn => { tick = fn; return 1; };
  globalThis.clearInterval = () => { tick = null; };
  globalThis.requestAnimationFrame = fn => { flush = fn; return 1; };
  globalThis.cancelAnimationFrame = () => { flush = null; };
  globalThis.__game = { streamer, st: { pos: { x: 250, z: 250 } }, heightAt: () => 0, weather: {} };
  async function exercise(create, label, expected) {
    calls = 0;
    const layer = create({ THREE }, scene);
    const step = async () => {
      tick();
      await new Promise(resolve => setImmediate(resolve));
      flush?.(); flush = null;
    };
    async function check(n) {
      await step(); await step();
      assert.equal(layer.count, n);
      if (label === 'shopAc') { // all of the unit near the player, its outline past 90 m
        const near = collider.extra.filter(c => c.shopAc && Math.hypot((c.x0 + c.x1) / 2 - 250, (c.z0 + c.z1) / 2 - 250) < 90).length;
        assert.equal(scene.userData.boxPool.count, near * UNIT.length + (n - near) * FAR);
      }
      else assert.equal(scene.getObjectByName('conv-tables')?.count || 0, n);
      assert.equal(collider.extra.filter(c => c[label]).length, n);
      assert.ok(collider.extra.includes(other));
    }
    collider.setChunk('0,0', buildings);
    await check(expected);
    collider.setChunk('0,0', null);
    await check(0);
    assert.equal(calls, 1);

    let resolveOld;
    result = new Promise(resolve => { resolveOld = resolve; });
    collider.setChunk('0,0', buildings.slice());
    await check(0);
    assert.equal(calls, 2);
    result = [];
    collider.setChunk('0,0', buildings.slice());
    await check(0);
    resolveOld(shops);
    await check(0);
    assert.equal(calls, 3);
    result = shops;
    collider.setChunk('0,0', buildings.slice());
    await check(expected);
    loaded = false;
    await check(0);
    loaded = true;
    await check(expected);
    // The next near chunk can have a fitted lobby (Boramae Academy).
    // First protect just one furniture position, then its whole doorway.
    // Neighbouring shops must keep their equipment and collisions.
    const units = () => collider.extra.filter(c => c[label]);
    const centre = q => [(q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2];
    const [x, z] = centre(units()[0]);
    const shop = buildings.find(b => b.x0 < x && x < b.x1);
    const onShop = q => q.x0 > shop.x0 && q.x1 < shop.x1;
    const otherShops = units().filter(q => !onShop(q));
    const reserve = async porch => {
      collider.setChunk('0,0', buildings.map(b => b === shop ? { ...b, porch } : b));
      await step(); await step();
      assert.deepEqual(units().filter(q => !onShop(q)), otherShops);
    };
    const radius = label === 'shopAc' ? .52 : 1.1;
    await reserve([x, z + radius, .2]);
    for (const q of units().filter(onShop)) {
      const [u, v] = centre(q);
      assert.ok(Math.hypot(u - x, v - z - radius) >= radius + .2, label + ' overlaps the entrance');
    }
    assert.ok(units().some(onShop), 'use the free part of the same shop front');
    await reserve([shop.x0 + 5, 261.9, 6.81]);
    await check(otherShops.length);
    collider.setChunk('0,0', buildings);
    await check(expected);
    if (label === 'convTable') {
      const mesh = scene.getObjectByName('conv-tables');
      const shader = { uniforms: {}, vertexShader: '' }, version = mesh.instanceMatrix.version;
      mesh.material.onBeforeCompile(shader);
      for (const mode of ['rain', 'snow', 'clear']) {
        globalThis.__game.weather.mode = mode;
        await step();
        assert.equal(shader.uniforms.uFold.value, mode === 'clear' ? 0 : 1);
        assert.equal(mesh.instanceMatrix.version, version, 'weather only changes the uniform');
      }
    }
    layer.dispose();
    assert.equal(scene.children.length, 0);
    assert.equal(layer.count, 0);
    assert.deepEqual(collider.extra, [other]);
    assert.equal(scene.userData.boxPool, undefined);
    assert.equal(tick, null);
    assert.equal(flush, null);
  }
  await exercise(createShopAc, 'shopAc', 8);
  for (const s of shops) s[4] = '동네편의점';
  assert.equal(isConv(shops[0][4]), true); // no units before convenience stores, only their tables
  await exercise(createConvTables, 'convTable', 48);
} finally {
  for (const [k, v] of Object.entries(saved)) {
    if (v === undefined) delete globalThis[k]; else globalThis[k] = v;
  }
}
console.log('shop-ac: PASS');
