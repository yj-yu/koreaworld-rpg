// 시내버스 타고 내리기(public/traffic-ext/bus-boarding.js, bus-doors.js): 문 자리와 문짝, 정류장으로 버스 부르기, 앞문으로 걸어 타기,
// 요금, 하차벨, 뒷문으로 내리기를 화면 없이 돌려 본다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { FLANK, FLOOR, GATES, WHEELS, SLOTS, drawDoors, mine, climbIn, doorOpen, doorPoint, gateZ, inside, onBus, stepUp } from '../public/traffic-ext/bus-doors.js';
import { createBusBoarding, upstream, upstreamRoute } from '../public/traffic-ext/bus-boarding.js';
import { joinTiles } from '../public/traffic-ext/bus-net.js';
import { createBusService } from '../public/traffic-ext/bus-service.js';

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

// 문이 열리면 보이는 실내는 바퀴 집 안을 지나지 않는다: 벽과 바닥이 지나가면 바깥에서 바퀴 위가 하얗게 막힌다
{
  const { CITY } = await import('../scripts/lib/fleet-bake/buses.js'), front = CITY.F - CITY.over;
  near(WHEELS[1], front); near(WHEELS[0], front - CITY.base);
  const P = inside(THREE).attributes.position.array, r = CITY.R + .07; // 차체 옆면을 도려낸 반지름
  for (let t = 0; t < P.length; t += 9) for (let i = 0; i <= 40; i++) for (let k = 0; k <= 40 - i; k++) {
    const u = i / 40, v = k / 40, [x, y, z] = [0, 1, 2].map(e => P[t + e] * (1 - u - v) + P[t + 3 + e] * u + P[t + 6 + e] * v);
    for (const w of WHEELS) assert(Math.abs(x) < .665 || Math.hypot(z - w, y - CITY.R) > r, `the room of an open bus fills the wheel arch at ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}`);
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
function world({ pay = true, service, routes = [], regionalStop, fareAreaAt } = {}) {
  const V = (x, y, z) => ({ x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; } });
  const st = { mode: 'walk', onGround: true, pos: V(100, 10.1, 6), yaw: 0, camYaw: 0, walkPhase: 0, vy: 0 };
  const b = makeBus(-100, 2); Object.assign(b, { edge: E[0], off: false }); b.motion[0] = 200;
  const w = { st, bus: b, t: 0, rider: null, trip: null, said: [], paid: 0, keys: new Set() };
  globalThis.__game = { keys: w.keys, velVec: V(0, 0, 0), busStops: { stops: [] }, surfaceAt: () => 10.1, interact: { async busEnter(no, on, coach, stop) { w.paid++; w.coach = coach; w.stop = stop; return pay; } } };
  w.api = createBusBoarding({
    regionalStop, fareAreaAt,
    THREE, scene: { userData: {}, add() {} }, st, fleet: () => [b], uBusDoor: { value: new Float32Array(12) }, unseen: () => true, inShot: () => false, spawnAgent: () => false, busLine() {},
    nearestBus: () => null, frameBusExit() { w.framed = true; }, sample: (e, m, o) => { o[0] = e.pts[0] + e.dx0 * m[0]; o[1] = e.pts[1] + e.dz0 * m[0]; o[2] = e.dx0; o[3] = e.dz0; },
    no: () => '101', name: () => '', fmt: s => s, toast: s => w.said.push(s), text: k => k, texts: {}, eachNear: (x, z, f) => E.forEach(f), now: () => w.t, night: () => 0, routes: () => routes, service,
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
{ // Let time advance without moving the bus. Neither route search nor
  // dispatching a spare should bring the stalled bus straight back.
  const w = world();
  assert.ok(await w.run(3, () => w.api.call));
  const wait = n => { for (let i = 0; i < n; i++) { w.t += .5; w.api.frame(.5); } };
  wait(190);
  assert.equal(w.api.call, null);
  assert.equal(w.bus.way, null);
  wait(160);
  assert.equal(w.api.call, null);
  wait(30);
  assert.equal(w.api.call?.bus, w.bus);
  w.api.dispose();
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
{ // 요금 답이 영영 오지 않아도 문에 갇히지 않고, 늦게 온 답은 아무것도 바꾸지 않는다
  const w = world(), { st, bus: b, api } = w;
  let ask = null, active = null; globalThis.__game.interact.busEnter = (no, f) => { active = f; return new Promise(r => { ask = r; }); };
  b.edge = E[1]; b.motion[0] = b.motion[4] = 100; b.servedStop = true; b.doorAt = 0; b._dw = b.motion[2] = 60; await w.run(1);
  api.press(); await w.run(6, () => ask); assert(ask, 'fare asked'); assert(active()); await w.run(30, () => !api.stepping);
  assert.equal(api.stepping, null); assert(!st.seat, 'controls are back'); assert(!active(), 'a late fare is not taken');
  ask(true); await w.run(1); assert.equal(w.rider, null);
}
{
  // Repeated name and one road edge, but different platform coordinates
  // and independent tile dictionaries. The tap must use the active visit.
  const tile = (i, area, ...index) => ({
    a: [area], s: [[1000 + i, 60, 1000, 0, '시험 정류장', ...index]],
    r: [['test', '101', 0, '', '', 0, 0, 0, 0, 0, [[i, i * 10, 0]]]],
  });
  const left = tile(0, '강원|인제군', 0), right = tile(1, '강원|양구군', 0);
  left.s[0][0] = 79999; right.s[0][0] = 80001;
  const r = joinTiles([right, left]).get('test');
  for (const s of r.stops) assert.ok(!Object.hasOwn(s, 'fareArea'));
  const origin = { lat: 37.5665, lon: 126.978, kx: 88237, kz: 110950 };
  const e = { ...E[1], kr: 1 }, S = createBusService({ origin, get: async path => {
    if (path === 'bus/gyeonggi-north/index.json') return ['0_0', '1_0'];
    if (path === 'bus/gyeonggi-north/t_0_0.json') return left;
    if (path === 'bus/gyeonggi-north/t_1_0.json') return right;
    if (path === 'bus/gangwon/index.json') return ['15_2'];
    if (path === 'bus/gangwon/t_15_2.json') return JSON.parse(read('public/' + path));
    return path.includes('/coach/') ? { t: [], r: [], s: [] } : [];
  } });
  const load = async (x, z) => {
    for (let i = 0; i < 2; i++) { S.load(x, z); await new Promise(resolve => setImmediate(resolve)); }
  };
  await load(8000, 6);
  assert.deepEqual(r.stops.map(S.fareAreaAt), ['강원|인제군', '강원|양구군']);
  assert.equal(S.fareAreaAt({ x: 8000, z: 6, name: '시험 정류장' }), undefined);
  left.a.push('');
  for (const row of [tile(0, ''), tile(0, '', 1), tile(0, '강원|인제군', 2), tile(0, '강원|인제군', '0')]) {
    left.s.push(...row.s);
    assert.equal(S.fareAreaAt({ x: 100, z: 6 }), undefined);
    left.s.pop();
  }
  const [first, second] = r.stops.map(({ i, x, z }) => ({ e, i, x, z, k: i * 2 }));
  first.nextVisit = second;
  S.passes.push({ r, seq: [e, E[2], e], stop: new Map([[e, first]]) });
  assert.equal(S.boardingStop({ edge: e, krt: 0, kri: 1 }), undefined);
  for (const mode of ['real', 'fallback', 'synthetic', 'seoul']) {
    const fallback = { x: 7999.9, z: 6, name: '시험 정류장' };
    let queries = 0;
    const regionalStop = edge => mode === 'synthetic' ? null : fallback;
    const fareAreaAt = stop => { queries++; return S.fareAreaAt(stop); };
    const service = mode === 'real' ? () => ({ of: S.of, at: S.at, boardingStop: S.boardingStop, fareAreaAt: S.fareAreaAt, due: () => [] }) : undefined;
    const w = world({ service, regionalStop, fareAreaAt }), b = w.bus;
    Object.assign(b, { edge: mode === 'seoul' ? E[1] : e, krt: 0, kri: 2, servedStop: true, doorAt: 0 });
    b.motion[0] = b.motion[4] = 100; b._dw = b.motion[2] = 60;
    await w.run(1); w.api.board(b, true); await w.run(12, () => w.paid);
    assert.equal(w.paid, 1, mode);
    assert.equal(queries, mode === 'fallback' ? 1 : 0, 'only query at fallback tap');
    assert.deepEqual(w.stop, mode === 'real' ? { x: 8000.1, z: 6, fareArea: '강원|양구군' }
      : mode === 'fallback' ? { x: 7999.9, z: 6, fareArea: '강원|인제군' } : undefined);
  }
  await load(126796.6, 17645.4);
  assert.equal(S.fareAreaAt(r.stops[1]), undefined, 'evicted tiles cannot set a fare');
  const { api } = world({ service: () => null, fareAreaAt: S.fareAreaAt });
  assert.equal(api.fareAreaAt({ x: 126796.6, z: 17645.4 }), '강원|평창군');
  assert.equal(api.fareAreaAt({ x: 126801.6, z: 17645.4, name: '주진2리' }), '강원|평창군');
  assert.equal(api.fareAreaAt({ x: 126801.7, z: 17645.4, name: '주진2리' }), undefined);
  assert.equal(api.fareAreaAt({ x: 126801.6, z: 17645.4, name: '주진' }), undefined);
}
{ // 고속버스 단말기: 깃든 시민의 나이와 버스 시계로 셈한 값을 낸다. 시내버스는 null이라 city-interact의 시내버스 요금을 쓴다
  const S = { of: () => ({ kind: 'intercity' }), line: () => [{ name: '부산서부', km: 124 }], minute: 12 * 60, wish: '', goesTo: () => true, due: () => [], places: () => [], calls: () => true, at: () => null };
  for (const [kind, life, minute, want] of [['coach', { n: { age: 8 } }, 720, { n: 6500, night: false }], ['coach', undefined, 1440 + 1380, { n: 15600, night: true }], ['bus', undefined, 720, null]]) {
    const w = world({ service: () => Object.assign(S, { minute }) }), { bus: b, api } = w; b.kind = kind; globalThis.__game.npc = { life }; // 실제 게임처럼 함수가 아니라 객체다
    b.edge = E[1]; b.motion[0] = b.motion[4] = 100; b.servedStop = true; b.doorAt = 0; b._dw = b.motion[2] = 60;
    await w.run(1); api.board(b, true); await w.run(12, () => w.paid); assert.equal(w.paid, 1, kind); assert.deepEqual(w.coach, want);
  }
}

{
  // Boarding an intermediate stop uses the listed leg, even if the coach
  // odometer has drifted or a parallel service takes a longer route.
  const p = { name: '매포', from: '청주', x: 3100, z: 1200, kind: 'intercity', km: 119, across: 0 };
  for (const [change, expected] of [[{}, 12600], [{ across: 1 }, 13500], [{ kind: 'highway' }, 13500]]) {
    const S = { coach: true, of: () => ({ kind: 'intercity' }), line: () => [{ ...p, km: 130 }],
      minute: 720, wish: p.name, target: p, goesTo: () => true, due: () => [], places: () => [{ ...p, ...change }],
      calls: () => true, at: () => null };
    const w = world({ service: () => S, routes: [{}] }), { bus: b, api } = w;
    Object.assign(b, { kind: 'coach', edge: E[1], krt: 0, servedStop: true, doorAt: 0 });
    b.motion[0] = b.motion[4] = 100; b._dw = b.motion[2] = 60;
    await w.run(1);
    const [listing] = api.places;
    if (expected === 12600) assert.equal(listing.fare, expected);
    assert.ok(api.board(b, true));
    await w.run(12, () => w.paid);
    assert.equal(w.coach.n, expected);
    api.dispose();
  }
}

{
  // The same stop object can survive a teleport. A second visit needs a
  // fresh loader, even when the route table and destination are unchanged.
  const place = { name: '태안', x: -59566, z: 90821, kind: 'intercity', km: 140 };
  const service = { coach: true, minute: 720, wish: '', due: () => [], places: () => [place] };
  const { api, run, st, bus } = world({ service: () => service });
  const requests = [], saved = globalThis.fetch;
  globalThis.fetch = async (url, { signal }) => {
    requests.push(signal);
    return { ok: true, json: async () => JSON.parse(read('public/data/bus-terminals/' + url.pathname.split('/').at(-1))) };
  };
  const settled = async () => {
    await import('../public/traffic-ext/bus-terminals.js');
    await new Promise(resolve => setImmediate(resolve));
  };
  try {
    await run(.5);
    assert.ok(api.stop);
    assert.equal(api.places[0].name, place.name);
    await settled();
    assert.ok(api.places[0].words.includes('태안시외버스터미널'));
    const first = requests.length;
    assert.ok(first >= 2);
    api.wait();
    st.pos.x += 3000;
    await run(.5);
    assert.ok(!api.stop && !api.armed);
    assert.ok(requests.every(signal => signal.aborted));
    st.pos.x -= 3000;
    await run(.5);
    assert.ok(api.stop);
    assert.equal(api.places[0].words, undefined);
    await settled();
    assert.ok(api.places[0].words.includes('태안공영버스터미널'));
    assert.equal(requests.length, 2 * first);
    api.seat(bus);
    assert.ok(requests.every(signal => signal.aborted));
    assert.deepEqual(api.places, []);
    api.dispose();
    await run(.1);
    assert.equal(requests.length, 2 * first);
  } finally {
    api.dispose();
    globalThis.fetch = saved;
  }
}

// Doors can be open for the last passengers to leave. Exercise the B
// key, automatic pickup, walking into the door and direct boarding.
function openAtStop(service) {
  const w = world({ service: typeof service === 'function' ? service : () => service }), b = w.bus;
  b.edge = E[1];
  b.motion[0] = b.motion[4] = 100;
  b.servedStop = true;
  b.doorAt = 0;
  b._dw = b.motion[2] = 40;
  return w;
}
{
  let pickup = false;
  const service = {
    at: (bus, edge) => edge === bus.edge ? { takes: pickup, drops: true } : null,
    due: () => [], of: () => null, lost: () => false, last: () => 0
  };
  const w = openAtStop(service), { api, bus, st } = w;
  await w.run(1);
  assert.equal(api.board(bus), false);
  api.press();
  assert.equal(api.armed, true);
  await w.run(1);
  assert.equal(api.stepping, null);
  api.wait(false);
  const [x, z] = doorPoint(bus, 0, 1.7);
  st.pos.set(x, 10.1, z);
  globalThis.__game.velVec.set(0, 0, -1.4);
  await w.step();
  assert.equal(api.stepping, null);
  assert.equal(w.paid, 0);
  pickup = true;
  await w.step();
  assert.equal(api.stepping, bus);
  assert(await w.run(8, () => w.rider));
  assert.equal(w.paid, 1);
}
{
  let pickup = true;
  const w = openAtStop({ at: () => ({ takes: pickup }), due: () => [] });
  await w.run(1);
  w.api.press();
  assert.equal(w.api.stepping, w.bus);
  pickup = false;
  assert(await w.run(12, () => !w.api.stepping), 'leave the door after a route change');
  assert.equal(w.rider, null);
  assert.equal(w.paid, 0, 'a terminal arrival cannot charge a fare');
}
{
  // A destination remains selected while the roadside route list reloads.
  const w = openAtStop({ wish: '부산서부', goesTo: () => assert.fail('missing route'), due: () => [] });
  w.bus.kind = 'coach';
  w.bus.krt = 7;
  await w.run(1);
  w.api.press();
  await w.step();
  assert.equal(w.api.stepping, null);
  assert.equal(w.paid, 0);
}
{
  const w = world();
  assert(await w.run(3, () => w.api.call));
  w.api.press();
  w.st.pos.x += .4;
  await w.step();
  assert(w.api.armed, 'tiny position adjustments preserve the wait');
  w.st.pos.x += 2;
  await w.step();
  assert(!w.api.armed, 'walking away without holding a keyboard key cancels pickup');
  w.api.wait();
  w.st.pos.x += 500;
  await w.step();
  assert(!w.api.armed);
  assert.equal(w.api.stop, null);
  assert.equal(w.api.call, null);
  assert.equal(w.bus.way, null, 'a distant bus resumes its route after teleportation');
}
for (const gap of [false, true]) {
  // A short walk between bays must preserve the selection. A jump to an
  // unrelated local stop must release it, even if service was unavailable.
  const destination = { name: '태안', kind: 'intercity', x: -59566, z: 90821, km: 140 };
  const S = { coach: true, wish: destination.name, target: destination, due: () => [],
    places: e => e === E[1] ? [destination] : [], at: () => ({ takes: true }), of: () => null };
  let connected = true;
  const w = openAtStop(() => connected ? S : null);
  await w.run(.5);
  assert.equal(w.api.places[0].name, destination.name);
  w.st.pos.x += 130;
  await w.run(.5);
  assert.equal(S.wish, destination.name);
  w.st.pos.x -= 130;
  await w.run(.5);
  assert.equal(w.api.places.length, 1);
  assert.equal(S.wish, destination.name);

  const local = edge(6, 7, 8, 3000, 0, 3200, 0, { stopS: 100, sn: '시내 정류장' });
  E.push(local);
  try {
    connected = !gap;
    w.st.pos.x = 3100;
    if (gap) {
      await w.run(.8);
      assert.equal(S.wish, destination.name);
      connected = true;
    }
    w.bus.edge = local;
    await w.run(.5);
    assert.equal(w.api.stop, local);
    assert.deepEqual(w.api.places, []);
    assert.equal(w.api.board(w.bus), true, 'an old coach destination must not block a local bus');
    assert.equal(S.wish, '');
  } finally {
    E.pop();
    w.api.dispose();
  }
}
{
  // Adjacent bays serving the same destination can stretch across town.
  // Reading each list must not move the origin of a previous selection.
  const destination = { name: '태안', kind: 'intercity', x: -59566, z: 90821, km: 140 };
  const S = { coach: true, wish: destination.name, target: destination, due: () => [],
    places: () => [destination], at: () => ({ takes: true }), of: () => null };
  const w = openAtStop(S);
  const size = E.length;
  try {
    for (let i = 0; i <= 24; i++) {
      const x = i * 130;
      if (i) E.push(edge(i + 10, i + 20, i + 21, x, 0, x + 200, 0, { stopS: 100, sn: '시외 정류장' }));
      w.st.pos.x = x + 100;
      await w.run(.5);
      assert.equal(w.api.places.length, 1);
      assert.equal(S.wish, i < 2 ? destination.name : '', 'a short walk must not reset the departure area');
    }
  } finally {
    E.length = size;
    w.api.dispose();
  }
}


// The detailed cabin keeps its door slot, but only the other interiors need triangles.
{
  const scene = new THREE.Scene(), eye = new THREE.Vector3(0, 10, 0);
  const u = { value: new Float32Array(SLOTS * 3) };
  const agents = Array.from({ length: SLOTS + 1 }, (_, i) => {
    const a = makeBus(2 + i * 5, -20);
    a._dw = 9; a.motion[2] = 5;
    a.im = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 1);
    a.im.hiIM = a.im;
    a.im.setMatrixAt(0, new THREE.Matrix4().makeTranslation(a.motion[4], 10, -20));
    return a;
  });
  const render = (night, hide = a => a === agents[0]) => drawDoors(THREE, scene, agents, 0, eye, u, night, hide);
  render(0);
  const rooms = scene.getObjectByName('bus-inside'), attr = rooms.instanceMatrix;
  assert.equal(rooms.count, SLOTS - 1);
  assert.equal(attr.array[12], 7);
  assert.equal(u.value[0], 2);
  assert.ok(agents[0]._leaf && !agents[SLOTS]._leaf);
  const v = attr.version;
  agents[1].motion[2] = .35;
  render(1);
  assert.equal(attr.version, v, 'door motion and light do not move the bus');
  near(u.value[5], .5); near(rooms.material.emissiveIntensity, .2);
  render(0, () => true);
  assert.ok(!rooms.visible && !rooms.count && u.value[2]);
  render(0, a => a !== agents[2]);
  assert.deepEqual(attr.updateRanges, [{ start: 0, count: 16 }]);
  assert.equal(rooms.boundingSphere.center.x, rooms.geometry.boundingSphere.center.x + 12);
  render(0, () => false);
  assert.equal(rooms.count, SLOTS);
  assert.deepEqual(attr.updateRanges, [{ start: 0, count: SLOTS * 16 }]);
  mine.at = { parent: scene, matrixWorld: new THREE.Matrix4().makeTranslation(-7, 10, 5) };
  mine.open = .75;
  render(0);
  assert.equal(attr.array[12], -7);
  assert.equal(u.value[2], .75);
  assert.equal(u.value[3], 2);
  assert.equal(rooms.count, SLOTS - 1);
  mine.at = null; mine.open = 0;
}
console.log('bus boarding ok');
