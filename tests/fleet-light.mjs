// 직접 모는 차의 세 형상(public/app-ext/fleet-light.js, public/models/fleet-light): 삼각형 한도, 거리와 화질 전환, 바퀴와 문
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
const dir = new URL(process.argv.includes('--dist') ? '../dist/' : '../public/', import.meta.url), asked = [];
const read = p => fs.readFileSync(new URL(p, dir));
globalThis.fetch = async url => { asked.push(url); return new Response(read(url.replace('fleet-core', 'fleet-pack'))); };
globalThis.document = {
  baseURI: dir.href, getElementById: () => null,
  createElement: () => ({ getContext: () => new Proxy({ getTransform: () => ({ e: 0 }) }, { get: (o, k) => o[k] || (() => {}) }) }),
};
const { createFleetManager, setFleetSpecs, loadFleetPack } = await import('../src/fleet/index.js');
const { lightLevel } = await import('../public/app-ext/fleet-light.js');
const { findWheels } = await import('../public/app-ext/fleet-wheels.js');
setFleetSpecs(JSON.parse(read('data/world-static.json')).fleetSpecs);
await loadFleetPack('models/fleet-pack.fmb');

assert.deepEqual([[6, false], [26, false], [61, false], [6, true], [61, true]].map(([d, low]) => lightLevel(d, low)), [0, 1, 2, 1, 2]);
assert.equal(lightLevel(100, false, 3), 1, 'a telephoto view keeps the better model');

const scene = new T.Scene(), sun = new T.DirectionalLight(), camera = new T.PerspectiveCamera(60);
sun.castShadow = true; scene.add(sun); camera.updateProjectionMatrix(); globalThis.__game = { camera };
const car = { pos: new T.Vector3(), yaw: 0 }, st = { mode: 'drive', pos: new T.Vector3(), car };
const fleet = createFleetManager({ scene, st, coll: { push: () => {} }, heightAt: () => 0, clampWorld: () => {} });
const step = () => fleet.update(1 / 30, new Set(), new T.Vector3()), view = d => camera.position.copy(car.pos).add(new T.Vector3(0, 0, d));
const settle = () => new Promise(r => setTimeout(r, 30));
const tris = root => { let n = 0; root.traverseVisible(o => { if (o.isMesh) n += (o.geometry.index?.count ?? 0) / 3; }); return n; };
const body = () => fleet.root.getObjectByName('body').geometry;
const rolling = id => findWheels(fleet.model(id)).wheels[0].r;
// 보이는 형상에서 바퀴 꼭짓점 하나가 원래 자리에서 돈 각
const shownSpin = f => {
  const found = findWheels(f.model(f.currentId)), w = found.wheels.find(q => q.z < 0), a = found.mesh.geometry.attributes.position, b = body().attributes.position;
  let i = w.i / 3; while (Math.hypot(a.getY(i) - w.r, a.getZ(i) - w.z) < w.r * .5) i++;
  const t = Math.atan2(a.getY(i) - w.r, a.getZ(i) - w.z) - Math.atan2(b.getY(i) - w.r, b.getZ(i) - w.z);
  return Math.atan2(Math.sin(t), Math.cos(t));
};
const LARGE = /^(truck_1t|shuttle|firetruck|swat)$/, files = fs.readdirSync(new URL('models/fleet-light', dir)).map(f => f.slice(0, -4));
let light = 0;
for (const id of fleet.order) {
  if (/^(plane|heli|airliner)/.test(id)) continue;
  const model = fleet.model(id), most = LARGE.test(id) ? 10000 : 5000;
  assert.equal(!!model.userData.light, files.includes(id), id + ' light file');
  if (!model.userData.light) { assert.ok(tris(model) <= most, id + ' needs a standard model'); continue; }
  light++;
  sun.castShadow = true; view(6); car.pos.set(0, 0, 0); car.yaw = car.speed = 0;
  fleet.selectVehicle(id, true);
  const before = asked.length; step(); await settle();
  assert.equal(asked.length, before, id + ' downloads nothing while the detailed model is shown');
  const near = tris(fleet.root), size = new T.Box3().setFromObject(fleet.root).getSize(new T.Vector3());
  // 저화질에서 운전: 일반
  sun.castShadow = false; step(); await settle(); step();
  assert.match(asked.at(-1), new RegExp(`fleet-light/${id}\\.fmb$`));
  const std = tris(fleet.root);
  assert.ok(std <= most && std < near, `${id} standard ${std}`);
  // 바퀴: 앞으로 가면 돌고 몸체의 다른 꼭짓점은 그대로다
  const still = body().attributes.position.array.slice();
  car.speed = 8; step();
  const p = body().attributes.position.array; let moved = 0;
  for (let i = 0; i < p.length; i += 3) if (Math.hypot(p[i] - still[i], p[i + 1] - still[i + 1], p[i + 2] - still[i + 2]) > 1e-5) moved++;
  assert.ok(moved > 100 && moved < p.length / 3 * .7, `${id} standard wheels move ${moved}`);
  // 바퀴 각도는 형상이 바뀌어도 이어지고, 보이는 바퀴와 맞는다
  const turned = Math.atan2(Math.sin(8 / 30 / rolling(id)), Math.cos(8 / 30 / rolling(id)));
  assert.ok(Math.abs(fleet.wheelSpin - turned) < .02 && fleet.wheelSpin > .1, `${id} spin ${fleet.wheelSpin} ${turned}`);
  // 멀리: 한 덩어리, 크기는 같다
  view(200); step();
  car.speed = 8; step(); assert.ok(Math.abs(fleet.wheelSpin - turned) > .1, id + ' keeps turning when far');
  const far = tris(fleet.root), size2 = new T.Box3().setFromObject(fleet.root).getSize(new T.Vector3());
  assert.ok(far <= most * .3 * 1.08, `${id} far ${far}`); // 픽업은 1,596개
  assert.ok(size.distanceTo(size2) < .2, `${id} keeps its size`);
  // 다시 중화질에서 가까이: 디테일
  sun.castShadow = true; view(6); step();
  assert.equal(tris(fleet.root), near, id + ' returns to the detailed model');
  car.speed = 0; for (let i = 0; i < 60; i++) step(); // 스프링이 가라앉은 뒤에 잰다
  assert.ok(Math.abs(shownSpin(fleet) - Math.atan2(Math.sin(fleet.wheelSpin), Math.cos(fleet.wheelSpin))) < .01, `${id} detailed wheels catch up`);
}
assert.ok(light >= 14);
// 파일을 받지 못하면 디테일 형상을 계속 쓴다
const get = globalThis.fetch; globalThis.fetch = async () => new Response('', { status: 503 });
fleet.selectVehicle('sedan_c', true); view(200); step(); await settle(); step();
assert.ok(tris(fleet.root) > 9000);
globalThis.fetch = get;
console.log(`[PASS] ${light} drivable vehicles switch between detailed, standard and far models`);

// 근무용 수거차만 별도로 받아 탑차와 같은 운전 기능, 거리별 형상을 유지한다.
const sanitation = 'models/sanitation.fmb';
assert.ok(!asked.includes(sanitation));
await fleet.prepareSanitation();
await fleet.prepareSanitation();
assert.equal(asked.filter(url => url === sanitation).length, 1);
sun.castShadow = true; view(6); car.speed = 0;
fleet.selectVehicle('truck_1t', true, 'sanitation'); step();
const truck = fleet.root.children.find(o => o.userData.sanitation);
assert.ok(truck.getObjectByName('windscreen').material.transparent);
assert.ok(truck.getObjectByName('door-0'));
const detailed = tris(truck);
sun.castShadow = false; step(); await settle(); step();
const standard = tris(truck);
assert.ok(standard < detailed && standard <= 10000);
const still = body().attributes.position.array.slice();
car.speed = 8; step();
assert.notDeepEqual(body().attributes.position.array, still);
view(90); step();
assert.ok(tris(truck) > 0 && tris(truck) <= 3000);
const parkedTruck = fleet.remember();
fleet.selectVehicle('truck_1t', true);
assert.ok(!fleet.isSanitationTruck);
fleet.recall(parkedTruck);
assert.ok(fleet.isSanitationTruck);
console.log('[PASS] sanitation truck loads on duty with glass, doors, rolling wheels and three levels');
