// 비행기, 헬리콥터, A321neo급 여객기, 낙하산, 발사체 형상 파일(public/craft/*.bin, 원본 scripts/lib/craft)과 여객기 비행(fleet-aircraft.js).
// 크기가 제원과 맞는지, 법선과 면 방향이 성한지, 땅을 파고들지 않는지, 여객기가 이륙 속도 전에는 뜨지 않고 그 뒤 떠서 바퀴를 접는지 본다.
// Run: node tests/aircraft-models.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import { loadCraft, byDistance } from '../public/app-ext/craft-pack.js';
import { craft } from '../scripts/lib/craft/aircraft-models.mjs';
import { reduce, stitch } from '../scripts/lib/craft/mesh-reduce.mjs';
import { stamp } from '../scripts/bake-aircraft-models.mjs';

const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url));
globalThis.fetch = async url => new Response(url instanceof URL ? fs.readFileSync(url) : read(url.replace('fleet-core', 'fleet-pack')));
// 받은 색인 메시를 삼각형마다 꼭짓점 3개로 펴서 본다
const flat = (m, v) => { const idx = Array.from(!m.near || v === 'fine' ? m.idx : v === 'far' ? m.idx.subarray(m.near * 3) : m.idx.subarray(0, m.near * 3)), open = a => idx.flatMap(i => [...a.subarray(i * 3, i * 3 + 3)]); return { p: open(m.pos), n: open(m.norm), c: open(m.col) }; };
const load = async (n, v) => { const d = await loadCraft(n), get = async m => flat(v === 'fine' ? await m.fine() : m, v), parts = []; for (const p of d.parts) parts.push({ ...p, mesh: await get(p.mesh) }); return { body: await get(d.body), glass: d.glass && await get(d.glass), parts }; };
const count = d => [d.body, d.glass, ...d.parts.map(p => p.mesh)].reduce((a, m) => a + (m ? m.p.length / 9 : 0), 0);
assert.deepEqual(JSON.parse(fs.readFileSync(new URL('../scripts/lib/craft/baked.json', import.meta.url))), stamp(), 'run node scripts/bake-aircraft-models.mjs');
function check(name, M) {
  assert.ok(M.p.length > 0 && M.p.length % 9 === 0 && M.n.length === M.p.length && M.c.length === M.p.length, name);
  assert.ok(M.p.every(Number.isFinite) && M.c.every(v => v >= 0 && v <= 1), name + ' finite');
  let against = 0;
  for (let i = 0; i < M.p.length; i += 9) {
    const q = k => [M.p[i + k], M.p[i + k + 1], M.p[i + k + 2]], [a, b, c] = [q(0), q(3), q(6)], u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]);
    const g = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    let d = 0;
    for (let k = 0; k < 9; k += 3) { const n = [M.n[i + k], M.n[i + k + 1], M.n[i + k + 2]]; assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-6, name + ' unit normal'); d += n[0] * g[0] + n[1] * g[1] + n[2] * g[2]; }
    if (d < 0) against++;
  }
  assert.equal(against, 0, name + ' winding follows the normals');
}
const bounds = list => { const b = new T.Box3(), v = new T.Vector3(); for (const [M, at = [0, 0, 0]] of list) for (let i = 0; i < M.p.length; i += 3) b.expandByPoint(v.set(M.p[i] + at[0], M.p[i + 1] + at[1], M.p[i + 2] + at[2])); return b; };
const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol, `${m}: ${a.toFixed(2)} vs ${b}`);

const spec = Object.fromEntries(JSON.parse(read('data/world-static.json')).fleetSpecs.map(r => [r[0], r]));
const SIZE = { plane: [spec.plane_4s, 11, .12], heli: [spec.heli, 10.8, .12], airliner: [spec.airliner, 35.8, .1] };
for (const [id, [[, , length, , height], width, tol]] of Object.entries(SIZE)) {
  const d = await load(id);
  assert.ok(count(d) < { plane: 8000, heli: 11500, airliner: 20000 }[id], `${id} triangles ${count(d)}`);
  check(id, d.body); check(id + ' glass', d.glass); d.parts.forEach(p => check(id + ' ' + p.name, p.mesh));
  const b = bounds([[d.body], [d.glass], ...d.parts.map(p => [p.mesh, p.at])]), s = b.getSize(new T.Vector3());
  near(s.z, length, tol, id + ' length'); near(s.x, width, tol, id + ' width'); near(b.max.y, height, tol, id + ' height'); near(b.min.y, 0, .02, id + ' stands on the ground');
}
{ // 1인칭 눈은 조종석 안: 바로 왼쪽에 벽이나 유리가 있고, 앞은 유리로 트여 있고, 왼쪽 좌석 위다
  const { PILOT } = await import('../public/app-ext/fleet-aircraft.js');
  for (const [id, [x, y, z]] of Object.entries(PILOT)) {
    const d = await load(id), solid = m => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(m.p, 3)); return new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide })); };
    const body = solid(d.body), glass = solid(d.glass), hit = (o, ...dir) => new T.Raycaster(new T.Vector3(x, y, z), new T.Vector3(...dir).normalize()).intersectObject(o)[0]?.distance ?? Infinity;
    assert.ok(Math.min(hit(body, 1, 0, 0), hit(glass, 1, 0, 0)) < 1.4, id + ' cabin wall beside the pilot');
    assert.equal(hit(body, 0, 0, 1), Infinity, id + ' clear view ahead'); assert.ok(hit(glass, 0, 0, 1) < 3, id + ' windshield ahead');
    assert.ok(hit(body, 0, -1, -.1) < 1, id + ' seat below the eye');
  }
}
{ // 경찰 헬기는 도색만 다르고 유리와 로터는 같다
  const a = await load('heli'), p = await load('heli-police');
  check('police', p.body); assert.deepEqual(p.glass.p, a.glass.p); assert.deepEqual(p.parts[0].mesh.p, a.parts[0].mesh.p); assert.notDeepEqual(p.body.c.slice(0, 3000), a.body.c.slice(0, 3000));
}
{
  check('parachute', (await load('para')).body);
  const s1 = (await load('stage1')).body, s2 = (await load('stage2')).body; check('stage1', s1); check('stage2', s2);
  near(bounds([[s1]]).min.y, 0, .01, 'nozzle exit'); near(bounds([[s1]]).max.y, 26.8, .1, 'separation plane'); near(bounds([[s2]]).max.y, 37.76, .05, 'fairing tip');
}
{ // 줄이기는 색마다 넓이를 지키고(칠이 번지거나 구멍이 나지 않음) 면을 절반 아래로 줄인다
  const area = M => { const m = {}; for (let i = 0; i < M.p.length; i += 9) { const v = k => new T.Vector3().fromArray(M.p, i + k), a = v(0); const c = M.c.slice(i, i + 3).map(q => q.toFixed(4)).join(); m[c] = (m[c] || 0) + v(3).sub(a).cross(v(6).sub(a)).length() / 2; } return m; };
  const full = craft('plane').body, small = reduce(stitch(full), { eps: .004, line: .002, bend: .12 }), a = area(full), b = area(small);
  assert.ok(small.p.length < full.p.length * .5);
  for (const c in a) assert.ok(Math.abs(b[c] - a[c]) < .02 + a[c] * .01, `painted area ${c}: ${a[c]} -> ${b[c]}`);
}

// 세 버전: 디테일은 일반보다 많고 4만 개 안, 멀리는 일반의 31% 아래. 셋의 크기는 거의 같다
for (const [id, tol] of [['plane', .13], ['heli', .13], ['heli-police', .13], ['airliner', .3], ['para', .3], ['stage1', .2], ['stage2', .2]]) {
  const a = await load(id), b = await load(id, 'far'), f = await load(id, 'fine'), box = d => bounds([[d.body], ...d.parts.map(p => [p.mesh, p.at])]), p = box(a);
  assert.ok(count(b) < count(a) * .31, `${id} far ${count(b)} of ${count(a)}`);
  assert.ok(count(f) > count(a) * 1.4 && count(f) < 40000, `${id} detailed ${count(f)}, standard ${count(a)}`);
  for (const [d, name, t] of [[b, 'far', tol], [f, 'detailed', id === 'para' ? 1 : .1]]) {
    check(`${id} ${name}`, d.body); if (d.glass) check(`${id} ${name} glass`, d.glass); d.parts.forEach(q => q.mesh.p.length ? check(`${id} ${name} ${q.name}`, q.mesh) : assert.ok(name === 'far' && q.name.startsWith('fan')));
    const q = box(d); for (const k of 'xyz') { near(q.min[k], p.min[k], t, `${id} ${name} min ${k}`); near(q.max[k], p.max[k], t, `${id} ${name} max ${k}`); }
  }
}
{ // 거리와 화질에 따라 구간이 바뀐다. 저화질(그림자 끔)은 디테일 파일을 받지 않고, 당겨 보면(좁은 시야각) 더 자세한 쪽을 쓴다
  const got = [], real = globalThis.fetch; globalThis.fetch = url => { got.push(String(url)); return real(url); };
  const { body: d } = await loadCraft('heli'), build = m => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(m.pos, 3)); g.setIndex(new T.BufferAttribute(m.idx, 1)); return g; };
  const m = byDistance(new T.Mesh(build(d)), d, build), twin = byDistance(new T.Mesh(build(d)), d, build), cam = new T.PerspectiveCamera(60, 1, .1, 1000), low = { shadowMap: { enabled: false } }, high = { shadowMap: { enabled: true } };
  const draw = (z, r, o = m) => { cam.position.z = z; cam.updateMatrixWorld(); cam.updateProjectionMatrix(); const g = o.geometry; o.onBeforeRender(r, null, cam); return g.drawRange.start; };
  assert.equal(draw(d.close - 5, low), 0); assert.equal(draw(d.swap - 5, high), 0); assert.equal(draw(d.swap + 5, high), d.near * 3); assert.equal(m.geometry.drawRange.start + m.geometry.drawRange.count, d.idx.length);
  m.onBeforeShadow(high, m, cam); assert.equal(m.geometry.drawRange.start, d.near * 3); cam.fov = 20; assert.equal(draw(d.swap + 5, high), 0); cam.fov = 60;
  assert.equal(got.filter(u => u.includes('-fine')).length, 0, 'no detailed download at low quality or from afar');
  const plain = m.geometry; assert.equal(draw(d.close - 5, high), 0, 'standard while the detailed file loads'); for (let i = 0; i < 50 && !d.full; i++) await new Promise(r => setTimeout(r, 20));
  draw(d.close - 5, high); assert.notEqual(m.geometry, plain); assert.equal(draw(d.close - 5, high), d.idx.length); assert.ok(m.geometry.index.count - d.idx.length > d.near * 3 * 1.4);
  assert.equal(draw(d.close + 5, high), 0); assert.equal(m.geometry.drawRange.count, d.near * 3); assert.equal(draw(d.close - 5, low), 0, 'quality turned down'); assert.equal(draw(d.swap + 5, low), d.near * 3);
  draw(d.close - 5, high, twin); assert.equal(twin.geometry, m.geometry, 'the same model shares one detailed geometry'); assert.equal(got.filter(u => u.includes('-fine')).length, 1); globalThis.fetch = real;
}

// 게임 관리자로 여객기 몰기
globalThis.document = { baseURI: 'file:///', getElementById: () => null, createElement: () => ({ getContext: () => new Proxy({ getTransform: () => ({ e: 0 }), createLinearGradient: () => ({ addColorStop() {} }) }, { get: (o, k) => o[k] || (() => {}) }) }) };
const { createFleetManager, setFleetSpecs, loadFleetPack } = await import('../src/fleet/index.js');
setFleetSpecs(Object.values(spec)); await loadFleetPack('models/fleet-pack.fmb');
const car = { pos: new T.Vector3(), yaw: 0 };
const st = { mode:'drive', pos:new T.Vector3(), car, camYaw:0, camPitch:0 };
let land = () => 0;
const coll = { push: () => null };
const fleet = createFleetManager({ scene: new T.Scene(), st, coll, heightAt: (x, z) => land(x, z), clampWorld: () => {} });
// A failed speculative download in the terminal must not turn the render
// loop into a retry loop. A passenger boarding during cooldown still loads.
{
  const { fetch, performance, setTimeout, clearTimeout } = globalThis;
  const frame = () => fleet.update(1 / 60, new Set(), new T.Vector3());
  const settle = () => new Promise(resolve => setImmediate(resolve));
  let now = 0, requests = 0, cancelled = 0, timeout, signal;
  const timers = new Set();
  st.mode = 'walk';
  coll.airport = { inside: true, pushback: () => false };
  try {
    globalThis.performance = { now: () => now };
    globalThis.setTimeout = (fn, ms, ...args) => {
      if (ms !== 15000) return setTimeout(fn, ms, ...args);
      timers.add(fn);
      return timeout = fn;
    };
    globalThis.clearTimeout = id => { if (!timers.delete(id)) clearTimeout(id); };
    globalThis.fetch = async (url, options) => {
      if (!String(url).endsWith('/airliner.bin')) return fetch(url, options);
      requests++;
      if (requests === 1) return new Response(new ReadableStream({
        cancel() { cancelled++; }
      }), { status: 503 });
      signal = options.signal;
      return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
    };
    frame();
    await settle();
    assert.equal(timers.size, 0);
    assert.equal(cancelled, 1, "release the stalled error body before the next frame");
    for (now = 1; now < 5000; now += 16) { frame(); await settle(); }
    assert.equal(requests, 1);
    coll.airport.inside = false;
    frame();
    assert.equal(requests, 1);
    coll.airport.inside = true;
    frame();
    frame();
    assert.equal(requests, 2);
    assert.equal(timers.size, 1);
    timeout();
    await settle();
    assert.ok(signal.aborted);
    assert.equal(timers.size, 0);
    frame();
    assert.equal(requests, 2);
  } finally {
    Object.assign(globalThis, { fetch, performance, setTimeout, clearTimeout });
    delete coll.airport;
    st.mode = 'drive';
  }
}
fleet.selectVehicle('airliner', true);
assert.ok(fleet.isAircraft && fleet.currentSpec.kind === 'plane');
const run = (s, ...keys) => { for (let i = 0; i < s * 60; i++) { fleet.update(1 / 60, new Set(keys), new T.Vector3()); assert.ok([car.speed, car.yaw, car.pitch, car.roll, ...car.pos].every(Number.isFinite)); } };
for (let i = 0; i < 50 && !fleet.root.getObjectByName('gear'); i++) await new Promise(r => setTimeout(r, 50));
const part = n => fleet.root.getObjectByName(n);
assert.ok(part('gear') && part('fanL') && part('fanR') && part('glass'));
// Use the actual rotated fleet model. The camera must bank with the pilot,
// never with the previous third-person viewing angle.
const camera=new T.PerspectiveCamera(), target=new T.Vector3();
run(.1);
const cockpit=st.airView, skin=part('body').material;
assert.ok(cockpit.pilot && cockpit.inside);
cockpit.apply(camera,target,.1);
assert.ok(!part('body').visible && camera.position.y>4 && camera.position.z<-15);
assert.ok(target.z<camera.position.z);
const straight=target.clone();
st.camYaw+=1.2;
cockpit.apply(camera,target,.1);
assert.ok(target.distanceTo(straight)<1e-6, 'runway alignment keeps the pilot facing forward');
st.camYaw+=.3;st.lastMouse=10;
cockpit.apply(camera,target,.1);
assert.ok(target.distanceTo(straight)>.2, 'drag turns the head');
cockpit.next();
assert.ok(!cockpit.inside && part('body').visible);
cockpit.next();
assert.ok(!part('body').visible);
run(5, 'KeyW', 'Space'); assert.equal(car.pos.y, 0, 'no lift below flying speed'); assert.ok(part('gear').visible && part('fanL').rotation.z !== 0);
run(20, 'KeyW', 'Space'); assert.ok(car.pos.y > 100, 'climbs, y ' + car.pos.y); assert.equal(part('gear').visible, false, 'gear up'); assert.ok(car.speed > 150 && car.speed <= 231.41, 'below cruise speed');
{ const y = car.yaw; run(6, 'KeyW', 'KeyD'); assert.ok(car.yaw < y && car.yaw > y - .5, 'right turn at a bank limited rate'); run(6, 'KeyW'); assert.ok(Math.abs(car.roll) < .02, 'levels out'); }
run(150, 'KeyS', 'ShiftLeft'); assert.equal(car.pos.y, 0, 'lands'); assert.ok(car.speed <= .01 && part('gear').visible, 'stops with the gear down');
// 최대 속도(km/h, 기본과 부스트)는 제원에서 온다. 조종으로 실제로 닿는지 본다
for (const [id, kmh] of [['plane_4s', 300], ['heli', 259], ['airliner', 833]]) {
  fleet.selectVehicle(id, true); Object.assign(car, { speed: 0, pitch: 0, roll: 0, vy: 0 }); car.pos.set(0, 900, 0);
  run(45, 'KeyW'); near(car.speed * 3.6, kmh, 1, id + ' top speed'); run(3, 'KeyW', 'ShiftLeft'); assert.ok(car.speed * 3.6 <= kmh + 1, id + ' has no boost');
}
// Shift 는 하강, Space 는 상승. 손을 떼면 비행기는 고도를 지킨다. 최대 속도에서도 내려갈 수 있어야 한다
for (const id of ['plane_4s', 'heli', 'airliner']) {
  fleet.selectVehicle(id, true); Object.assign(car, { speed: fleet.currentSpec.maxSpeed, pitch: 0, roll: 0, vy: 0 }); car.pos.set(0, 1200, 0);
  run(4, 'KeyW'); near(car.pos.y, 1200, 3, id + ' holds its height'); run(4, 'KeyW', 'ShiftLeft'); assert.ok(car.vy < -8, `${id} descends, ${car.vy}`);
  run(6, 'KeyW'); assert.ok(Math.abs(car.vy) < 3, `${id} levels off, ${car.vy}`); run(4, 'KeyW', 'Space'); assert.ok(car.vy > 8, `${id} climbs, ${car.vy}`);
}
Object.assign(car, { speed: 0, pitch: 0, roll: 0, vy: 0 });
const { readings, flightPanel, PANELS } = await import('../public/app-ext/flight-panel.js');
for (const id of ['plane_4s', 'heli']) {
  fleet.selectVehicle(id, true); car.pos.set(0, 0, 0); run(5, 'KeyW', 'Space'); assert.ok(car.pos.y > 10, id + ' still flies');
  // 계기는 실제 비행 상태를 읽는다: 속도, 고도, 땅까지 높이, 승강 속도, 기울기 방향, 방위
  const kind = id === 'heli' ? 'heli' : 'plane', up = readings(car, kind);
  assert.equal(up.kmh, Math.round(car.speed * 3.6)); assert.equal(up.alt, Math.round(car.pos.y)); near(up.agl, car.pos.y, 1, id + ' height above ground'); assert.ok(up.vs > 0 && up.power > 60, id + ' climbing under power');
  const before = up.hdg; run(1, 'KeyW', 'KeyD'); const right = readings(car, kind), turn = (right.hdg - before + 540) % 360 - 180;
  assert.ok(right.bank > 0 && turn > 0, `${id} right turn banks right, bank ${right.bank}, heading ${turn}`);
  assert.ok(new T.Vector3(1, 0, 0).applyQuaternion(fleet.root.quaternion).y < -.05, id + ' lowers its right side in a right turn');
}
assert.equal(readings({ yaw: -Math.PI / 2, pos: { y: 0 } }, 'plane').hdg, 90, 'east');
{ // 계기판은 메시 하나, 텍스처 한 장. 값이 그대로면 다시 그리지 않는다
  for (const kind of Object.keys(PANELS)) {
    const p = flightPanel(T, kind), c = { pos: { y: 100 }, speed: 50, yaw: 0, agl: 80 }, step = () => { p.userData.update(c, 1); return p.material.map.version; };
    assert.ok(p.isMesh && p.geometry.index.count < 80); const a = step(); assert.equal(step(), a, kind + ' idle panel'); c.speed = 60; assert.ok(step() > a, kind + ' redraws');
  }
}
assert.ok(!st.airView && !cockpit.model.getObjectByName('flight-interior'));
const {flightView}=await import('../public/airports/flight-view.js');
const jet=fleet.model('airliner');
jet.position.set(-46500,450,9100);
jet.rotation.set(-.22,1.2,.45,'YXZ');
const {seatPlan}=await import('../public/airports/seats.js');
const plan=seatPlan(st,'jet1',{at:0},{now:()=>60000});
st.airRide={stage:'climb',route:{duration:200},elapsed:60,spot:{x:.4,z:16},seats:plan};
plan.depart(st.airRide.spot);
const seat=flightView(T,st,jet,false);
const view=()=>{
  seat.apply(camera,target,.1);
  assert.ok(camera.up.distanceTo(new T.Vector3(0,1,0).applyQuaternion(jet.quaternion))<1e-6);
  return jet.worldToLocal(camera.position.clone());
};
assert.ok(plan.net.x>0);
const seated=view(), body=jet.getObjectByName('body'), wings=()=>jet.getObjectByName('outer-parts');
assert.ok(seated.y>4.5 && seat.at==='seat' && seat.seat.cls.id==='economy');
assert.ok(!body.visible && wings().visible && !jet.getObjectByName('glass').visible);
assert.ok(wings().geometry.index.count/3<16000);
seat.step(.1,new Set(['KeyW']));assert.equal(seat.at,'seat','stay seated during the climb');
st.airRide.stage='cruise';
const pace=(s,...keys)=>{for(let i=0;i<s*30;i++)seat.step(1/30,new Set(keys));};
pace(.1,'KeyW');assert.equal(seat.at,'up','moving gets the passenger up');
assert.equal(plan.net.x,0,'walking releases the seat for peers');
pace(40,'KeyW');assert.ok(seat.place.z<0 && seat.place.z>-1.45,'along the aisle to the locked flight deck door, '+seat.place.z);
pace(60,'KeyS');assert.ok(seat.place.z>28.5,'and back to the rear galley, '+seat.place.z);
assert.ok(Math.abs(view().x)<.5);
st.airRide.stage='approach';seat.step(.1,new Set());assert.equal(seat.at,'seat','belted in before the approach');
assert.equal(plan.mine,seat.seat,'approach publishes the belted seat');
st.airRide.stage='cruise';pace(.1,'KeyW');assert.equal(seat.at,'up');
seat.place.x=0;seat.place.z=2.7;
assert.ok(seat.act());assert.equal(seat.at,'seat');assert.equal(seat.seat.cls.id,'first');
seat.next();assert.ok(Math.abs(view().x)>1.2,'lean to the window');
seat.next();assert.ok(!seat.inside && body.visible && body.material===skin && !wings().visible);
assert.equal(seat.act(),false);
seat.next();view();seat.dispose();st.airRide=null;
assert.ok(body.visible && body.material===skin && !jet.getObjectByName('flight-interior') && !wings());
{ // The pilot leaves the controls: the autopilot holds height, heading and speed, and climbs in time for high ground.
  fleet.selectVehicle('airliner',true);Object.assign(car,{speed:220,pitch:0,roll:0,vy:0,yaw:.4});car.pos.set(0,900,0);
  run(.1,'KeyW');const crew=st.airView;crew.apply(camera,target,.1);
  assert.equal(crew.at,'deck');assert.ok(crew.act() && crew.away && car.auto);
  crew.apply(camera,target,.1);
  const y=car.pos.y;run(60,'KeyW');
  near(car.pos.y,y,3,'autopilot height');near(car.yaw,.4,.01,'autopilot heading');near(car.speed,220,3,'autopilot speed');
  assert.ok(crew.away && Math.hypot(crew.place.x,crew.place.z)>.1,'the keys move the pilot');
  // A 1,000 m ridge that begins 8 km ahead is crossed with room to spare.
  const sx=car.pos.x,sz=car.pos.z;let least=Infinity;
  land=(x,z)=>{const d=Math.hypot(x-sx,z-sz);return d<8000?0:Math.min(1000,(d-8000)*.5);};
  for(let i=0;i<60;i++){run(1);least=Math.min(least,car.pos.y-land(car.pos.x,car.pos.z));}
  assert.ok(least>150 && car.pos.y>1200,'clearance over the ridge '+least);
  land=()=>0;
  crew.place.x=0;crew.place.z=2.7;crew.act();
  assert.ok(crew.at==='seat' && crew.away && car.auto);
  crew.act();
  assert.ok(crew.at==='up' && crew.place.z>2 && car.auto,'pilot stands beside the passenger seat');
  crew.place.x=0;crew.place.z=-1.8;crew.act();
  assert.ok(crew.at==='deck' && !crew.away && !car.auto);
  crew.act();car.fuel=0;run(.1);assert.equal(crew.at,'deck','an alarm calls the pilot back');
  car.fuel=100;Object.assign(car,{speed:20,vy:0});car.pos.set(0,0,0);run(.1);
  crew.act();assert.equal(crew.at,'deck','no walking about while rolling');
  car.speed=0;car.agl=0;crew.act();assert.ok(crew.away);run(2,'KeyW');assert.equal(car.speed,0,'parking brake');
}
const police = fleet.model('heli', 'police'), light = fleet.model('plane_4s'); for (let i = 0; i < 50 && !(police.children.length && light.children.length); i++) await new Promise(r => setTimeout(r, 50));
assert.ok(police.getObjectByName('mainRotor') && light.getObjectByName('propeller'));
console.log('aircraft shapes, sizes and airliner flight OK');
