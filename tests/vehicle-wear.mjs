// 내가 몰지 않는 탈것의 내구도(public/traffic-ext/vehicle-wear.js): 거리 차와 경찰차가 연기, 불, 폭발을 거쳐 그을리고, 칸을 다시 쓰면 새 차가 되는지,
// 배와 여객기와 헬기가 들이받힌 만큼 잃고 배는 가라앉는지 본다. 연기와 불은 진짜 fleet-damage.js 로 그린다.
// Run: node tests/vehicle-wear.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setFleetSpecs } from '../src/fleet/specs.js';
import { createImpacts } from '../public/traffic-ext/impacts.js';
import { wear, CRAFT, FIRE, WEAK } from '../public/traffic-ext/vehicle-wear.js';
import { SHAPES, createSolids } from '../public/traffic-ext/moving-solids.js';
import { createContacts } from '../public/app-ext/fleet-contacts.js';
import makeDamage from '../public/app-ext/fleet-damage.js';

const specs = setFleetSpecs(JSON.parse(fs.readFileSync('public/data/world-static.json')).fleetSpecs);
const W = wear(), DT = 1 / 30;
function world(parked = false, police = false) {
  const scene = new THREE.Scene(), st = { car: { id: 'sedan_c', speed: 20, yaw: Math.PI, pos: new THREE.Vector3(), hp: 100 }, mode: 'drive', pos: new THREE.Vector3() };
  const damage = makeDamage({ THREE, lifeText: k => k }).createCarDamage({ scene, st });
  st.car.onHit = damage.hit; W.fx = damage.others;
  const im = { instanceColor: { array: new Float32Array(12).fill(.5), needsUpdate: false } }, motion = new Float64Array(14);
  motion.set([0, 0, 4.7, 0, 1, 0], 4);
  const ag = { model: 'sedan_c', active: true, parked, police, im, slot: 1, motion, len: 4.7, wid: 1.85, maxSpeed: 14 };
  const physics = createImpacts({ specs, ramming: () => false, nearby: (x, z, r, visit) => visit({ kind: 0, ref: ag }), place() {}, blocked: () => false, surface: () => 0,
    lanePose: a => ({ x: 0, z: a.motion[6], tx: 0, tz: 1, yaw: 0, pitch: 0 }), report() {} });
  const puffs = scene.getObjectByName('car-damage-fx');
  const run = s => { for (let i = 0; i < Math.round(s / DT); i++) { physics.update(null, DT); damage.update(DT); W.tick(DT); } };
  return { st, ag, im, physics, damage, puffs, run };
}

for (const police of [false, true]) {
  const { st, ag, im, physics, puffs, run } = world(false, police);
  physics.update(st.car, DT);
  const r = W.of(ag);
  assert.equal(r.n, police ? '경찰차' : '시민 차'); assert.equal(ag.condition, st.car.hp, 'both cars lose the same in an even crash');
  st.car.hp = 100; // 내 차 연기와 섞이지 않게
  run(8); assert.equal(ag.skid, null); assert.equal(r.wrecked, false);
  // 60 % 위는 깨끗하고, 아래에서 연기가 나고, 30 % 아래에서 느려진다
  ag.condition = 70; run(5); assert.equal(puffs.visible, false, 'no smoke above 60 %');
  ag.condition = 50; run(1); assert.ok(puffs.visible, 'smoke below 60 %');
  ag.condition = WEAK - 5; ag.motion[1] = 14; run(DT); assert.ok(Math.abs(ag.motion[1] - 14 * .62) < 1e-9); assert.equal(ag.condition, WEAK - 5);
  // 불이 붙으면 길에 서고, 닳다가 터진다
  ag.condition = FIRE - 1; run(1.8); assert.ok(ag.motion[1] < .1 && ag.condition < FIRE - 7 && !r.wrecked);
  run(2); assert.ok(r.wrecked && ag.condition === 0 && !ag.respawn);
  assert.ok(im.instanceColor.array[3] < 0 && im.instanceColor.array[0] === .5, 'only its own slot is charred');
  run(80); assert.ok(!ag.respawn, 'the wreck stays for a while');
  run(15); assert.equal(ag.respawn, 1, 'then it is towed');
  physics.forget(ag); assert.equal(ag.condition, 100); assert.equal(W.of(ag), undefined); assert.equal(im.instanceColor.array[3], .5, 'the next car has its own paint');
}
{ // 달리다 터진 차는 그 자리에 얼어붙지 않고 미끄러져 선다
  const { ag, st, physics, run } = world(); physics.update(st.car, DT); st.car.hp = 100; run(8);
  ag.motion[1] = 8; ag.condition = 0; const z = ag.motion[6]; run(4);
  assert.ok(ag.motion[6] - z > 3, 'slides on'); assert.equal(ag.motion[5], 0); physics.forget(ag);
}
{ // 세워 둔 차: 칸 번호가 바뀌어도 그을린 색이 따라가고, 옛 칸은 원래 색으로
  const { ag, im, st, physics, run } = world(true); physics.update(st.car, DT); st.car.hp = 100; ag.condition = 0; run(5);
  ag.slot = 2; run(.1); assert.ok(im.instanceColor.array[6] < 0 && im.instanceColor.array[3] === .5);
  run(200); assert.ok(!ag.respawn); W.drop(ag); assert.equal(im.instanceColor.array[6], .5);
}
{ // 빼앗긴 차는 더 지켜보지 않는다
  const { ag, st, physics, run } = world(); physics.update(st.car, DT); ag.respawn = 3; run(.1);
  assert.equal(W.of(ag), undefined);
}
// 배와 항공기: 모든 종류가 값과 모양을 갖는다. 같은 무게면 나와 똑같이, 무거우면 덜 잃는다
{
  const { run } = world(), S = createSolids();
  const boat = S.add(SHAPES.fishingBoat, 'fishingBoat', 'port-1'), big = S.add(SHAPES.riverCruiser, 'riverCruiser', 'han-4');
  S.move(boat, 0, 0, 0, 0, 1); S.move(big, 90, 0, 0, 0, 1);
  assert.equal(W.collide(boat, 20, 7), 20); assert.ok(W.collide(big, 20, 7) < 4); assert.equal(W.collide({}, 50), 0); assert.equal(W.collide(null, 50), 0);
  assert.equal(W.pace('port-1'), 1); W.collide(boat, 55, 7); assert.equal(W.pace('port-1'), .62);
  W.collide(boat, 60, 7); run(4); assert.equal(W.pace('port-1'), 0); assert.ok(W.sunk('port-1') > 1.5);
  run(20); assert.equal(W.sunk('port-1'), CRAFT.fishingBoat.sink, 'under water'); assert.ok(W.sunk('port-1') > Math.max(...SHAPES.fishingBoat.map(p => p.top)));
  run(250); assert.ok(W.of('port-1'), 'not replaced in front of the player');
  globalThis.__game = { st: { pos: { x: 500, z: 0 } } }; W.fx.unseen = () => true; run(.1); assert.equal(W.sunk('port-1'), 0, 'another boat later'); delete globalThis.__game;
}
for (const [k, c] of Object.entries(CRAFT)) if (c.boat) assert.ok(c.sink > Math.max(...SHAPES[k].filter(p => p.pts.length > 4 || p.top < 9).map(p => p.top)), k + ' goes under');
{ // 내 기체가 헬기를 들이받으면 누구를 받았는지 충돌 계산이 알려 준다
  const S = createSolids(), heli = S.add(SHAPES.helicopter, 'policeHeli', 'police-heli'); S.move(heli, 0, 20, 0, 1, 0);
  const coll = { push(p, r, y, from) { const out = {}; return S.push(p, r, y, from, out) && out; } }, c = { pos: { x: 0, y: 20, z: 14 }, yaw: 0, speed: 30 };
  const K = createContacts(coll); let hit = null; for (let i = 0; i < 60 && !hit; i++) hit = K.move(c, 'plane_4s', DT, 0, 0);
  assert.equal(hit?.b, heli); assert.ok(W.collide(hit.b, 60, 1.1) > 20);
}
console.log('[PASS] wear of street cars, police, parked cars, boats and aircraft');
