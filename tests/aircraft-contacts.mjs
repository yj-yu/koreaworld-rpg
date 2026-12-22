// 비행기, 헬기, 여객기의 충돌(public/app-ext/fleet-contacts.js): 부딪히는 자리가 형상과 맞는지, 어떤 속도와 프레임에서도 벽을 뚫지 않는지,
// 날개가 걸리면 도는지, 세게 부딪히면 부서지고 살살 대거나 내려앉으면 멀쩡한지, 지붕과 배에 내리는지, 하늘에 두고 내린 기체가 떨어지는지 본다.
// Run: node tests/aircraft-contacts.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import { loadCraft } from '../public/app-ext/craft-pack.js';
import { HULLS, UNDER, createContacts } from '../public/app-ext/fleet-contacts.js';
import { createImpacts } from '../public/traffic-ext/impacts.js';
import { SHAPES, solidsOf } from '../public/traffic-ext/moving-solids.js';

const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url));
globalThis.fetch = async url => new Response(url instanceof URL ? fs.readFileSync(url) : read(url.replace('fleet-core', 'fleet-pack')));
globalThis.document = { baseURI: 'file:///', getElementById: () => null, createElement: () => ({ getContext: () => new Proxy({ getTransform: () => ({ e: 0 }) }, { get: (o, k) => o[k] || (() => {}) }) }) };
const { ChunkCollider } = await import('../src/streamer.js');
const { createFleetManager, setFleetSpecs, loadFleetPack, FleetSpecs } = await import('../src/fleet/index.js');
setFleetSpecs(JSON.parse(read('data/world-static.json')).fleetSpecs); await loadFleetPack('models/fleet-pack.fmb');

for (const [id, file] of [['plane_4s', 'plane'], ['heli', 'heli'], ['airliner', 'airliner']]) {
  const d = await loadCraft(file), P = [];
  for (const [m, at] of [[d.body, [0, 0, 0]], ...d.parts.map(p => [p.mesh, p.at])]) for (let i = 0; i < m.pos.length; i += 3) P.push([0, 1, 2].map(k => m.pos[i + k] + at[k]));
  // 로터는 도는 원판이므로 어느 방향이든 날개 길이만큼 닿는다
  if (id === 'heli') { const R = 5.4; for (let a = 0; a < 6.28; a += .1) P.push([R * Math.sin(a), 3.25, R * Math.cos(a)]); }
  for (const [x, y, z, r] of HULLS[id].points) assert.ok(P.some(p => Math.hypot(p[0] - x, p[2] - z) < r + .5 && Math.abs(p[1] - y) < 1.7), `${id}: nothing at ${[x, y, z]}`);
  for (const k of [0, 2]) for (const s of [-1, 1]) {
    const mesh = Math.max(...P.map(p => p[k] * s)), hull = Math.max(...HULLS[id].points.map(p => p[k] * s + p[3]));
    assert.ok(Math.abs(mesh - hull) < 1.1, `${id} reach ${k} ${s}: ${mesh.toFixed(2)} vs ${hull.toFixed(2)}`);
  }
  assert.ok(FleetSpecs[id].body < 5);
  for (const [x, y, z] of [...UNDER[id].wheels, ...UNDER[id].low]) assert.ok(P.some(p => Math.hypot(p[0] - x, p[2] - z) < 1.3 && Math.abs(p[1] - y) < .75), `${id}: nothing under ${[x, y, z]}`);
}

const wall = (x0, x1, z0, z1, top) => ({ x0, x1, z0, z1, top, pts: [x0, z0, x1, z0, x1, z1, x0, z1] });
const world = (...walls) => { const c = new ChunkCollider(); const by = new Map(); for (const w of walls) { const k = Math.floor((w.x0 + w.x1) / 1000) + ',' + Math.floor((w.z0 + w.z1) / 1000); by.set(k, [...(by.get(k) || []), w]); } for (const [k, l] of by) c.setChunk(k, l); return c; };
function game(coll, id, ground = () => 0) {
  const st = { mode: 'drive', pos: new T.Vector3(), yaw: 0, car: { pos: new T.Vector3(), yaw: 0 } }, said = [];
  const surface = (x, z, y = Infinity) => Math.max(ground(x, z), coll.solids?.top(x, z, y + 1.8) ?? -Infinity);
  const fleet = createFleetManager({ scene: new T.Scene(), st, coll, heightAt: ground, surfaceAt: surface, clampWorld() {}, onToast: t => said.push(t), onModeChange: m => { if (m === 'wreck') { fleet.dismount(); st.mode = 'walk'; } } });
  fleet.selectVehicle(id, true);
  const run = (s, keys = [], fps = 60) => { for (let i = 0; i < s * fps; i++) { fleet.update(1 / fps, new Set(keys), new T.Vector3()); assert.ok([car.speed, car.yaw, car.vy, car.pitch, car.roll, ...car.pos].every(Number.isFinite), 'finite'); } };
  const car = st.car; return { st, car, fleet, run, said };
}

// 정면 충돌: 어느 프레임에서도 벽 앞에서 멈추고 터진다
for (const id of Object.keys(HULLS)) for (const fps of [15, 30, 60, 144]) {
  const g = game(world(wall(150, 350, 98, 100, 200)), id), nose = Math.max(...HULLS[id].points.map(p => p[2] + p[3]));
  g.car.pos.set(250, 40, 100 + nose + 60); g.car.speed = 85; g.car.hp = 100;
  let low = 1e9; for (let i = 0; i < 2 * fps; i++) { g.run(1 / fps, g.st.mode === 'drive' ? ['KeyW'] : [], fps); if (g.st.mode === 'drive') low = Math.min(low, g.car.pos.z); }
  assert.ok(low > 100 + nose - 1.6, `${id} ${fps} fps stops at the wall, ${low - 100 - nose}`);
  assert.ok(g.car.wrecked && g.st.mode === 'walk' && g.st.pos.y > 5, `${id} is destroyed and the pilot bails out`);
  g.run(8); assert.ok(g.car.pos.y < .01 && g.car.vy === 0, `${id} wreck falls to the ground, ${g.car.pos.y}`);
}
// 날개 끝만 걸리면 그쪽으로 돌고 옆으로 밀린다
for (const side of [1, -1]) {
  const g = game(world(wall(...(side > 0 ? [254, 280] : [220, 246]), 80, 100, 200)), 'plane_4s');
  g.car.pos.set(250, 30, 150); g.car.speed = 40; g.run(1.4);
  assert.ok(g.car.hp < 100, 'wing strike costs condition'); assert.ok(-side * g.car.yaw > .1, `turns into the wall, yaw ${g.car.yaw}`);
}
{ // 살살 대면 멀쩡하고, 건물이 없는 곳에서는 아무 일도 없다
  const g = game(world(wall(150, 350, 80, 100, 200)), 'heli'); g.car.pos.set(250, 20, 109); g.car.speed = 2; g.run(3, []); assert.equal(g.car.hp, 100);
  const h = game(world(), 'airliner'); h.car.pos.set(250, 500, 250); h.car.speed = 120; h.run(3, ['KeyW']); assert.equal(h.car.hp, 100); assert.equal(h.said.length, 0);
}
{ // 헬기는 Shift 로 내리면 사뿐히 앉는다. 지붕에도 앉고 내려서 지붕에 선다
  const g = game(world(), 'heli'); g.car.pos.set(250, 60, 250); g.run(15, ['ShiftLeft']); assert.equal(g.car.pos.y, 0); assert.equal(g.car.hp, 100);
  const r = game(world(wall(200, 300, 200, 300, 30)), 'heli'); r.car.pos.set(250, 60, 250); r.run(15, ['ShiftLeft']); assert.ok(Math.abs(r.car.pos.y - 30) < 1e-6, 'on the roof ' + r.car.pos.y);
  assert.equal(r.car.pos.x, 250); assert.equal(r.car.hp, 100); assert.equal(r.fleet.dismount(), false); assert.ok(Math.abs(r.st.pos.y - 30) < 1e-6, 'steps out onto the roof');
}
{ // 비행기: 평소 하강으로 내려앉으면 멀쩡하고, 산비탈에 빠르게 들이받으면 부서진다
  const g = game(world(), 'plane_4s'); g.car.pos.set(250, 20, 250); g.car.speed = 32; g.run(14, []); assert.equal(g.car.pos.y, 0); assert.equal(g.car.hp, 100);
  for (const [slope, left] of [[.7, 75], [2, 0]]) { const m = game(world(), 'plane_4s', (x, z) => Math.max(0, -z) * slope); m.car.pos.set(250, 30, 100); m.car.speed = 80; m.run(4, ['KeyW']); assert.ok(m.car.hp <= left, `mountain ${slope} ${m.car.hp}`); }
}
{ // 바퀴가 아닌 곳이 땅에 닿으면 부딪힌 것이다: 날개 끝, 기수, 꼬리, 로터
  const low = (id, set, keys = [], s = .5) => { const g = game(world(), id); g.car.pos.set(250, 0, 400); Object.assign(g.car, { agl: 1, airT: 1 }, set); g.car.pos.y = set.y; g.run(s, keys); return g.car; };
  for (const id of ['plane_4s', 'airliner']) for (const roll of [.5, -.5]) {
    const c = low(id, { y: id === 'airliner' ? 3.5 : .5, speed: id === 'airliner' ? 70 : 24, roll, vy: -4 });
    assert.ok(c.hp < 85, `${id} wing tip ${roll} costs condition, ${c.hp}`); assert.ok(c.yaw * roll < 0, `${id} turns towards the dragging wing ${c.yaw}`);
  }
  assert.ok(low('plane_4s', { y: 1.5, speed: 60, pitch: -.5, vy: -8 }).hp < 70, 'nose first');
  assert.ok(low('plane_4s', { y: .5, speed: 30, pitch: .6, vy: -2 }, ['Space']).hp < 100, 'tail strike');
  assert.ok(low('heli', { y: 1, speed: 60, vy: -5 }, ['KeyW', 'ShiftLeft'], 1.5).hp < 70, 'a helicopter does not land at 200 km/h');
  assert.equal(low('plane_4s', { y: 1, speed: 28, vy: -2 }, [], 3).hp, 100, 'a level landing is fine');
  // 달려서 뜨기: 기수를 끝까지 당겨도 멀쩡하다. 비탈길을 달려도 배가 긁히지 않는다
  for (const id of ['plane_4s', 'airliner']) { const g = game(world(), id); g.car.pos.set(250, 0, 0); g.run(id === 'airliner' ? 14 : 5, ['KeyW', 'Space']); assert.ok(g.car.pos.y > 10, id + ' takes off ' + g.car.pos.y); assert.equal(g.car.hp, 100, id + ' take-off'); }
  for (const id of Object.keys(HULLS)) { const g = game(world(), id, (x, z) => (400 - z) * .06 + (x - 250) * .05); g.car.pos.set(250, 0, 400); g.run(.1); g.car.speed = 8; g.run(2); assert.equal(g.car.hp, 100, id + ' taxies on a slope'); }
}
{ // 기수를 숙이면 빠르게 날 때도 땅으로 내려가 부딪힌다
  const g = game(world(), 'plane_4s'); g.car.pos.set(250, 60, 400); g.car.speed = 70; g.run(8, ['KeyW', 'ShiftLeft']); assert.ok(g.car.hp < 40, 'a dive ends in the ground ' + g.car.hp);
}
{ // 좁은 길에 불러 날개가 벽과 겹쳐도 갇히지 않고 빠져나간다
  const g = game(world(wall(230, 246, 200, 300, 40), wall(254, 270, 200, 300, 40)), 'plane_4s'); g.car.pos.set(250, 0, 260); g.run(4, ['KeyW']);
  assert.ok(g.car.pos.z < 200 && g.car.hp === 100, `leaves the alley, z ${g.car.pos.z}`);
}
{ // 배: 옆에서는 부딪히고, 갑판 위에는 내려앉는다
  const coll = world(), S = solidsOf(coll), b = S.add(SHAPES.coastalFerry); S.move(b, 250, 0, 250, 0, 1);
  const g = game(coll, 'heli'); g.car.pos.set(250, 1, 300); g.car.speed = 40; g.run(1.2, ['KeyW']); assert.ok(g.car.pos.z > 272 && g.car.hp < 100, 'hits the bow ' + g.car.pos.z);
  const d = game(coll, 'heli'); d.car.pos.set(250, 40, 250); d.run(12, ['ShiftLeft']); assert.ok(Math.abs(d.car.pos.y - 8.33) < 1e-6, 'lands on the sun deck ' + d.car.pos.y); assert.equal(d.car.hp, 100);
}
{ // 하늘에서 내리면 기체는 앞으로 가며 떨어져 부서진다
  const g = game(world(), 'plane_4s'); g.car.pos.set(250, 120, 250); g.car.speed = 60; assert.equal(g.fleet.dismount(), true); g.st.mode = 'walk'; g.run(9);
  assert.ok(g.car.pos.y < .01 && g.car.pos.z < 100 && g.car.wrecked, 'falls ahead and burns');
}
{ // 거리의 차: 동체에 부딪히면 밀려나고, 날개 밑이나 하늘에서는 닿지 않는다
  const parked = x => ({ parked: true, active: true, model: 'sedan_c', len: 4.6, wid: 1.85, motion: Object.assign(new Float64Array(14), { 4: x, 6: -8, 8: 1 }) });
  const hit = (x, agl) => { const ag = parked(x), I = createImpacts({ specs: FleetSpecs, nearby: (a, b, r, f) => f({ kind: 0, ref: ag }), place() {}, surface: () => 0, blocked: () => false, report() {}, lanePose() {} });
    const car = { id: 'airliner', pos: new T.Vector3(0, agl, 14), yaw: 0, speed: 30, agl, onHit() { car.struck = 1; } }; I.update(car, 1 / 60); return car.struck ? ag.skid.vz < -5 : false; };
  assert.equal(hit(0, 0), true); assert.equal(hit(12, 0), false); assert.equal(hit(0, 40), false);
}
{ // 프레임당 시간: 건물 사이를 나는 여객기도 0.3 ms 안쪽
  const coll = world(...Array.from({ length: 400 }, (_, i) => wall(20 * (i % 20), 20 * (i % 20) + 12, 20 * (i / 20 | 0), 20 * (i / 20 | 0) + 12, 5))), C = createContacts(coll), c = { pos: new T.Vector3(250, 20, 480), yaw: 0, speed: 180, pitch: 0 };
  C.move(c, 'airliner', 1 / 60, 0, 0); const t = performance.now(); for (let i = 0; i < 120; i++) { c.pos.z = 480 - i; C.move(c, 'airliner', 1 / 60, 0, 0); } console.log('contacts ms per frame', ((performance.now() - t) / 120).toFixed(3));
}
console.log('aircraft contacts: walls, wings, landings, roofs, boats, traffic and wrecks OK');
process.exit(0);
