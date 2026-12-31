// 손으로 모는 차의 느낌(public/app-ext/fleet-drive.js): 가속, 제동, 회전, 옆 브레이크, 눈길, 모서리 충돌, 스프링, 변속.
// 실제 게임의 차 관리자(createFleetManager)를 글쇠로 몰아 잰다. node tests/drive-feel.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import { createDrive, tune, TUNE, DRY } from '../public/app-ext/fleet-drive.js';
import { CAP, LIFE, createTyreMarks, treadAt } from '../public/app-ext/tyre-marks.js';
import { createDriveView } from '../public/app-ext/drive-view.js';
globalThis.document = { getElementById: () => null, createElement: () => ({ getContext: () => new Proxy({}, { get: (o, k) => o[k] || (() => {}) }) }) };
globalThis.fetch = async url => new Response(fs.readFileSync('public/' + url.replace('fleet-core', 'fleet-pack')));
const { createFleetManager, setFleetSpecs, loadFleetPack } = await import('../src/fleet/index.js');
const specs = setFleetSpecs(JSON.parse(fs.readFileSync('public/data/world-static.json')).fleetSpecs);
await loadFleetPack('models/fleet-pack.fmb');
for (const s of Object.values(specs)) if (['car', 'bus', 'moto'].includes(s.kind)) assert.ok(TUNE[s.id], 'values for ' + s.id);

function road({ push = () => null, height = () => 0, id = 'sedan_c', hz = 60 } = {}) {
  const car = { pos: new T.Vector3(), yaw: 0, fuel: 40 }, v = new T.Vector3(), st = { mode: 'drive', pos: new T.Vector3(), car };
  const fleet = createFleetManager({ scene: new T.Scene(), st, coll: { push }, heightAt: height, clampWorld: () => {} });
  fleet.selectVehicle(id, true);
  const run = (s, keys = [], until) => { const k = new Set(keys); for (let i = 0; i < s * hz; i++) { fleet.update(1 / hz, k, v); if (until?.(i / hz)) return (i + 1) / hz; } return s; };
  return { car, st, fleet, run, v };
}
const KMH = 1 / 3.6, off = [];
const only = (o, f) => { const R = road(o); f(R); R.fleet.dispose(); };

// 1) 시속 100 km까지: 차급마다 실제와 비슷한 시간(초)
const TO100 = { sedan_c: [8.5, 12], sedan_l: [5.5, 8], sedan_mid: [8.5, 12], kcar_box: [12, 18], truck_1t: [11, 17], suv_ev: [4.3, 6.2], roadster: [2.2, 3.6], scooter_125: [16, 60] };
for (const [id, [a, b]] of Object.entries(TO100)) only({ id }, ({ car, run }) => {
  const t = run(60, ['KeyW'], () => car.speed > 100 * KMH); off.push(id + ' ' + t.toFixed(1)); assert.ok(t >= a && t <= b, `${id} 0 to 100 km/h in ${t.toFixed(1)} s`);
});
only({ id: 'shuttle' }, ({ car, run }) => { const t = run(30, ['KeyW'], () => car.speed > 50 * KMH); assert.ok(t > 5 && t < 13, 'bus to 50 km/h ' + t); });
// 화면 속도가 달라도 같은 차: 5초 가속, 2초 회전
{ const at = [30, 60, 120].map(hz => { let r; only({ hz }, ({ car, run }) => { run(5, ['KeyW']); run(2, ['KeyW', 'KeyA']); r = [car.pos.x, car.pos.z, car.yaw]; }); return r; });
  for (const r of at) assert.ok(Math.hypot(r[0] - at[2][0], r[1] - at[2][1]) < 2.5 && Math.abs(r[2] - at[2][2]) < .08, 'same path at every frame rate ' + JSON.stringify(at)); }

// 2) 제동: 시속 100 km 마른 길 약 40 m(준중형 세단 계측 40.28 m), 언 길은 몇 배
for (const [icy, a, b] of [[false, 37, 43], [true, 170, 330]]) only({}, ({ car, run }) => {
  globalThis.__game = { weather: { mode: 'clear', icy } }; car.speed = 100 * KMH; run(60, ['KeyS'], () => car.speed < .3); const d = Math.hypot(car.pos.x, car.pos.z); delete globalThis.__game;
  assert.ok(d > a && d < b, `stops from 100 km/h in ${d.toFixed(1)} m`);
});
assert.ok(Math.abs(27.7778 ** 2 / 2 / DRY - 40.28) < .1);
// 세운 뒤 브레이크를 더 밟고 있으면 뒤로 간다. 비탈에 세워도 흘러내리지 않는다
only({}, ({ car, run }) => { car.speed = 6; run(3, ['KeyS']); assert.ok(car.speed < -1, 'reverse ' + car.speed); run(1, ['KeyW']); assert.ok(car.speed > -.5); });
only({ height: (x, z) => z * .08 }, ({ car, run }) => { run(2.5, ['KeyS']); assert.ok(car.speed < -2); run(4, ['KeyW']); assert.ok(car.speed > 7, 'drives off again after reversing up a slope ' + car.speed); });
only({ height: (x, z) => -z * .12 }, ({ car, run }) => { run(3); assert.ok(Math.hypot(car.pos.x, car.pos.z) < .05, 'holds on a slope'); });

// 3) 회전: 붙잡는 힘을 넘지 않고, 놓으면 곧게 돌아온다. 키를 누르고 있기만 해서는 돌아 버리지 않는다
for (const id of ['sedan_c', 'sedan_l', 'roadster', 'truck_1t', 'shuttle', 'firetruck']) for (const speed of [8, 14, 22, 32]) only({ id }, ({ car, run, fleet }) => {
  car.speed = Math.min(speed, specs[id].maxSpeed); let g = 0, side = 0;
  run(2.5, ['KeyW', 'KeyA'], () => { g = Math.max(g, Math.abs(fleet.motion.ay) / 9.81); side = Math.max(side, car.slip * .58); });
  assert.ok(car.yaw > .3 && g < 1.12, `${id} ${speed} ${g}`); assert.ok(side < .3, `${id} at ${speed} m/s keeps its tail in line ${side}`);
  run(1.5); assert.ok(Math.abs(fleet.motion.r) < .06 && Math.abs(car.steer) < .02, id + ' straightens');
});
// 옆 브레이크: 뒤가 돌아 나가고, 놓으면 다시 잡는다
only({}, ({ car, run, fleet }) => { car.speed = 16; run(1, ['KeyA', 'Space']); assert.ok(car.yaw > .9 && car.slip > .3 && fleet.motion.slide > .5, 'handbrake turn ' + car.yaw); run(2, ['KeyW']); assert.ok(Math.abs(fleet.motion.r) < .1 && car.slip < .1); });

// 4) 차체: 밟으면 앞이 들리고, 세우면 숙이고, 왼쪽으로 돌면 오른쪽으로 기운다. 바퀴는 땅에 남는다
only({}, ({ car, run, fleet }) => {
  run(.6, ['KeyW']); assert.ok(car.pitch > .004, 'squat ' + car.pitch); run(4, ['KeyW']); run(.5, ['KeyS']); assert.ok(car.pitch < -.012, 'dive ' + car.pitch);
  car.speed = 15; run(1, ['KeyW', 'KeyA']); assert.ok(car.roll < -.03, 'leans outward ' + car.roll);
  const m = fleet.root.getObjectByName('body'), p = m.geometry.attributes.position, q = new T.Vector3(); fleet.root.updateMatrixWorld(true); let low = [9, 9, 9, 9];
  for (let i = 0; i < p.count; i++) if (p.getY(i) < .15) { const k = (p.getX(i) > 0) + 2 * (p.getZ(i) > 0); q.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); low[k] = Math.min(low[k], q.y); }
  for (const y of low) assert.ok(Math.abs(y - .09) < .035, 'tyres stay on the road ' + low.map(v => v.toFixed(3)));
});
// 턱: 보도 턱 15 cm를 넘으면 차체가 출렁이고 가라앉는다
only({ height: (x, z) => (z < -20 ? .15 : 0) }, ({ car, run }) => { car.speed = 9; let z = 0; run(3, [], () => { z = Math.max(z, Math.abs(car.heave)); }); assert.ok(z > .008 && z < .1, 'kerb ' + z); car.speed = 0; run(4); assert.ok(Math.abs(car.heave) < .002); });
// 고갯마루: 빠르면 바퀴가 뜨고 느리면 붙어 간다
for (const [speed, fly] of [[8, false], [30, true]]) only({ height: (x, z) => (z > -60 ? 0 : z > -90 ? (-z - 60) * .16 : Math.max(0, 4.8 - (-z - 90) * .16)) }, ({ car, run }) => {
  car.pos.z = -50; car.speed = speed; let gap = 0; run(9, ['KeyW'], () => { const h = car.pos.z > -60 ? 0 : car.pos.z > -90 ? (-car.pos.z - 60) * .16 : Math.max(0, 4.8 - (-car.pos.z - 90) * .16); gap = Math.max(gap, car.pos.y - h); if (speed === 8) car.speed = 8; });
  assert.ok(fly ? gap > .6 && gap < 6 : gap < .5, `crest at ${speed}: ${gap.toFixed(2)}`);
});

// 5) 벽: 앞범퍼에서 멈추고, 모서리로 박으면 돌아간다. 옆으로는 차 폭만큼 붙을 수 있다
const wall = (nx, nz, d) => (p, r) => { const s = p.x * nx + p.z * nz + d; if (s >= r) return null; p.x += nx * (r - s); p.z += nz * (r - s); return { nx, nz, b: null }; };
only({ push: wall(0, 1, 30) }, ({ car, run }) => { car.speed = 12; run(3, ['KeyW']); assert.ok(Math.abs(car.pos.z + 30 - specs.sedan_c.length / 2) < .15, 'front bumper at the wall ' + car.pos.z); assert.ok(car.hp < 100); });
only({ push: wall(-1, 0, 3) }, ({ car, run }) => { car.yaw = -.5; car.speed = 14; run(1.2); assert.ok(car.yaw > -.42, 'a glancing hit turns the car along the wall ' + car.yaw); assert.ok(Math.abs(car.speed) > 4); });
only({ push: wall(-1, 0, 1.2) }, ({ car, run }) => { run(2, ['KeyW']); assert.ok(Math.abs(car.pos.x) < .02, 'drives beside a wall'); });

// 6) 변속: 회전수가 올랐다가 단이 오르면 떨어지고, 전기차는 단이 없다
only({}, ({ run, fleet }) => { const gears = new Set(); let drop = 0, last = 0; run(12, ['KeyW'], () => { const m = fleet.motion; gears.add(m.gear); if (last - m.rpm > .02) drop++; last = m.rpm; }); assert.ok(gears.size >= 3 && drop > 3, 'gears ' + [...gears]); });
only({ id: 'suv_ev' }, ({ run, fleet }) => { run(8, ['KeyW'], () => { assert.equal(fleet.motion.gear, 1); }); });
// 스쿠터: 도는 쪽으로 눕고, 누운 각도는 도는 힘과 맞는다
only({ id: 'scooter_125' }, ({ car, run }) => { car.speed = 12; const y0 = car.yaw; run(1, ['KeyW', 'KeyA']); const y1 = car.yaw; run(1 / 60, ['KeyW', 'KeyA']); const want = Math.atan2(car.speed * (car.yaw - y1) * 60, 9.81); assert.ok(y1 > y0 && car.roll > .3 && Math.abs(car.roll - want) < .08, `lean ${car.roll} ${want}`); });

// 버스 계측(시속 50 km, 마른 길): 급제동 평균 7.96 m/s², 출발 평균 2.03 m/s². 끝까지 꺾으면 바깥 앞 모서리가 13 m 안에서 돈다
only({ id: 'shuttle' }, ({ car, run }) => { car.speed = 50 * KMH; const t = run(9, ['KeyS'], () => car.speed < .3); assert.ok(Math.abs(50 * KMH / t - 7.4) < 1, 'bus brakes ' + 50 * KMH / t); });
only({ id: 'shuttle' }, ({ car, run, fleet }) => { car.speed = 3; run(3, ['KeyA']); run(1, ['KeyA', 'KeyW']); const R = car.speed / fleet.motion.r, out = Math.hypot(R + 1.25, 6.5); assert.ok(out < 14 && out > 9, 'bus turning radius ' + out); });
only({ id: 'scooter_125' }, ({ car, run }) => { const t = run(30, ['KeyW'], () => car.speed > 60 * KMH); assert.ok(t > 5.5 && t < 9, 'scooter to 60 km/h ' + t); car.pos.set(0, 0, 0); car.speed = 60 * KMH; run(9, ['KeyS'], () => car.speed < .3); const d = car.pos.length(); assert.ok(d > 16 && d < 23, 'scooter stops in ' + d); run(1); assert.ok(Math.abs(car.roll) < .02, 'stands up ' + car.roll); });

// 7) 자동 주행: 바라는 가속도를 엔진과 타이어가 낼 수 있는 만큼만 내고, 명령한 반경으로 돌고, 핸들을 잡으면 이어서 손으로 몬다
only({}, ({ car, run, fleet }) => {
  car.ai = { st: 0, a: 1, b: 0 }; run(1); assert.ok(car.speed > 3 && car.speed < 7, 'autopilot full throttle ' + car.speed);
  car.speed = 8; car.ai = { st: 0, a: .1, b: 0 }; run(.5); const v = car.speed; run(1); assert.ok(Math.abs(car.speed - v - 1) < .15, 'asked for 1 m/s2, got ' + (car.speed - v));
  car.ai = { st: 0, a: 0, b: .1 }; run(4); assert.ok(car.speed === 0 && car.pos.length() < 40, 'autopilot stops ' + car.speed);
  car.speed = 6; car.ai = { st: .2, a: .001, b: 0 }; run(1.5); const want = .2 / (4.71 * .85) / (1 + car.speed / 30) * car.speed; assert.ok(Math.abs(fleet.motion.r / want - 1) < .12, 'turns as asked ' + fleet.motion.r / want);
  run(.5, ['KeyW']); assert.equal(car.ai, null); assert.ok(fleet.motion.thr > .9);
});
// 빙판에서는 자동 주행도 늦게 선다
only({}, ({ car, run }) => { globalThis.__game = { weather: { mode: 'clear', icy: true } }; car.speed = 10; car.ai = { st: 0, a: 0, b: 1 }; run(1); delete globalThis.__game; assert.ok(car.speed > 7, 'ice ' + car.speed); });

// 상한 차: 힘이 줄고, 앞 왼쪽을 박으면 왼쪽으로 끌리고, 고치면 곧게 간다
{ const go = hp => { let v; only({}, ({ car, run }) => { car.hp = hp; run(5, ['KeyW']); v = car.speed; }); return v; }, good = go(100), bad = go(30); assert.ok(bad < good * .9, bad + ' < ' + good); }
only({}, ({ car, run }) => { car.speed = 14; car.onHit(9, -.5, -.85); assert.ok(car.bent > .002 && car.bent <= .012 && car.hp < 100, 'bent ' + car.bent); run(3, ['KeyW']); assert.ok(car.yaw > .03 && car.yaw < .6, 'pulls left ' + car.yaw); car.hp = 100; run(1); const y = car.yaw; run(2, ['KeyW']); assert.ok(car.bent === 0 && Math.abs(car.yaw - y) < .01, 'repaired'); });

// 자국: 마른 길에서 옆 브레이크를 쓰면 남고, 살살 달리면 남지 않고, 눈길에도 남지 않는다. 시간이 지나면 사라진다
for (const [keys, W, some] of [[['KeyA', 'Space'], {}, true], [['KeyW'], {}, false], [['KeyA', 'Space'], { snowCover: 1 }, false]]) {
  globalThis.__game = { weather: { mode: 'clear', ...W } };
  only({}, ({ car, run, st, fleet }) => { car.speed = 14; run(.9, keys); const m = fleet.root.parent.getObjectByName('tyre-marks'); assert.equal(!!m?.visible, some, 'tyre marks ' + keys + JSON.stringify(W)); if (some) { const p = m.geometry.attributes.position.array, i = m.geometry.index.array, at = k => new T.Vector3(...p.slice(i[k] * 3, i[k] * 3 + 3)); assert.ok(at(1).sub(at(0)).cross(at(2).sub(at(0))).y > 0, 'marks face up'); run(75); assert.equal(m.visible, false, 'marks fade'); } });
  delete globalThis.__game;
}

// 자국의 무늬: 가장자리는 비고, 홈 자리는 옅고, 길이 방향으로 이어진다. 곧게 끌리면 왼쪽 무늬, 옆으로 밀리면 오른쪽 무늬
{ const mean = (x, s) => { let n = 0; for (let j = 0; j < 64; j++) n += treadAt(x, j / 64, s) / 64; return n; };
  assert.ok(mean(0, 0) === 0 && mean(1, 1) === 0 && mean(.41, 0) < mean(.5, 0) * .5 && mean(.14, 0) > mean(.5, 0), 'ribs and shoulders');
  for (const s of [0, 1]) for (let x = .05; x < 1; x += .1) { assert.ok(Math.abs(treadAt(x, 0, s) - treadAt(x, 1, s)) < 1e-9, 'tiles'); for (let y = 0; y < 1; y += .05) { const v = treadAt(x, y, s); assert.ok(v >= 0 && v <= 1); } }
  const scene = new T.Scene(), m = createTyreMarks(T, scene);
  for (let i = 0; i < 20; i++) { m.drag(0, 0, 0, i * .25, 1, .1, 0, 1); m.drag(1, 2 + i * .25, 0, 0, 1, .1, 0, 1); }
  const uv = m.mesh.geometry.attributes.uv.array; let straight = 0, side = 0;
  for (let i = 0; i < m.alive; i++) { uv[i * 8] ? side++ : straight++; assert.ok(Math.abs(uv[i * 8 + 5] - uv[i * 8 + 1] - .25 / 1.6) < 1e-5, 'length of the pattern'); }
  assert.deepEqual([straight, side], [19, 19]); m.dispose(); assert.equal(scene.children.length, 0); }

// A skid crossing the end of the ring stays in one draw. Once the tail
// fades, the two fresh segments at the beginning are the only ones drawn.
{
  const marks = createTyreMarks(T, new T.Scene());
  const drag = i => marks.drag(0, 0, 0, i * .25, 1);
  for (let i = 0; i <= CAP - 1; i++) drag(i);
  const g = marks.mesh.geometry, color = g.attributes.color;
  assert.deepEqual(g.drawRange, { start: 0, count: (CAP - 1) * 6 });
  color.clearUpdateRanges();
  drag(CAP);
  marks.update(LIFE - 1);
  drag(CAP + 1); drag(CAP + 2);
  marks.update(1);
  assert.deepEqual(g.drawRange, { start: 0, count: CAP * 6 });
  assert.ok(color.updateRanges.some(r => r.start === 0), 'unrendered new mark survives fading');
  marks.update(20);
  assert.deepEqual(g.drawRange, { start: 0, count: 12 });
  marks.update(LIFE);
  assert.equal(g.drawRange.count, 0);
  drag(CAP + 3);
  assert.deepEqual(g.drawRange, { start: 12, count: 6 });
  color.clearUpdateRanges();
  marks.update(LIFE - 1); marks.update(1);
  assert.deepEqual(color.updateRanges, [{ start: 32, count: 16 }]);
  marks.dispose();
}

// 8) 카메라: 밟으면 멀어지고 세우면 다가온다. 세워 두면 떨리지 않는다
{ const V = createDriveView(), S = { r: 0, ax: 0, ay: 0 }, c = { yaw: 0, speed: 10, drift: 0 }, cam = new T.PerspectiveCamera();
  for (let i = 0; i < 60; i++) V.step(1 / 60, c, { ...S, ax: 5 }); const far = V.pull; for (let i = 0; i < 60; i++) V.step(1 / 60, c, { ...S, ax: -8 }); assert.ok(far > V.pull + .6);
  c.speed = 0; for (let i = 0; i < 300; i++) V.step(1 / 60, c, S); V.apply(cam); assert.ok(cam.position.length() < 1e-9 && Math.abs(cam.rotation.z) < 1e-6); V.hit(12); V.step(1 / 60, c, S); V.apply(cam); assert.ok(cam.position.length() > .01); }
// 셈이 가볍고 끝까지 유한하다
{ const D = createDrive(), c = { speed: 0, yaw: 0, steer: 0 }, s = specs.sedan_c, t0 = performance.now(); assert.ok(tune(s).L > 2);
  for (let i = 0; i < 2e4; i++) { D.step(c, s, { acc: i % 7 > 2 ? 1 : 0, brk: i % 211 > 190 ? 1 : 0, rev: 0, steer: Math.sin(i * .07), hand: i % 301 > 260, slope: Math.sin(i * .01) * .2, mu: i % 900 > 700 ? .2 : 1, vmax: 40 }, 1 / 60); D.ride(s, Math.sin(i) * .1, 1 / 60, c.speed, .5); }
  assert.ok([c.speed, c.yaw, c.steer, c.drift, D.S.p, D.S.q, D.S.z].every(Number.isFinite)); const us = (performance.now() - t0) / 20; assert.ok(us < 200, us + ' us a frame'); console.log(`[drive-feel] ${off.join(', ')} s to 100 km/h, ${us.toFixed(0)} us a frame`); }
console.log('[PASS] drive feel');
