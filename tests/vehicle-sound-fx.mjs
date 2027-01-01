// 탈것 소리와 효과: 자리 읽기(scene-movers), 둘레 소리(world-sounds), 알갱이와 물살(vehicle-fx), 자체 합성 표본(sfx-synth)
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createMovers, jetThrust } from '../public/app-ext/scene-movers.js';
import { createWorldSounds, jetMix } from '../public/sfx/world-sounds.js';
import { createVehicleFx, groundState, downwash, vapour, CAP, SEGS, STEP } from '../public/app-ext/vehicle-fx.js';
import { passBy } from '../public/sfx/sfx-core.js';
import { SOUNDS, render, SR, N } from '../scripts/sfx-synth.mjs';

// ---- 가짜 게임: 땅 높이 0, 화면 1/30초 ----
const world = () => {
  const scene = new THREE.Scene(), trains = [], crossings = { list: [] };
  scene.userData.trainsApi = () => ({ all: trains, crossings });
  const g = { scene, st: { mode: 'walk', pos: new THREE.Vector3(), yaw: 0, car: { pos: new THREE.Vector3(), yaw: 0, speed: 0 } }, velVec: { x: 0, y: 0, z: 0 }, heightAt: () => 0, coverAt: () => 0,
    weather: { mode: 'clear', wet: 0, wetCover: 0, snowCover: 0, liveData: {} }, env: { tod: 'day' }, fleet: { isAircraft: false, currentId: 'sedan_c', currentSpec: { kind: 'car', width: 1.8, length: 4.6 } }, traffic: { agents: [] } };
  return { g, scene, trains, crossings };
};
const fly = (g, id, kind) => { g.st.mode = 'drive'; g.fleet = { isAircraft: true, currentId: id, currentSpec: { kind } }; };
const instanced = (scene, name, n) => { const m = new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), n); m.name = name; m.count = n; scene.add(m); return (i, x, y, z) => m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, y, z)); };

// 1) 여객기: 닿는 화면에 한 번만 landed, 착륙 장치는 25 m 에서 한 번, 방향은 모는 쪽
{
  const { g } = world(), M = createMovers(() => g), c = g.st.car; fly(g, 'airliner', 'plane');
  let now = 0, landed = 0, gear = 0; c.pos.y = 40; c.speed = 70;
  for (let i = 0; i < 90; i++) { c.pos.y = Math.max(0, 40 - i); c.pos.z -= 70 / 30; now += 33; const k = M.update(now).craft; landed += k.landed; gear += k.gearMove; assert.equal(k.kind, 'jet'); assert.ok(k.fz < -.99); }
  assert.equal(landed, 1); assert.equal(gear, 1);
  assert.equal(M.update(now + 1), M.out, 'a second reader in the same frame gets the same values');
  // 순간이동은 착륙이 아니다
  c.pos.set(0, 50, 0); M.update(now += 33); c.pos.set(9000, 0, 0); assert.equal(M.update(now += 33).craft.landed, false);
  // 승객은 yaw 약속이 반대다
  g.st.mode = 'walk'; g.st.airRide = { stage: 'roll' }; g.st.pos.set(0, 0, 0); g.st.yaw = 0; const p = M.update(now += 33).craft; assert.ok(p.ride && p.fz > .99); assert.equal(p.thrust, 1);
}
assert.ok(jetThrust({ speed: 40, acc: 4 }) === 1 && jetThrust({ speed: 60, acc: -6 }) > .5 && jetThrust({}) < .1 && jetThrust({ air: true, speed: 110 }) < .6);
assert.ok(jetMix(1).roar > jetMix(1).idle && jetMix(0).idle > jetMix(0).roar);

// 2) 둘레 소리: 가까운 디젤 열차, 울리는 건널목, 떠나는 배
{
  const { g, scene, trains, crossings } = world(), M = createMovers(() => g), gains = {}, shots = [], ready = new Set();
  const h = { loop: n => ({ g: { gain: n } }), quiet: n => { gains[n] = 0; }, ramp: (p, v) => { gains[p] = v; }, setRate() {}, shot: (n, k) => { if (k > .002) shots.push(n); }, ready: n => ready.add(n), engine: () => () => {}, hiss() {}, bell() {}, thud() {} };
  const W = createWorldSounds(h, () => g, M), put = instanced(scene, 'hangang-boats', 1), P = g.st.pos;
  const r = { L: 4000, D: [0, 4000], pts: [[-2000, 10, 0], [2000, 10, 0]] }, t = { r, dir: 1, u: 1700, v: 28, vmax: 28, len: 137, dwell: 0, kind: 'mugunghwa', cars: [] };
  let now = 0, x = 20; put(0, x, 0, -10);
  const step = n => { for (let i = 0; i < n; i++) { now += 33; put(0, x, 0, -10); W.step(now, .033, P, 1); } };
  step(5); assert.equal(gains.train_diesel, 0); assert.ok(gains.boat_engine > 0 && gains.boat_wash === 0, 'a moored boat idles without a wash');
  assert.equal(gains.jet_roar, 0);
  trains.push(t); crossings.list = [{ x: 0, z: 10, on: true }]; t.u = 1850;
  step(3); assert.ok(gains.train_electric > 0 && gains.train_diesel > 0 && gains.crossing_bell > .4); assert.equal(shots.filter(s => s === 'train_horn').length, 1); step(20); assert.equal(shots.filter(s => s === 'train_horn').length, 1, 'one horn per train');
  assert.ok(ready.has('train_horn') && ready.has('boat_horn'), 'one-shot samples load before their first use');
  crossings.list[0].on = false; step(1); assert.equal(gains.crossing_bell, 0);
  for (let i = 0; i < 60; i++) { x += .25; step(1); } assert.ok(gains.boat_wash > .1); assert.equal(shots.filter(s => s === 'boat_horn').length, 1);
  const near = gains.train_electric; P.z = 200; step(1); assert.ok(gains.train_electric < near); P.z = 5000; step(1); for (const n of ['train_electric', 'train_diesel', 'boat_engine', 'boat_wash']) assert.equal(gains[n], 0, n + ' out of earshot');
}

// 3) 지나가는 차: 버스는 디젤과 공기 브레이크, 배달 오토바이는 이륜차, 전기차는 바퀴 소리만
assert.equal(passBy({ kind: 'coach' }).kind, 'diesel'); assert.ok(passBy({ kind: 'coach' }).air); assert.equal(passBy({ kind: 'delivery' }).kind, 'moto');
assert.equal(passBy({ kind: 'ev' }).kind, 'ev'); assert.equal(passBy({ kind: 'sedan' }).kind, 'car'); assert.equal(passBy({ kind: 'truck' }).air, false);

// 4) 효과: 아무 일도 없으면 그리지 않고, 일이 끝나면 다시 숨는다
assert.equal(groundState(3, {}), 'water'); assert.equal(groundState(2, { snowCover: 1 }), 'snow'); assert.equal(groundState(0, { wet: 1 }), 'wet'); assert.equal(groundState(2, {}), 'dust'); assert.equal(groundState(0, {}), 'hard');
assert.ok(downwash(1) > downwash(8) && downwash(14) === 0);
assert.equal(vapour({ kind: 'jet', air: true, speed: 90, pitch: .25, roll: .3 }, { wet: 0 }), 0, 'no wingtip vapour in dry air'); assert.ok(vapour({ kind: 'jet', air: true, speed: 90, pitch: .25, roll: .3 }, { wet: 1 }) > .5);
{
  const real = performance.now, { g, scene } = world(); let clock = 0; performance.now = () => clock;
  try {
    const range = (geo, at, n) => {
      for (const a of Object.values(geo.attributes))
        assert.deepEqual(a.updateRanges, n === a.count ? [] : [{ start: at * a.itemSize, count: n * a.itemSize }]);
    };
    const points = () => {
      const geo = F.puffs.geometry, { start, count } = geo.drawRange;
      const sizes = geo.attributes.aDim.array;
      const live = Array.from(sizes, (v, i) => v > 0 ? i : -1).filter(i => i >= 0);
      assert.equal(live.length, F.alive);
      assert.equal(start, g.renderer.isWebGLRenderer ? live[0] : 0);
      assert.equal(start + count, live.at(-1) + 1);
      range(geo, start, count);
    };
    g.renderer = { isWebGLRenderer: true };
    const M = createMovers(() => g), F = createVehicleFx(THREE, scene, M), step = (n, f) => { for (let i = 0; i < n; i++) { f?.(i); clock += 33; F.update(.033, g); } }, c = g.st.car;
    step(5); assert.equal(F.puffs.visible, false); assert.equal(F.wake.visible, false);
    fly(g, 'airliner', 'plane'); c.speed = 70; step(12, i => { c.pos.y = Math.max(0, 5 - i); c.pos.z -= 2.3; }); const n = F.alive; assert.ok(n > 40 && n <= CAP, 'tyre smoke ' + n);
    points();
    c.speed = 0; step(160); assert.equal(F.puffs.visible, false, 'smoke clears');
    fly(g, 'heli', 'heli'); c.pos.y = 60; step(20); assert.equal(F.alive, 0); c.pos.y = 3; g.coverAt = () => 3; step(20); assert.ok(F.alive > 30, 'rotor spray over water');
    points();
    assert.ok(F.puffs.geometry.drawRange.start > 0);
    g.renderer = { isWebGPURenderer: true };
    step(1); points();
    g.renderer = { isWebGLRenderer: true };
    // 젖은 길을 달리는 다른 차
    g.st.mode = 'walk'; g.fleet.isAircraft = false; step(160); g.weather.wet = 1; g.traffic.agents = [{ kind: 'sedan', slot: 1, active: true, wid: 1.8, len: 4.6, motion: [0, 18, 0, 0, 10, 0, 10, 0, 1, 0] }]; step(20); assert.ok(F.alive > 5, 'road spray'); g.traffic.agents = []; g.weather.wet = 0;
    // 물살: 배가 지나온 쪽으로만, 배 폭에서 벌어진다
    const put = instanced(scene, 'hangang-boats', 1); clock += 3000; let x = 0; put(0, 0, 3.6, 0); step(400, () => { x += 8.5 * .033; put(0, x, 3.6, 0); });
    assert.equal(F.wake.geometry.drawRange.count, (SEGS - 1) * 6);
    range(F.wake.geometry, 0, SEGS * 2);
    assert.ok(F.wake.visible); const p = F.wake.geometry.attributes.position.array, f = F.wake.geometry.attributes.aFade.array;
    let used = 0; for (let i = 0; i < SEGS; i++) if (f[i * 2] > 0) { used++; assert.ok(p[i * 6] <= x && Number.isFinite(p[i * 6])); }
    assert.ok(used > 10); const width = i => Math.abs(p[i * 6 + 2] - p[i * 6 + 5]); assert.ok(width(10) > width(1) && width(1) > 7 && STEP * used < x + 40);
    for (const a of [...Object.values(F.puffs.geometry.attributes), ...Object.values(F.wake.geometry.attributes)]) assert.ok(a.array.every(Number.isFinite));
  } finally { performance.now = real; }
}

// 5) 합성 표본: 고리는 이음매가 없고, 어느 것도 넘치거나 비지 않는다
for (const [name, s] of Object.entries(SOUNDS)) {
  const a = render(name); let peak = 0, sum = 0, step = 0; for (let i = 0; i < a.length; i++) { peak = Math.max(peak, Math.abs(a[i])); sum += a[i] * a[i]; if (i) step = Math.max(step, Math.abs(a[i] - a[i - 1])); }
  assert.ok(Number.isFinite(sum) && peak < .8 && Math.sqrt(sum / a.length) > .02, name + ' level');
  if (s.loop) { assert.equal(a.length, N); assert.ok(Math.abs(a[0] - a[N - 1]) <= step, name + ' seam'); } else assert.ok(a.length < SR * 4 && Math.abs(a[a.length - 1]) < .01, name + ' ends quietly');
}
console.log('[PASS] vehicle sounds and effects: landing once, trains, crossing bell, boats, passing engines, smoke, spray, wakes, seamless synthesized loops');
