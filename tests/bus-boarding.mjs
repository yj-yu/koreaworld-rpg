// 시내버스 타고 내리기(public/traffic-ext/bus-boarding.js, bus-doors.js): 문 자리와 문짝, 정류장으로 버스 부르기, 앞문으로 걸어 타기,
// 요금, 하차벨, 뒷문으로 내리기를 화면 없이 돌려 본다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { FLANK, FLOOR, GATES, climbIn, doorOpen, doorPoint, gateZ, onBus, stepUp } from '../public/traffic-ext/bus-doors.js';
import { createBusBoarding, upstream, upstreamRoute } from '../public/traffic-ext/bus-boarding.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const near = (a, b, e = 1e-6) => assert(Math.abs(a - b) < e, `${a} !== ${b}`);

// 문 범위는 버스 모델, 셰이더, 이 모듈이 같다
const glsl = read('data/shaders/traffic-meta/busLeaf.0.glsl');
const num = v => String(v).replace(/^(-?)0\./, '$1.');
for (const [a, b] of GATES) assert(glsl.includes(`vec2(${num(a)},${num(b)})`), 'shader gate ' + a);

// 문짝 꼭짓점은 문 하나에만 속하고 가운데서 두 장으로 갈린다: 접을 때 찢어지는 삼각형이 없다
for (const file of ['seoul-bus-fine', 'seoul-bus']) {
  const b = readFileSync(new URL(`../public/models/${file}.glb`, import.meta.url)), jl = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(28 + jl), q = j.meshes[0].extras.q;
  const P = new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + j.accessors[0].count * 8));
  const o = j.bufferViews[1].byteOffset, I = new Uint16Array(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + j.accessors[1].count * 2));
  for (const [a, c] of GATES) {
    let whole = 0;
    for (let t = 0; t < I.length; t += 3) {
      const v = [0, 1, 2].map(k => { const i = I[t + k] * 4; return [P[i] * q, P[i + 1] * q, P[i + 2] * q]; });
      const leaf = v.filter(([x, y, z]) => x < -1.13 && y > .393 && y < 2.584 && z > a + .003 && z < c - .003).length;
      assert(leaf === 0 || leaf === 3, `${file}: a triangle joins the door at ${a} to the body`);
      if (leaf < 3) continue;
      whole++;
      const half = v.filter(p => p[2] < (a + c) / 2).length;
      assert(half === 0 || half === 3, `${file}: a triangle spans both leaves at ${a}`);
    }
    assert(whole > 60, `${file}: door leaves at ${a}`);
  }
}

// 동쪽으로 달리는 버스: 오른쪽(연석)은 남쪽(+z)
function makeBus(x = 0, z = 0) {
  const motion = new Float64Array(16); motion[4] = x; motion[6] = z; motion[5] = 10; motion[7] = 1; motion[8] = 0; motion[9] = Math.PI / 2;
  return { active: true, isBus: 1, len: 11, wid: 2.5, slot: 0, spawnN: 1, doorAt: null, waitUntil: 0, servedStop: false, motion };
}
const bus = makeBus(5, 3);
for (const g of [0, 1]) { const [x, z] = doorPoint(bus, g, 1.9), [lat, along] = onBus(bus, x, z); near(lat, 1.9); near(along, gateZ(bus, g)); assert(z > 3); }
bus._dw = 9;
for (const [left, want] of [[9, 0], [8.65, .5], [5, 1], [.35, .5], [0, 0]]) { bus.motion[2] = left; near(doorOpen(bus, 0), want); }
near(stepUp(2), 0); near(stepUp(.8), FLOOR);

// 시민은 문 앞에서 사라지지 않고 문 안까지 올라선 다음에 감춘다
{
  const [x, z] = doorPoint(bus, 0, 1.95), a = { x, z, st: { x, z, y: 0, yaw: 0, s: 1, h: 1 } };
  climbIn(a, bus); assert(a.st.in); near(onBus(bus, a.st.x, a.st.z)[0], .7); near(a.buskLift, 0);
  a.x = a.st.x; a.z = a.st.z; climbIn(a, bus); near(a.buskLift, FLOOR);
  a.ab = 1; climbIn(a, bus); near(a.buskLift, 0);
}

// 길 그래프: 0 -> 1 -> 2, 옆길 3 -> 1, 되돌아오는 길 1 -> 0
const edge = (id, u, v, x0, z0, x1, z1, more) => {
  const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L;
  return { id, u, v, L, w: 12, b: 1, stopS: -1, sn: '', pts: [x0, z0, x1, z1], dx0: dx, dz0: dz, dx1: dx, dz1: dz, ...more };
};
const E = [edge(0, 0, 1, -300, 0, 0, 0), edge(1, 1, 2, 0, 0, 200, 0, { stopS: 100, sn: '시험 정류장' }), edge(2, 3, 1, 0, 300, 0, 0), edge(3, 1, 0, 0, 0, -300, 0), edge(4, 5, 0, -700, 0, -300, 0)];
{
  const t = upstream(E[1], E);
  assert.equal(t.get(E[0]).n, E[1]); near(t.get(E[0]).d, 100); near(t.get(E[4]).d, 400); assert(t.has(E[2]));
  assert(!t.has(E[3]), 'no U-turn into the stop');
  assert(!upstream(E[1], E, a => a === E[2]).has(E[2]), 'a banned turn is not used');
  const r = upstreamRoute({ seq: [E[4], E[0], E[1]], loop: 0 }, E[1]);
  assert.equal(r.get(E[4]).n, E[0]); near(r.get(E[4]).d, 400);
}

// ---- 타고 내리기 한 바퀴 ----
const el = () => ({ style: {}, hidden: false, textContent: '', kids: [], setAttribute() {}, addEventListener(k, f) { this[k] = f; }, append(...a) { this.kids.push(...a); for (const k of a) if (k && typeof k === 'object') k.parentNode = this; }, replaceChildren(...a) { this.kids = a; }, remove() {}, blur() {} });
globalThis.document = { createElement: el, head: el(), body: el(), getElementById: () => null };
function world({ pay = true } = {}) {
  const V = (x, y, z) => ({ x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; } });
  const st = { mode: 'walk', onGround: true, pos: V(100, 10.1, 6), yaw: 0, camYaw: 0, walkPhase: 0, vy: 0 };
  const b = makeBus(-100, 2); Object.assign(b, { edge: E[0], off: false }); b.motion[0] = 200;
  const w = { st, bus: b, t: 0, rider: null, trip: null, said: [], paid: 0, keys: new Set() };
  globalThis.__game = { keys: w.keys, velVec: V(0, 0, 0), busStops: { stops: [] }, surfaceAt: () => 10.1, interact: { async busEnter() { w.paid++; return pay; } } };
  w.api = createBusBoarding({
    THREE, scene: { userData: {}, add() {} }, st, cityBuses: [b], uBusDoor: { value: new Float32Array(12) }, unseen: () => true, inShot: () => false, spawnAgent: () => false, busLine() {},
    nearestBus: () => null, frameBusExit() { w.framed = true; }, sample: (e, m, o) => { o[0] = e.pts[0] + e.dx0 * m[0]; o[1] = e.pts[1] + e.dz0 * m[0]; o[2] = e.dx0; o[3] = e.dz0; },
    no: () => '101', name: () => '', fmt: s => s, toast: s => w.said.push(s), text: k => k, texts: {}, eachNear: (x, z, f) => E.forEach(f), now: () => w.t, night: () => 0, routes: () => [],
    rider: () => w.rider, trip: () => w.trip, ride: a => { w.rider = a; w.trip = { bus: a, stops: 0 }; return true; }, drop: () => { w.rider = w.trip = null; },
  });
  // 버스는 20 km/h로 오다가 정류장에 9초 선다
  w.step = async (dt = 1 / 30) => {
    const m = b.motion; w.t += dt;
    if (m[2] > 0) { m[2] = Math.max(0, m[2] - dt); if (!m[2]) b.doorAt = null; }
    else {
      m[1] = 5.5; m[0] += 5.5 * dt; m[3] = Math.max(0, m[3] - dt);
      if (m[0] > b.edge.L) { m[0] -= b.edge.L; b.edge = b.way?.get(b.edge) || E[1]; b.servedStop = false; }
      if (b.edge.stopS > 0 && !b.servedStop && m[3] <= 0 && m[0] >= b.edge.stopS) { b.servedStop = true; b.doorAt = w.t; b._dw = m[2] = 9; m[3] = 28; m[1] = 0; }
      m[4] = b.edge.pts[0] + b.edge.dx0 * m[0];
    }
    if (st.seat) st.seat(dt);
    w.api.frame(dt);
    await null;
  };
  w.run = async (sec, until) => { for (let i = 0; i < sec * 30; i++) { await w.step(); if (until?.()) return true; } return false; };
  return w;
}
{
  const w = world(), { st, bus: b, api } = w;
  b.motion[3] = 1e6; // 방금 다른 정류장에 섰던 버스도 부른 정류장에는 선다
  assert(await w.run(3, () => api.call), 'a stop calls a bus'); assert.equal(api.call.bus, b); assert.equal(b.way.get(E[0]), E[1]);
  assert.equal(api.press(), false); assert(api.armed, 'B waits for the bus');
  assert(await w.run(60, () => doorOpen(b, w.t) >= 1), 'the bus calls at the stop');
  assert(await w.run(1, () => api.stepping), 'boards by itself once the doors are open');
  let high = 0; assert(await w.run(20, () => { high = Math.max(high, st.pos.y); return w.rider; }), 'walks in and rides');
  near(high, 10 + FLOOR, .03); assert.equal(w.paid, 1, 'one fare'); assert.equal(st.seat, null);
  await w.run(1); assert.equal(b.way, null, 'the bus goes back to its own way');

  assert(await w.run(20, () => !(b.motion[2] > 0))); await w.run(.5);
  assert.equal(api.leave(1), false, 'no way out while the doors are shut'); assert.equal(w.rider, b);
  assert.equal(api.press(), true); assert(w.trip.bell, 'B rings the bell while moving');
  b.motion[2] = b._dw = 9; w.trip.stops++; await w.run(1); assert.equal(w.trip.bell, null, 'the bell clears at the stop');
  assert.equal(api.press(), false); assert.equal(w.rider, null, 'off at once for the callers');
  near(onBus(b, st.pos.x, st.pos.z)[0], .75); near(onBus(b, st.pos.x, st.pos.z)[1], gateZ(b, 1));
  assert(await w.run(6, () => !st.seat)); assert(onBus(b, st.pos.x, st.pos.z)[0] > FLANK + .8, 'on the kerb'); near(st.pos.y, 10.1, .02); assert(w.framed);
}
{ // 걸어 들어가다가 요금을 못 내면 다시 내려선다. 움직이면 다가가기를 멈춘다
  const w = world({ pay: false }), { st, bus: b, api } = w;
  b.edge = E[1]; b.motion[0] = b.motion[4] = 100; b.servedStop = true; b.doorAt = 0; b._dw = b.motion[2] = 30; await w.run(1);
  api.press(); assert(api.stepping); w.keys.add('KeyA'); await w.step(); assert.equal(api.stepping, null); w.keys.clear();
  api.press(); await w.run(8, () => !api.stepping); assert.equal(w.rider, null); assert.equal(w.paid, 1); assert(onBus(b, st.pos.x, st.pos.z)[0] > 2);
  // 열린 앞문으로 직접 걸어 들어가도 탄다
  const [x, z] = doorPoint(b, 0, 1.7); st.pos.set(x, 10.1, z); globalThis.__game.velVec.set(0, 0, -1.4); await w.step(); assert(api.stepping, 'walking into the open door boards');
}
// A delayed reader must only charge the same passenger on the same bus.
for (const cancel of ['switch', 'recycle', 'leave', 'dispose', 'none']) {
  const w = world(), { st, bus: b, api } = w;
  const n = { uuid: 'first' };
  globalThis.__game.npc = { life: { n } };
  let release, taps = 0;
  globalThis.__game.interact.busEnter = async (no, active) => {
    assert.equal(no, '101');
    taps++;
    await new Promise(resolve => { release = resolve; });
    if (active && !active()) return false;
    w.paid++;
    return true;
  };
  b.edge = E[1]; b.motion[0] = b.motion[4] = 100; b.servedStop = true; b.doorAt = 0; b._dw = b.motion[2] = 30;
  await w.run(1);
  api.wait();
  assert(await w.run(12, () => release), 'the front door requested the fare');
  await w.run(.3);
  assert.equal(taps, 1);
  if (cancel === 'switch') n.uuid = 'second';
  if (cancel === 'recycle') b.spawnN++;
  if (cancel === 'leave') st.pos.x += 2;
  if (cancel === 'dispose') api.dispose();
  release();
  await w.run(.6);
  assert.equal(w.paid, Number(cancel === 'none'), cancel);
  assert.equal(w.rider, cancel === 'none' ? b : null, cancel);
  assert.equal(st.seat, null);
}
{
  const w = world(), n = { uuid: 'first' };
  globalThis.__game.npc = { life: { n } };
  w.api.wait();
  n.uuid = 'second';
  await w.step();
  assert(!w.api.armed, 'the next citizen did not ask to wait');
  w.api.wait();
  w.st.pos.x += 6;
  await w.step();
  assert(!w.api.armed, 'moving away without a key press cancels the wait');
}
{ // 요금 답이 영영 오지 않아도 문에 갇히지 않고, 늦게 온 답은 아무것도 바꾸지 않는다
  const w = world(), { st, bus: b, api } = w;
  let ask = null, active = null; globalThis.__game.interact.busEnter = (no, f) => { active = f; return new Promise(r => { ask = r; }); };
  b.edge = E[1]; b.motion[0] = b.motion[4] = 100; b.servedStop = true; b.doorAt = 0; b._dw = b.motion[2] = 60; await w.run(1);
  api.press(); await w.run(6, () => ask); assert(ask, 'fare asked'); assert(active()); await w.run(30, () => !api.stepping);
  assert.equal(api.stepping, null); assert(!st.seat, 'controls are back'); assert(!active(), 'a late fare is not taken');
  ask(true); await w.run(1); assert.equal(w.rider, null);
}
console.log('bus boarding ok');
