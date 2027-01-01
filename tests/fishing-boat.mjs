// 직접 모는 어선: 항구에서 올라타 물 위로만 다니고, 뭍, 암초, 벽에 부딪히면 멈추고 상하며, 연료를 쓰고, 부서지면 가라앉는다.
// Run: node tests/fishing-boat.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import { createBoats, readRocks, BOAT_ID, BOAT_SPEC, BOAT_FUEL } from '../public/app-ext/fleet-boat.js';
import { AIR_COST, TRUCK, services } from '../public/interact/air-service.js';

const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url)), store = new Map();
globalThis.fetch = async url => new Response(url instanceof URL ? fs.readFileSync(url) : read(url.replace(/^file:\/+/, '').replace('fleet-core', 'fleet-pack')));
globalThis.document = { baseURI: 'file:///', getElementById: () => null, createElement: () => ({ getContext: () => new Proxy({ getTransform: () => ({ e: 0 }) }, { get: (o, k) => o[k] || (() => {}) }) }) };
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) } });
const { createFleetManager, setFleetSpecs, loadFleetPack } = await import('../src/fleet/index.js');
setFleetSpecs(JSON.parse(read('data/world-static.json')).fleetSpecs); await loadFleetPack('models/fleet-pack.fmb');

// 암초 자료: 외곽선이 한반도 둘레에 있고 안팎을 가린다
const real = read('data/sea-rocks.bin'), rocks = readRocks(real.buffer.slice(real.byteOffset, real.byteOffset + real.byteLength));
assert.ok(rocks.list.length > 1500 && [0, 1, 2].every(k => rocks.list.some(r => r.kind === k)), 'reefs, shoals and rocks');
assert.ok(rocks.list.every(r => r.pts.length >= 3 && r.x > -250000 && r.x < 450000 && r.z > -130000 && r.z < 510000), 'around Korea');
const hits = rocks.list.filter(r => rocks.at(r.x, r.z)); assert.ok(hits.length > rocks.list.length * .85, 'centres are found through the grid');
assert.equal(rocks.at(0, 0), null); assert.equal(readRocks(new ArrayBuffer(20)), null);

// A reef behind the camera can leave the draw list. A later reef must replace both bounds and pending uploads.
{
  const scene = new T.Scene(), sea = createBoats({ THREE: T, scene, heightAt: () => 0 });
  const previous = globalThis.__game;
  globalThis.__game = { coverAt: () => 3 };
  sea.rocks = { list: [{ x: 0, z: 300, r: 12 }, { x: 0, z: -3000, r: 30 }], inside: () => true };
  const camera = new T.PerspectiveCamera(60, 1, .1, 5000);
  const view = new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix);
  sea.show({ x: 0, z: 0 }, true);
  const mesh = scene.getObjectByName('sea-rocks');
  assert.ok(mesh.frustumCulled && !view.intersectsObject(mesh));
  assert.equal(mesh.count, 4);
  const version = mesh.instanceMatrix.version;
  sea.show({ x: 0, z: -100 }, true);
  assert.equal(mesh.instanceMatrix.version, version);
  sea.show({ x: 0, z: -1500 }, true);
  assert.equal(mesh.visible, false);
  assert.equal(mesh.instanceMatrix.version, version);
  sea.show({ x: 0, z: -2500 }, true);
  assert.ok(mesh.visible && view.intersectsObject(mesh));
  assert.equal(mesh.count, 7);
  assert.deepEqual(mesh.instanceMatrix.updateRanges, [{ start: 0, count: 7 * 16 }]);
  sea.dispose();
  globalThis.__game = previous;
}

/** 바다: z < 0 은 물, z >= 0 은 뭍(부두 높이 1.5). 암초는 (0, -300) 둘레 20 m, 벽은 x > 200 */
function game() {
  const st = { mode: 'walk', pos: new T.Vector3(0, 1.5, 1), yaw: 0, car: { pos: new T.Vector3(500, 1.5, 500), yaw: 0 } }, said = [], gone = new Set();
  const coll = { push: (p, r) => { const d = p.x + r - 200; if (d <= 0) return null; p.x -= d; return { nx: -1, nz: 0 }; }, solids: null };
  const berth = { i: 7, x: 0, z: -5, yaw: Math.PI, tint: [1, 1, 1] };
  globalThis.__game = { coverAt: (x, z) => (z < 0 ? 3 : 0), portBoats: { near: (x, z, r) => { const d = Math.hypot(x - berth.x, z - berth.z); return d < r && !gone.has(7) ? { ...berth, d } : null; }, take: i => gone.add(i), free: i => gone.delete(i) } };
  const h = (x, z) => (z < 0 ? 0 : 1.5);
  const fleet = createFleetManager({ scene: new T.Scene(), st, coll, heightAt: h, surfaceAt: h, clampWorld() {}, onToast: t => said.push(t), onModeChange() {} });
  fleet.sea.rocks = { list: [], at: (x, z) => (Math.hypot(x, z + 300) < 20 ? {} : null), inside: () => false };
  return { st, coll, c: st.car, fleet, said, gone, run(s, keys = [], fps = 30) { for (let i = 0; i < s * fps; i++) { fleet.update(1 / fps, new Set(keys), new T.Vector3()); assert.ok([this.c.speed, this.c.yaw, ...this.c.pos].every(Number.isFinite), 'finite'); } } };
}
const aboard = (x = 0, z = -60, yaw = 0) => { const g = game(); g.fleet.selectVehicle('sedan_c', true); g.fleet.board(false, () => null, () => {}, () => {}); g.st.mode = 'drive'; g.run(.1); Object.assign(g.c, { yaw, hp: 100 }); g.c.pos.set(x, 0, z); return g; };

{ // 타기, 내리기
  const g = game(); g.fleet.selectVehicle('sedan_c', true);
  assert.ok(g.fleet.boatNear()); g.fleet.board(false, () => null, () => {}, () => {}); g.st.mode = 'drive'; g.run(.1);
  assert.ok(g.fleet.isBoat && g.c.vid === BOAT_ID && g.gone.has(7), 'boarded the moored boat, its berth is empty');
  assert.ok(Math.hypot(g.c.pos.x, g.c.pos.z + 5) < 1, 'where it was moored');
  g.fleet.dismount(); g.st.mode = 'walk'; g.run(.1); assert.ok(g.st.pos.z >= 0 && Math.abs(g.st.pos.y - 1.5) < .1, 'steps onto the quay ' + g.st.pos.toArray());
  assert.ok(g.fleet.boatNear().own, 'and back aboard from there'); g.st.pos.set(300, 1.5, 300); assert.equal(g.fleet.boatNear(), null);
  g.fleet.board(false, () => null, () => {}, () => {}); assert.equal(g.fleet.currentId, 'scooter_125', 'calling a car on land brings your own vehicle'); assert.ok(!g.gone.has(7), 'the berth is filled again');
  const sea = aboard(-4000, -4000); sea.fleet.dismount(); assert.ok(sea.st.pos.y > 0 && Math.hypot(sea.st.pos.x + 4000, sea.st.pos.z + 4000) < 6, 'stands on deck out at sea');
}
{ // 속도, 관성, 선회
  const g = aboard(0, -600, -Math.PI / 2 + Math.PI); g.c.pos.set(-4000, 0, -900); g.c.yaw = 0; g.run(25, ['KeyW']); const v = g.c.speed;
  assert.ok(v > BOAT_SPEC.maxSpeed * .85 && v <= BOAT_SPEC.maxSpeed + .1, 'cruise ' + v); g.run(25, ['KeyW', 'ShiftLeft']); assert.ok(g.c.speed > BOAT_SPEC.maxSpeed + 1 && g.c.speed <= BOAT_SPEC.boostSpeed + .1);
  const s = g.c.speed; g.run(2); assert.ok(g.c.speed > s * .45 && g.c.speed < s, 'glides on after the engine is eased'); const y = g.c.yaw; g.run(4, ['KeyW', 'KeyD']); assert.ok(g.c.yaw < y - .3, 'D turns right');
  assert.equal(g.c.hp, 100, 'open water does no harm'); assert.equal(g.c.pos.y, 0);
}
{ // 뭍에 부딪힘: 물 밖으로 나가지 않고 상한다
  const g = aboard(-100, -80, Math.PI); g.run(20, ['KeyW']); assert.ok(g.c.pos.z < -4.5, 'stays afloat ' + g.c.pos.z); assert.ok(g.c.hp < 90 && g.c.hp > 0, 'condition ' + g.c.hp); assert.ok(g.said.some(t => t.includes('뭍에')));
  const hp = g.c.hp; g.run(8, ['KeyS']); assert.ok(g.c.pos.z < -12, 'backs off ' + g.c.pos.z); assert.ok(g.c.hp > hp - 3, 'no damage backing off');
}
{ // 암초와 벽
  const g = aboard(0, -230, 0); g.run(12, ['KeyW']); assert.ok(g.said.some(t => t.includes('암초')) && g.c.hp < 90); for (const r of [0, 5.5]) assert.ok(Math.hypot(g.c.pos.x - Math.sin(g.c.yaw) * r, g.c.pos.z - Math.cos(g.c.yaw) * r + 300) > 19, 'hull off the reef');
  const w = aboard(150, -600, -Math.PI / 2); w.run(12, ['KeyW']); assert.ok(w.c.pos.x < 200 && w.c.hp < 100, 'wall ' + w.c.pos.x);
  const slow = aboard(-100, -8, Math.PI); slow.c.speed = .8; slow.run(3); assert.equal(slow.c.hp, 100, 'a gentle touch at the quay is free');
}
for (const fps of [15, 120]) { const g = aboard(-100, -80, Math.PI); g.run(12, ['KeyW', 'ShiftLeft'], fps); assert.ok(g.c.pos.z < -4.4 && g.c.hp < 90, fps + ' fps'); }
{ // 연료: 시간만큼 쓰고, 떨어지면 엔진이 멈춰 떠 있다
  store.clear(); const g = aboard(-4000, -4000, 0); assert.equal(g.c.tank, BOAT_FUEL.tank); g.run(20, ['KeyW']); const f = g.c.fuel; g.run(60, ['KeyW']); const used = f - g.c.fuel; assert.ok(Math.abs(used - BOAT_FUEL.Lh / 60) < .3, 'litres a minute ' + used);
  g.c.fuel = g.c.tank * .1 + .001; g.run(3, ['KeyW']); assert.equal(g.said.filter(t => t.includes('10 %')).length, 1);
  g.c.fuel = .0001; g.run(1, ['KeyW']); assert.equal(g.c.fuel, 0); g.run(40, ['KeyW']); assert.ok(Math.abs(g.c.speed) < .1, 'drifts to a stop'); assert.equal(g.c.pos.y, 0);
}
{ // 부서지면 가라앉고, 걸어서 부르면 전에 몰던 차가 온다
  const g = aboard(-4000, -4000, 0); g.c.hp = 1; g.c.onHit(9, 0, 1, 40); g.run(.3); assert.ok(g.c.wrecked); g.fleet.dismount(); g.st.mode = 'walk'; g.run(6); assert.ok(g.c.wrecked && !g.fleet.boatNear()); assert.ok(g.c.pos.y < -1.5, 'sinks ' + g.c.pos.y);
}
{ // 바다에서 키를 놓으면 선원이 이어서 몰고, 그동안 배 안을 걸어 다닌다
  const { ChunkCollider } = await import('../src/streamer.js'), { solidsOf } = await import('../public/traffic-ext/moving-solids.js'); store.clear(); const g = aboard(-4000, -4000, 0), coll = new ChunkCollider();
  const real = globalThis.__game; Object.assign(g.coll, { surfaceAt: (...a) => coll.surfaceAt(...a), roadCeilAt: (...a) => coll.roadCeilAt(...a) }); const S = coll.solids = solidsOf(g.coll), P = g.st.pos;
  Object.assign(real, { st: g.st, setMode: m => { if (g.st.mode === 'drive') g.fleet.dismount(); g.st.mode = m; }, toggleCar: () => g.fleet.board(false, () => null, real.setMode, () => {}) });
  g.run(15, ['KeyW']); const v = g.c.speed, sea = g.fleet.sea; assert.ok(g.fleet.leaveHelm() && g.st.mode === 'walk' && sea.crew, 'the crew takes the helm');
  const local = () => { const b = sea.body, dx = P.x - b.x, dz = P.z - b.z; return [dx * b.fz - dz * b.fx, dx * b.fx + dz * b.fz]; };
  const near = (a, b, m) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < .05, m + ' ' + a + ' / ' + b); near(local(), [.42, -2], 'stands beside the helm');
  const z0 = g.c.pos.z; g.run(20); assert.ok(z0 - g.c.pos.z > 120 && g.c.speed > 6 && g.c.speed <= v, 'sails on ' + (z0 - g.c.pos.z)); near(local(), [.42, -2], 'and carries whoever stands on board'); assert.ok(Math.abs(P.y - S.place(sea.body, [.42, .82, -2]).y) < 1e-6, 'feet on the floor');
  assert.ok(g.fleet.boatNear().aboard); const spot = l => sea.body.spots.find(s => s.label.includes(l)); assert.ok(spot('키 잡고') && spot('세워') && !spot('뭍으로'));
  spot('세워').run(); g.run(25); assert.ok(Math.abs(g.c.speed) < .3, 'stops when asked ' + g.c.speed); spot('몰아').run(); g.run(15); assert.ok(g.c.speed > 4, 'and goes again');
  spot('키 잡고').run(); assert.ok(g.st.mode === 'drive' && !sea.crew && g.c.speed > 4, 'takes the helm under way'); g.run(1); assert.equal(sea.body, null);
  g.fleet.dismount(); g.st.mode = 'walk'; g.run(1); assert.ok(sea.crew, 'F out at sea does the same'); P.x += 60; g.run(40); assert.ok(!sea.crew && g.c.speed === 0, 'the boat waits for a passenger who left');
  // 앞에 암초와 뭍: 선원이 비켜 가고 배는 상하지 않는다
  for (const [x, z, yaw] of [[3, -170, 0], [-1500, -160, Math.PI], [-1500, -160, 2.6]]) { const h = aboard(x, z, yaw); Object.assign(h.coll, g.coll, { solids: null }); Object.assign(globalThis.__game, { st: h.st, setMode: m => { h.fleet.dismount(); h.st.mode = m; } }); h.c.speed = 7; h.fleet.leaveHelm(); h.run(90); assert.ok(h.c.hp > 99 && h.fleet.sea.crew, `kept clear from ${x} ${z}: ${h.c.hp}`); }
}
{ // 급유와 정비는 항구에서, 바다에서는 급유선
  const car = o => ({ vid: BOAT_ID, pos: { x: 0, z: 0 }, tank: 600, fuel: 100, hp: 50, agl: 0, speed: 0, ...o }), C = AIR_COST[BOAT_ID];
  const [a, b] = services(car(), Infinity, () => true); assert.deepEqual([a.kind, a.amount, a.won, b.kind, b.won], ['fuel', 500, 500 * C.L, 'fix', 50 * C.fix]);
  assert.equal(services(car(), Infinity, () => false).length, 0); const t = services(car({ fuel: 10 }), Infinity, () => false); assert.equal(t.length, 1); assert.equal(t[0].won, TRUCK + t[0].amount * C.L);
}
console.log('fishing boat: boarding, handling, shore, reefs, walls, fuel, sinking and service OK');
process.exit(0);
