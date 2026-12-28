// 같은 버스에 함께 타기(public/traffic-ext/shared-bus.js): 두 기기가 각자 도는 길에서 한 사람이 탄 버스를 다른 기기도 같은 자리에서 본다.
// 신호에 넣고 푸는 값, 버스 찾기, 끌려 움직이기, 문, 이끄는 사람이 내릴 때 넘겨받기, 문 앞의 사람 기다리기를 화면 없이 확인한다.
import assert from 'node:assert/strict';
import { createSharedBus, lineOf, packSpot, read, unpackSpot, write } from '../public/traffic-ext/shared-bus.js';
import { FLOOR, doorPoint } from '../public/traffic-ext/bus-doors.js';
import { createCompany } from '../public/traffic-ext/bus-cabin.js';
import { CITY } from '../public/traffic-ext/bus-interior.js';
const near = (a, b, e = 1e-6, why = '') => assert(Math.abs(a - b) <= e, `${why} ${a} !== ${b}`);

// 신호: 서버가 받는 꾸밈 토큰은 16자까지, 숫자는 -100까지다
const T = write({ kind: 'greenBus', owner: 'abc123', nth: 'z', line: lineOf('서초09', '방배역') });
assert.match('mb' + T, /^[a-z0-9]{16}$/);
assert.deepEqual(read(T), { kind: 'greenBus', tag: '0abc123z', owner: '0abc123', line: lineOf('서초09', '방배역') });
assert.equal(read('9' + T.slice(1)), null); assert.equal(read(''), null);
for (const s of [{ x: -.75, z: 4.28, y: 0, turn: 1 }, { x: 1.1, z: -5.6, y: .24, turn: 0, seated: true }, { x: 1.46, z: 7.5, y: 1.95, turn: -3 }]) for (const doors of [true, false]) {
  const v = packSpot(s, doors), u = unpackSpot(JSON.parse(JSON.stringify(v))); assert(v < 0 && v >= -100);
  near(u.x, s.x, .016); near(u.z, s.z, .026); near(u.y, s.y, .07); assert.equal(u.doors, doors); assert.equal(u.seated, !!s.seated); if (!s.seated) near(Math.sin(u.turn - s.turn), 0, .2);
}
assert.equal(unpackSpot(1.2), null);

// 동쪽으로 뻗은 길 하나에 버스들
const line = { showNo: '143', showName: '정릉' };
function device(at, active = true) {
  const e = { pts: [0, 0, 2000, 0], cumLen: [0, 2000], L: 2000, w: 12, b: 1, stopS: 0 }, st = { pos: { x: 300, y: 0, z: 8 }, yaw: 0, mode: 'walk' }, w = { t: 0, rider: null, trip: null, spawned: 0 };
  const fleet = at.map((x, slot) => ({ isBus: 1, kind: 'bus', active: active && x != null, slot, spawnN: 1, krt: slot ? 1 : 0, edge: x == null ? null : e, len: 11, wid: 2.5, lo: 3, doorAt: null, waitUntil: 0, _dw: 0, im: { instanceMatrix: { array: new Float32Array(16 * at.length) } }, motion: Float64Array.of(x ?? 0, 0, 0, 0, x ?? 0, 0, 3, 1, 0, Math.PI / 2, 0, 0, 0, 0, 0, 0) }));
  const draw = ag => { const m = ag.motion; ag.im.instanceMatrix.array.set([m[8], 0, -m[7], 0, 0, 1, 0, 0, m[7], 0, m[8], 0, m[4], m[5], m[6], 1], ag.slot * 16); };
  const c = { st, now: () => w.t, fleet: () => fleet, rider: () => w.rider, trip: () => w.trip, routes: () => [line, { showNo: '7', showName: 'x' }], no: a => c.routes()[a.krt].showNo, name: a => c.routes()[a.krt].showName, unseen: () => true, inShot: () => false, busLine() {},
    eachNear: (x, z, f) => f(e), sample: (_, [s], o) => { o[0] = s; o[1] = 0; o[2] = 1; o[3] = 0; },
    spawnAgent(a, x, z, n, r, k, [q, s]) { w.spawned++; Object.assign(a, { active: true, edge: q, spawnN: a.spawnN + 1 }); a.motion.fill(0); a.motion[4] = s; a.motion[0] = s; return true; } };
  const use = f => { globalThis.__game = { traffic: { dispatch: { draw, surf: () => 0 } } }; return f(); };
  for (const a of fleet) draw(a);
  const B = createSharedBus(c);
  // 교통이 하는 일: 문이 닫혀 있고 남이 이끌면 yard에 맡기고, 아니면 스스로 달린다
  const traffic = dt => { w.t += dt; for (const a of fleet) { if (!a.active) continue; const m = a.motion; if (m[2] > 0) { m[2] = Math.max(0, m[2] - dt); if (!m[2]) a.doorAt = null; m[1] = 0; } else if (a.yard) a.yard.drive(a, m, dt); else { m[1] = 8; m[0] += 8 * dt; m[4] = m[0]; m[6] = a.lo; } draw(a); } };
  return { B, fleet, w, st, e, traffic, use, ride(a) { w.rider = a; w.trip = a && { bus: a, stops: 0, spot: { x: .9, z: -2, y: 0, seated: true } }; } };
}
const as = (id, t) => ({ id, key: id, bus: read(t.token), ...t.pose, v: 8, spot: unpackSpot(t.speed) });
const A = device([300, 500]), C = device([null, 900]), dt = .1;
A.ride(A.fleet[0]);
let far = 0, held = null;
const step = (n, both = false) => { for (let i = 0; i < n; i++) {
  A.use(() => A.traffic(dt)); C.use(() => C.traffic(dt));
  const a = A.B.token('aaa'), c = C.B.token('ccc');
  A.use(() => A.B.update(dt, c ? [as('ccc', c)] : [], 'aaa')); C.use(() => C.B.update(dt, a ? [as('aaa', a)] : [], 'ccc'));
  held = [...C.B.buses.values()][0]; if (held?.ag && a) far = Math.max(far, Math.hypot(held.ag.motion[4] - A.fleet[0].motion[4], held.ag.motion[6] - A.fleet[0].motion[6]));
} };
step(20); far = 0; step(40);
assert(held?.ag, 'no bus was found for the other player'); assert.equal(C.w.spawned, 1); assert.equal(held.ag.krt, 0, 'the same line, so the same body and paint');
assert(far < 1, `the bus is ${far} m away from the real one`); assert.equal(held.ag.edge, C.e); near(held.ag.lo, 3, .1);
{ const s = { x: .9, z: -2, y: 0, turn: 0, seated: true }, p = C.use(() => C.B.place(held.tag, s)); near(p.x, held.ag.motion[4] - 2, .01); near(p.y, FLOOR, .01); near(p.z, held.ag.motion[6] - .9, .01); }

// 문: 저쪽에서 열리면 여기서도 열리고, 떠나면 닫힌다
A.fleet[0].motion[2] = 5; A.fleet[0].doorAt = 1; const v = as; C.use(() => { const t = A.B.token('aaa'), r = { ...v('aaa', t), v: 0 }; C.B.update(dt, [r], 'ccc'); });
assert(held.ag.motion[2] > 10 && held.ag.doorAt != null, 'the doors stay shut'); step(5); A.fleet[0].motion[2] = 0; A.fleet[0].doorAt = null; step(3); assert.equal(held.ag.motion[2], 0); assert.equal(held.ag.doorAt, null);

// 여기 사람도 탄다. 이끌던 사람이 내리면 이 기기가 이어서 몰고, 저쪽 버스가 따라온다
C.ride(held.ag); step(10); assert(A.B.buses.size === 1 && C.B.buses.size === 1, 'one ride, not two');
assert.equal([...A.B.buses.values()][0].leads, true); assert.equal(held.leads, false);
const x0 = held.ag.motion[4]; A.ride(null); step(12); assert.equal(held.leads, true); assert.equal(held.ag.yard, null, 'it does not drive on by itself');
assert(held.ag.motion[4] > x0 + 6); near(A.fleet[0].motion[4], held.ag.motion[4], 1.7, 'the first device follows now');
C.ride(null); step(3); assert.equal(C.B.buses.size, 0); assert.equal(A.B.buses.size, 0); assert.equal(A.fleet[0].yard, null); assert.equal(A.fleet[0].way, null);

// 문 앞까지 온 사람을 기다린다. 끝없이 기다리지는 않는다
{ const D = device([300]); D.ride(D.fleet[0]); D.B.token('ddd'); const a = D.fleet[0]; a.motion[2] = 2; a._dw = 4; a.doorAt = 0; const [x, z] = doorPoint(a, 0, 3); let t = 0;
  while (a.motion[2] > 0 && t < 60) { D.use(() => { D.traffic(dt); D.B.update(dt, [], 'ddd', [{ x, y: 0, z }]); }); t += dt; } assert(t > 8 && t < 20, `held for ${t} s`); }

// 실내: 다른 플레이어가 앉은 자리는 찼고, 그 자리에 있던 승객은 다른 자리로 간다
{ const K = createCompany(5, .7), s = CITY.SEATS.find(q => K.taken(q)), n = K.list.length; K.share([{ x: s.x, z: s.z, y: s.y, seated: true }]); assert(K.taken(s)); assert(!K.list.some(q => q.seat === s)); assert(K.list.length >= n - 1);
  for (let i = 0; i < 200; i++) K.step(.1, 0, null); assert(!K.list.some(q => q.mode === 'walk')); K.share([]); assert(!K.taken(s)); }
console.log('shared bus: signal, following, doors, handover, waiting and seats passed');
