// Shop outdoor air conditioner units (public/props-ext/shop-ac.js): which wall face a unit goes on
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { createConvTables, isConv } from '../public/props-ext/conv-tables.js';
import { FACE, FRAME, wallClass } from '../public/props-ext/facade-relief.js';
import { shopFronts } from '../public/props-ext/shop-frames.js';
import { backStrips, clearOf, createShopAc, ductBoxes, FAR, frontFace, guideStrip, piers, share, shopStuff, stackBoxes, UNIT } from '../public/props-ext/shop-ac.js';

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
// the guide strip lies 2.35 m behind the kerb; none on ground without a kerbed pavement
const kinds = f => ({ kindAt: (x, z) => f(z) });
assert.ok(Math.abs(guideStrip(kinds(z => z > 5 ? 1 : 2), 0, 0, 0, 1) - 2.7) < .12);
assert.equal(guideStrip(kinds(z => z > 5 ? 1 : 0), 0, 0, 0, 1), Infinity);
// a unit beside a delivery bike along the wall is clear, one in it is not; the way out of a door stays open
const life = { busy: false, items: [{ t: 3, x: 0, z: .75, yaw: Math.PI / 2 }, { t: 0, x: 4, z: 0, yaw: 0, s: [1, 1, -1] }, { t: 0, x: 8, z: 0, yaw: 0, s: [4, 1, 50] }] };
const { out: things } = shopStuff({ boards: { life, items: [] } }, { x: 0, z: 0 });
assert.ok(shopStuff({ boards: { life } }, { x: 0, z: 0 }).laid([5, 0, 5]) && !shopStuff({ boards: { life } }, { x: 0, z: 0 }).laid([90, 0, 5]));
assert.equal(things.length, 2, 'the shutter box over the shop is no obstacle');
assert.ok(!clearOf(things, 1.2, .37, 0, .48, .2) && clearOf(things, 1.5, .37, 0, .48, .2), 'bike');
assert.ok(!clearOf(things, 3.1, .37, 0, .48, .2) && clearOf(things, 2.9, .37, 0, .48, .2), 'door');
assert.equal(shopStuff({ boards: { life }, scene: { userData: { streetGoods: { by: new Map([['a', [[1, 1, .3, .3, 0], [900, 1, .3, .3, 0]]]]) } } } }, { x: 0, z: 0 }).out.length, 3, 'planters of a street model count, near ones only');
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
  cancelAnimationFrame: globalThis.cancelAnimationFrame, location: globalThis.location, __game: globalThis.__game };
const scene = new THREE.Scene(), collider = new ChunkCollider();
const other = { x0: 0, x1: 1, z0: 0, z1: 1, pts: [0, 0, 1, 0, 1, 1, 0, 1], top: 2 };
collider.addExtra([other]);
collider.kindAt = (x, z) => z >= 265.5 && z <= 269 ? 1 : 2;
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
  globalThis.location = { search: '?season=summer' };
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
    // A refresh can ask everyone for the same place again. Keep those
    // exact boxes registered, including when the collision grid is live.
    const prior = collider.extra, first = units();
    globalThis.__game.scene = scene;
    scene.userData.streetGoods = { by: new Map(), v: 1 };
    await check(expected);
    assert.ok(collider.extra === prior && units().every((q, i) => q === first[i]), 'unchanged shop furniture stays put');

    // A new obstacle can even have the same outline. Only our own copy
    // should be ignored. The next placement must see the obstacle.
    const barrier = { ...first[0], [label]: 0 };
    collider.addExtra([barrier]);
    scene.userData.streetGoods.v++;
    await step();
    assert.ok(collider.extra.includes(barrier));
    assert.ok(units().every(q => q.x0 !== barrier.x0 || q.z0 !== barrier.z0));
    collider.removeExtra([barrier]);
    scene.userData.streetGoods.v++;
    await check(expected);
    if (label === 'shopAc') {
      const before = units();
      const level = collider.sidewalkAt;
      collider.sidewalkAt = (x, z, mode) => level(x, z, mode) + .25;
      scene.userData.streetGoods.v++;
      await check(expected);
      assert.ok(units().every(q => q.top === 1 && !before.includes(q)), 'the pavement rose');
      collider.sidewalkAt = level;
      scene.userData.streetGoods.v++;
      await check(expected);
    }
    const next = new ChunkCollider();
    for (const k of ['kindAt', 'warmAt', 'sidewalkAt']) next[k] = collider[k];
    next.setChunk('0,0', buildings.slice());
    streamer.collider = next;
    await step(); await step();
    assert.equal(next.extra.length, expected);
    assert.deepEqual(collider.extra, [other]);
    streamer.collider = collider;
    await check(expected);
    assert.equal(next.extra.length, 0);
    delete scene.userData.streetGoods;
    delete globalThis.__game.scene;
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
      const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' }, version = mesh.instanceMatrix.version;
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
// Kitchen ducts and stacked units on the backs of shop buildings: only on walls that are no shop front, between the windows or by a wall end
{
  const all = it => { for (;;) { const r = it.next(); if (r.done) return r.value; } };
  const face = (i, bays, lift) => {
    const j = (i + 1) % 4, F = new Float32Array(FACE);
    F.set([P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1], lift, 9, 3, 3 + bays, 0, 3, lift, lift, 0, 0, .4, .13, .08, .4, .13, .08, 5, 0]);
    return [F, 0];
  };
  // south wall (z = 10) is the shop front, east wall three bays, the north and west walls have no windows
  const F = { '6,10': face(2, 4, 4.2), '12,5': face(1, 3, 0) }, faceAt = (x, z) => F[x + ',' + z] || null;
  const open = (x, z) => !(x > 0 && x < 12 && z > 0 && z < 10), street = (x, z) => z > 13 && z < 20 ? 4 : 9;
  const S = all(backStrips(P, faceAt, open, street)), strip = FRAME[wallClass(.4, .13, .08, 0, 5, 0, 0, 0)[0]] * 10 / 3;
  assert.ok(S.length >= 3);
  for (const [x, z, , nz, w] of S) {
    assert.ok(nz < .5, 'nothing on the shop front');
    if (x === 12) assert.ok(Math.abs(z - Math.round(z / (10 / 3)) * 10 / 3) + w / 2 < strip, 'clear of the windows');
    else assert.ok(Math.min(z, 10 - z, 99) - w / 2 >= 0 && Math.min(z, 10 - z) + w / 2 <= .8, 'by the wall end');
  }
  assert.equal(all(backStrips(P, faceAt, open, street, false)).some(q => q[0] === 0), false, 'a wall that was not read may have windows');
  assert.equal(all(backStrips(P, faceAt, open, () => 9)).length, 0, 'nobody sees it from a street');
  assert.equal(all(backStrips(P, faceAt, () => false, street)).length, 0, 'the neighbour stands against the wall');
  assert.equal(all(backStrips(P, faceAt, open, (x, z) => x > 16 ? 3 : street(x, z))).some(q => q[0] === 12), false, 'signs hang on a wall that looks out on a main street');
  assert.equal(all(backStrips(P, () => null, open, street)).length, 0, 'not an ordinary wall');
  for (let seed = 0; seed < 300; seed++) for (const w of [.42, .74, 1.4]) for (const h of [4.7, 9, 25]) {
    const D = ductBoxes(w, h, seed), A = stackBoxes(Math.max(w, .7), h, seed);
    for (const [B, lim] of [[D, w], [A, Math.max(w, .7)]]) {
      assert.ok(B.length <= 28 && B.every(b => b[6].length === 3 && b.slice(0, 6).every(Number.isFinite) && b[1] - b[4] / 2 > -.01));
      assert.ok(B.every(b => Math.abs(b[0]) + b[3] / 2 <= lim / 2 + .051), 'on its strip');
      assert.ok(B.every(b => b[1] - b[4] / 2 > 2.15 || b[2] + b[5] / 2 < .31), 'nothing sticks out at head height');
    }
    assert.ok(Math.max(...D.map(b => b[1] + b[4] / 2)) > h + 1.2, 'the duct ends above the roof');
    assert.ok(D.some(b => b[5] === .3437), 'drawn as sheet metal by box-surface.js');
    assert.ok(Math.max(...A.map(b => b[1] + b[4] / 2)) < h + .3);
  }
}
console.log('shop-ac: PASS');
