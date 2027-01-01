// 상가 1층 앞 밤 빛 번짐(public/props/shop-fronts.js SPILL, gpu-a shots-1214-l 춘천 5): 밤엔 램버트 재질이 어스름 하늘빛만 받아 연 가게 앞 탁자,오토바이와
// 셔터 함,문이 켜진 가게 면 앞에서 검은 덩어리로 보였음. 밤엔 메시마다 따뜻한 emissive(탁자,오토바이 0.055, 셔터 함,문,셔터 0.028), 낮,노을 0.
// 검사: make 를 실제 three 와 가짜 공용부(createStreetProps: onRebuild 를 잡아 바로 부름)로 묶어 낮 -> 밤 -> 낮으로 그리기:
//   emissive 값, 셰이더를 다시 짜지 않음(재질 version 그대로, 같은 재질), 밤 탁자 빨강의 밝기 추정(하늘빛 + 번짐)이 검지 않음, 낮은 0
// Run: node tests/shop-fronts-night.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GOODS, make } from '../public/props/shop-fronts.js';

const shopMat = { emissiveIntensity: 0.04 };
let rebuild = null, mainMesh = null;
const L = {
  THREE, pip: () => false, hash: () => 0, run: g => { let r = g.next(); while (!r.done) r = g.next(); return r.value; }, warm: () => {}, isBldg: () => true,
  mergeParts: parts => { const g = new THREE.BoxGeometry(1, 1, 1); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; },
  groundIndex: function* () { return () => 0; }, facesFromShop: () => [], placeBoardsSteps: function* () { return []; }, lin: c => c.map(v => v ** 2.2),
  createStreetProps: o => { rebuild = o.onRebuild; mainMesh = new THREE.InstancedMesh(o.geometry, o.material, 10); o.scene.add(mainMesh); return { mesh: mainMesh, update() {}, dispose() {} }; },
};
const SF = make(L);
const scene = new THREE.Scene(), api = SF.create({ scene, streamer: { mats: { shop: shopMat } }, coll: {}, manifest: { chunks: {} } });
assert.equal(api.meshes.length, 4 + GOODS.length); assert.equal(scene.children.length, 4 + GOODS.length);
const mats = api.meshes.map(m => m.material), ver = mats.map(m => m.version);
const em = () => mats.map(m => m.emissive.toArray().map(v => +v.toFixed(5)));
// 탁자 세트(t 2, ph 1) 하나, 셔터 함(t 0, ph 0) 하나
const items = [{ t: 0, ph: 0, x: 0, y: 0, z: 0, yaw: 0, col: [1, 1, 1] }, { t: 2, ph: 1, x: 2, y: 0, z: 0, yaw: 0, col: L.lin([0.75, 0.12, 0.1]) }];
rebuild(items);
assert.ok(em().every(e => e.every(v => v === 0)), 'day: no emissive');
shopMat.emissiveIntensity = 1.15; rebuild(items);
const prefix = m => {
  for (const a of [m.instanceMatrix, m.instanceColor])
    assert.deepEqual(a.updateRanges, [{ start: 0, count: m.count * a.itemSize }], m.name);
};
prefix(api.meshes[2]);
assert.equal(mainMesh.instanceMatrix.version, 0, 'placement callback leaves first upload to createStreetProps');
const night = em();
assert.deepEqual(night.map(e => e[0]), SF.SPILL.map(s => +(s * SF.SPILL_TINT[0]).toFixed(5)), 'night spill per mesh');
assert.ok(night[2][0] > night[0][0] && night[2][0] > night[2][2], 'tables brighter than housings, warm');
assert.equal(api.meshes[2].count, 1, 'night table drawn');
shopMat.emissiveIntensity = 0.52; rebuild(items);
assert.ok(em().every(e => e.every(v => v === 0)), 'sunset: no emissive');
assert.deepEqual(mats.map(m => m.version), ver, 'only a uniform value changes: no material rebuild');
// 밝기 추정(선형, 노출 전): 밤 하늘빛 = 반구 빛 0.76 x 하늘색 0x657791 x albedo / pi, 탁자 빨강 albedo
const hemi = [0x65, 0x77, 0x91].map(c => (c / 255) ** 2.2 * 0.76), red = L.lin([0.75, 0.12, 0.1]);
const lit = red.map((a, i) => a / Math.PI * hemi[i]), after = lit.map((v, i) => v + SF.SPILL[2] * SF.SPILL_TINT[i]);
assert.ok(Math.max(...lit) < 0.03, 'before: near black ' + lit.map(v => v.toFixed(3)));
assert.ok(after[0] > 0.07 && after[0] > after[2] * 1.4, 'after: visible, still reads red-warm ' + after.map(v => v.toFixed(3)));
// Change the clock twice before the next render, then grow the unsent table batch.
shopMat.emissiveIntensity = 1.15; api.update(.1);
prefix(mainMesh); prefix(api.meshes[2]);
shopMat.emissiveIntensity = .04; api.update(.1);
assert.equal(api.meshes[2].count, 0);
rebuild([...items, { ...items[1], x: 5 }]);
shopMat.emissiveIntensity = 1.15; api.update(.1);
assert.equal(api.meshes[2].count, 2);
prefix(mainMesh); prefix(api.meshes[2]);
api.dispose?.();
assert.ok(!/[\u00b7\u2013\u2014]/.test(readFileSync(new URL('../public/props/shop-fronts.js', import.meta.url), 'utf8')));
console.log(`[PASS] shop-fronts night spill: emissive ${SF.SPILL.join('/')} x warm tint at night only (day, sunset 0), no material rebuild; red table at night ${lit.map(v => v.toFixed(3)).join(',')} -> ${after.map(v => v.toFixed(3)).join(',')} (linear)`);

// One shop sign over an ordinary wall, with a different tenant next door.
// A clock change must use the same tenant as the counter. Never reach
// through the wall or give a boarded up neighbour this handle.
{
  const { shopFrontInfo } = await import('../src/signs.js');
  const { createShopDoor, FRAMELESS } = await import('../public/interact/shop-door.js');
  const face = [0, 0, 0, 0, 0, 10, 0, 1, 1, 0, 10, { k: 3 }, 0];
  const sign = (x, f = face, floor = 1) =>
    shopFrontInfo(Object.assign([f, x, 1.1, 0, 3, 3.75, floor, 1, '편의점'], { tenant: [22, 32] }), x, 0);
  const scene = new THREE.Scene(), shop = sign(3), neighbour = sign(6);
  const userData = { signInfo: [shop, neighbour] };
  const streamer = { root: { children: [{ children: [{ userData }] }] } };
  let hour = 15, slope = .02, wall = false, lane = false;
  const coll = { surfaceAt: x => slope * (x - 3), hits: () => wall, inTrafficLane: () => lane };
  const fronts = SF.create({ scene, streamer, coll, manifest: { chunks: {} }, shopFrontsPed: null });
  fronts.update(.1, { x: 3, z: 1 });
  rebuild([]);
  assert.equal(scene.userData.shopLandings.length, 0);
  const original = globalThis.__game;
  try {
    globalThis.__game = {
      clockH: () => hour,
      interact: { metroHour: () => hour, shopSchedule: s => s === neighbour ? null : h => h < 18 }
    };
    const door = createShopDoor({ THREE, G: () => ({ scene }) });
    const at = () => scene.userData.shopEntrances.get(shop)?.[0];
    fronts.update(.1, { x: 3, z: 1 });
    assert.ok(at(), 'an entering player needs a real handle below the sign');
    assert.equal(scene.userData.shopLandings.length, 1);
    const frames = scene.userData.shopFrames;
    assert.equal(frames.length, 1);
    const [x, z, low, high, half, nx, nz] = frames[0];
    assert.deepEqual([x, z, nx, nz], [shop[0], shop[1], shop[5], shop[6]]);
    assert.ok(low < at().y && high >= at().y + 2.31 && half >= .66);
    assert.ok(!scene.userData.shopEntrances.has(neighbour));
    assert.ok(Math.abs(at().y - .475 * slope) < 1e-6);
    assert.ok(at().z > .08 && at().z < .15 && at().x === shop[0]);
    // The glass backing ends at .095 m. Check the actual instance
    // transforms so a second hinge offset cannot hide the lock and grip.
    const backing = fronts.meshes.at(-1).instanceMatrix.array[14];
    const leaf = door.find(3, 0, 0, 1);
    assert.equal(leaf.m.name, FRAMELESS);
    assert.ok(backing + .095 < leaf.base[14] && backing >= 0);
    assert.ok(Math.abs(leaf.base[14] - at().z) < 1e-5);
    assert.ok(door.take(3, 0, 0, 1));
    door.swing(1, .2);
    rebuild([]);
    assert.ok(door.open > .4, 'clock repaint keeps the hinge in the hand');
    door.shut();
    hour = 18;
    fronts.update(.1, { x: 3, z: 1 });
    assert.ok(!at() && !door.find(3, 0, 0, 1));
    assert.equal(fronts.meshes[1].count, 1, 'only the closed shop has a shutter');
    assert.equal(fronts.meshes[1].instanceMatrix.array[14], backing);
    assert.equal(scene.userData.shopFrames, frames, 'the shutter needs the same opening');
    hour = 15;
    for (const conditions of [[.2, false, false], [0, true, false], [0, false, true]]) {
      [slope, wall, lane] = conditions;
      rebuild([]);
      assert.ok(!at() && !door.find(3, 0, 0, 1));
    }
    lane = false;
    for (const s of [sign(.4), sign(3, face, 2), sign(3, [...face.slice(0, 12), 1]), sign(3, [...face.slice(0, 11), { k: 3, pil: true }, 0])]) {
      userData.signInfo = [s];
      rebuild([]);
      assert.equal(scene.userData.shopLandings.length, 0);
    }
    userData.signInfo = [shop];
    rebuild([]);
    assert.ok(at());
    userData.signInfo = [neighbour];
    fronts.update(2.1, { x: 3, z: 1 });
    assert.ok(!at() && !door.find(3, 0, 0, 1), 'leaving the tile clears the handle');
    assert.equal(scene.userData.shopFrames.length, 0);
  } finally {
    globalThis.__game = original;
    fronts.dispose();
  }
  console.log('[PASS] Named doors on plain walls follow shop hours, clear ground and streamed signs');
}
process.exit(0);
