// 플레이어의 근무(public/jobs): 직업표와 메뉴가 맞고, 신고는 같은 때 같은 동네에서 같고, 경찰은 붙잡아 수갑을 채워 넘길 때까지 한 번만 보수를 받고, 퇴근하면 옷과 사람이 남지 않는다.
// Jobs the player can clock in to: menus agree with the table, calls are shared, an arrest pays exactly once and clocking out leaves nothing behind.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { ROLES, roleOf, callAt, packDuty, readDuty, choose, SLOT, CELL } from '../public/jobs/roles.js';
import { DUTY, KINDS } from '../public/quests/shift.js';

const json = f => JSON.parse(fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8')), en = json('i18n/en.json');

// ---- 표와 메뉴 ----
assert.deepEqual(Object.keys(ROLES).sort(), [...DUTY].sort());
for (const [name, list] of [['일감 창', json('data/world-static.json').questStatic.jobs], ['휴대폰', json('data/phone.json').t.jobs]]) {
  const ids = list.map(r => r[0]); assert.equal(new Set(ids).size, ids.length); for (const k of DUTY) assert.ok(ids.includes(k), `${name}: ${k}`); for (const k of ids) assert.ok(KINDS.includes(k), k);
}
for (const [occ, want] of [['경찰관', 'police'], ['소방관', 'fire'], ['시내버스 운전원', 'bus'], ['내과 전문 의사', 'doctor'], ['지하철 기관사', 'metro'], ['항공기 조종사', 'pilot'], ['응급구조사', 'amb'], ['제과원', null], ['', null], ['수의사', null], ['버스 정비원', null], ['소방 설비 기사', null]]) assert.equal(roleOf(occ), want, occ);

// ---- 신고 ----
{
  const t = 1.8e12, a = callAt('police', 100, 100, t), b = callAt('police', 650, 20, t + 100); assert.equal(a.id, b.id, '같은 동네의 두 사람에게 같은 신고'); assert.equal(a.x, b.x); assert.match(a.id, /^[0-9a-z]{6}$/);
  assert.notEqual(callAt('police', 100, 100, t + SLOT * 1000).id, a.id); assert.notEqual(callAt('police', 100 + CELL, 100, t).id, a.id);
  let due = 0; for (let i = 0; i < 2000; i++) { const k = callAt('police', i * CELL, 0, t); due += k.due; assert.ok(k.x >= i * CELL && k.x <= (i + 1) * CELL); } assert.ok(due > 1500 && due < 1700, `${due}`);
  assert.equal(choose([['a', 1], ['b', 3]], .1), 'a'); assert.equal(choose([['a', 1], ['b', 3]], .9), 'b');
  for (const r of DUTY) for (const s of [0, 1, 2]) { const w = packDuty(r, s, 'ab12cd'); assert.match('mw' + w, /^m([wdafp])([a-z0-9]{0,14})$/, '서버가 받는 표시'); assert.deepEqual(readDuty(w), { role: r, state: s, id: 'ab12cd' }); }
  for (const s of ['down', '', 'dtz1abcdef', 'dtp9']) assert.equal(readDuty(s), null);
}

// ---- 가짜 화면: 아래쪽 카드와 몸싸움 칸은 키로 누른다 ----
const keys = [], node = () => { const q = {}, n = { style: {}, get firstChild() { return q.first ||= node(); }, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, hidden: false, append() {}, remove() {}, setAttribute() {}, addEventListener() {}, querySelector: s => q[s] ||= node(), querySelectorAll: () => q.all ||= [1, 2, 3, 4].map(node) }; return n; };
globalThis.document = { head: node(), body: node(), createElement: node, getElementById: () => node(), activeElement: null };
globalThis.addEventListener = (t, f) => { if (t === 'keydown') keys.push(f); }; globalThis.removeEventListener = () => {};
const press = code => { let stop = false; const e = { code, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() { stop = true; } }; for (const f of keys) { if (stop) break; f(e); } };
const tick = () => new Promise(r => setImmediate(r));

function world() {
  const body = () => ({ size: 1, obj: new THREE.Object3D(), dispose() {}, step() {}, acts: { start: name => ({ g: { name } }) } }), person = new THREE.Object3D(), toasts = [], paid = [], runs = [], services = new Set();
  const st = { pos: new THREE.Vector3(0, 0, 0), mode: 'walk', yaw: 0, camYaw: 0, walkPhase: 0, seat: null, stay: null, metro: null, car: { pos: new THREE.Vector3(6, 0, 0), yaw: 0, speed: 0, hp: 100 } };
  const quests = { dutyNow: null, state: { jobsDone: {}, won: 0 }, duty(m) { this.dutyNow = m; }, finishJob: (kind, o) => { paid.push({ kind, ...o }); return { won: o.base + (o.tip || 0) }; } };
  const fleet = { currentId: 'sedan_c', sirenOn: false, selectVehicle(id) { this.currentId = id; }, toggleSiren() { this.sirenOn = !this.sirenOn; } };
  globalThis.__game = { avatar: { makeDouble: async () => body() }, getPerson: () => person, velVec: new THREE.Vector3(), quests, fleet, ensureQuests: async () => quests, ensureFleet: async () => fleet, toggleCar() { st.mode = st.mode === 'walk' ? 'drive' : 'walk'; }, streamer: { nearestRoad: (x, z) => ({ x, z: 0, dx: 1, dz: 0, w: 8 }) } };
  const dispatch = { nearest: k => ({ name: k === 'box' ? '시험지구대' : '시험경찰서', x: 900, z: 0, d: k === 'box' ? 10 : 900 }), add: s => { services.add(s); return () => services.delete(s); },
    call: o => { const run = { state: 'drive', o, left: 100, ag: { slot: 1, motion: new Float64Array(14) }, place: (a, b) => [st.pos.x + 8 + a, b], release() { run.state = 'end'; run.gone = true; }, aim() {}, goTo() {} }; runs.push(run); return run; } };
  const c = { THREE, scene: new THREE.Scene(), st, dispatch, agents: [], toast: t => toasts.push(t), coll: { push: () => false }, ground: () => 0, surf: () => 0, sample() {}, eachNear() {}, veil() {} };
  let t = 0; const go = async (sec, f) => { for (let i = 0; i < sec * 20 && !f?.(); i++) { t += .05; globalThis.__koopDuty?.step(.05); for (const s of [...services]) s.frame(.05, t, () => {}); st.seat?.(.05); if (i % 8 === 0) await tick(); } };
  return { c, st, toasts, paid, runs, services, quests, fleet, go };
}

const { createDuty } = await import('../public/jobs/duty.js');
// ---- 출근과 퇴근 ----
{
  const w = world(), d = globalThis.__koopDuty = createDuty(w.c); assert.equal(d.token, '');
  assert.equal(await d.start('police'), true); assert.equal(d.role, 'police'); assert.equal(d.now.unit, '시험지구대', '가장 가까운 거점이 소속'); assert.ok(w.st.costume?.dress); assert.equal(w.fleet.currentId, 'police_ev'); assert.equal(w.st.mode, 'drive'); assert.equal(d.token, 'dtp0');
  w.quests.dutyNow.on('off'); assert.equal(d.role, null); assert.equal(w.st.costume, null); assert.equal(w.st.duty, null); assert.equal(w.fleet.currentId, 'sedan_c', '타던 차로 돌아간다'); assert.equal(w.services.size, 0); assert.equal(w.quests.dutyNow, null); assert.equal(w.paid.length, 0);
  w.st.mode = 'fly'; assert.equal(await d.start('bus'), false, '날면서는 출근하지 못한다'); w.st.mode = 'walk';
  await d.start('police'); w.quests.dutyNow = { kind: 'taxi' }; await w.go(.2); assert.equal(d.role, null, '다른 일감을 받으면 근무가 끝난다'); assert.equal(w.quests.dutyNow.kind, 'taxi', '새 일감은 그대로');
}

// ---- 경찰: 날치기를 붙잡아 넘긴다 ----
const { pressure, pace, RULE, TALK } = await import('../public/jobs/police.js');
const { worth, SEC } = await import('../public/jobs/pay.js');
assert.ok(pressure(10, 15, true) > pressure(10, 15, false) && pressure(30, 15, true) < pressure(10, 15, true) && pressure(100, 15, true) < 0 && pressure(8, 0, true) > pressure(8, 9, true)); assert.ok(pace(0) < 5 && pace(99) === RULE.run[1], '플레이어(5 m/s)가 따라잡을 수 있다');
for (const lines of TALK) assert.deepEqual(lines.map(l => l[1]), [1, 0, -1]);
async function arrest({ fight = 9, roll = .99, act = null } = {}) {
  const w = world(), d = globalThis.__koopDuty = createDuty(w.c); await d.start('police'); w.st.mode = 'walk'; const J = d.now.job;
  d.now.wait = 1e9; const k = { id: 'abc123', slot: 1, x: 20, z: 5, roll: () => roll, kind: 'snatch', at: { x: 14, z: 5, y: 0, dx: 1, dz: 0 }, title: '', line: '' }; d.now.call = k; J.begin(k); assert.equal(d.token, 'dtp1abc123');
  const j = J.job, P = w.st.pos; let said = 0;
  for (let i = 0; i < 400 && J.job === j; i++) {
    const m = j.who; if (m && !w.st.seat) { const dx = m.x - P.x, dz = m.z - P.z, r = Math.hypot(dx, dz); if (r > 1.4) { const v = Math.min(.25 * 5, r - 1.2); P.x += dx / r * v; P.z += dz / r * v; } }
    if (j.hands && w.st.seat) { for (let n = 0; n < fight; n++) press('Space'); } else if (i % 3 === 0) press('KeyE');
    if (j.held && !said) { said = 1; if (act) { act(w, d, j); break; } const run = w.runs.at(-1); run.state = 'there'; run.o.onStop(run); }
    await w.go(.25);
  }
  return { w, d, J, j };
}
{
  const { w, d, J } = await arrest(); assert.equal(J.job, null); assert.equal(w.paid.length, 1, '한 번만'); assert.equal(w.paid[0].kind, 'police'); assert.equal(w.paid[0].base, worth('police', SEC.snatch())); assert.equal(d.count, undefined); assert.equal(d.now.count, 1); assert.equal(d.token, 'dtp2abc123', '방금 해결했다고 알린다');
  assert.equal(w.st.seat, null); d.now.wait = 1e9; await w.go(90); assert.equal(J.crew.list.length, 0, '데려가고 나면 아무도 남지 않는다'); assert.ok(w.runs.every(r => r.gone), '순찰차는 돌아간다'); assert.equal(d.token, 'dtp0'); assert.equal(w.paid.length, 1); d.stop('');
}
{ // 몸싸움에서 지면 달아나고, 다시 붙잡을 수 있다
  const { w, d } = await arrest({ fight: 0 }); assert.ok(w.toasts.some(t => t.includes('뿌리치고'))); assert.equal(w.paid.length, 0); d.stop(''); assert.equal(w.st.seat, null); assert.equal(w.st.costume, null);
}
for (const act of [(w, d) => d.stop(''), (w, d) => d.now.m.on('drop')]) { const { w, d } = await arrest({ act }); await w.go(1); assert.equal(w.paid.length, 0, '그만두면 보수가 없다'); assert.equal(w.st.seat, null); assert.ok(w.runs.every(r => r.gone)); d.stop(''); }
{ // 함께하기: 친구가 같은 신고를 먼저 해결했다
  const { w, d, J } = await arrest({ act: (w, d) => { d.now.call.id = 'zzzzzz'; } }); J.quit(); const k = { ...d.now.call, id: 'zzzzzz' }; d.now.call = k; J.begin(k); globalThis.__game.online = { duties: () => [{ name: '친구', text: 'dtp2zzzzzz' }, { name: '남', text: 'dtf2zzzzzz' }] };
  await w.go(2.5); assert.equal(d.now.call, null); assert.equal(w.paid.length, 1); assert.ok(w.toasts.some(t => t.startsWith('친구님이 함께 해결'))); d.stop('');
}

// ---- 버스: 이어지는 정류장 ----
{
  const { nextStops } = await import('../public/jobs/bus.js'), S = Array.from({ length: 12 }, (_, i) => ({ name: 's' + i, x: i * 400, z: 0, i })), q = nextStops(S, 1190, 30); assert.deepEqual(q.list.map(s => s.name), ['s3', 's4', 's5', 's6', 's7']); assert.ok(q.d < 35);
  assert.deepEqual(nextStops(S.filter(s => s.i !== 5), 1200, 0).list.map(s => s.i), [3, 4], '빠진 정류장을 건너뛰지 않는다'); assert.equal(nextStops([], 0, 0), null); S[4].x += 5000; assert.equal(nextStops(S, 1200, 0).list.length, 1, '너무 먼 정류장은 잇지 않는다');
}
// ---- 지하철: 확인할 때 ----
{
  const { checkAt, CHECKS } = await import('../public/jobs/metro.js'), { DWELL } = await import('../public/metro/metro-rail.js'); assert.equal((await import('../public/jobs/metro.js')).DWELL, DWELL, '정차 시간은 시간표와 같다');
  assert.equal(checkAt({ speed: 20, left: 900 }), null); assert.equal(checkAt({ speed: 20, left: 100 }), 'stop'); assert.equal(checkAt({ speed: 0, age: 2 }), 'door'); assert.equal(checkAt({ speed: 0, age: 7 }), 'go'); assert.deepEqual(CHECKS.map(c => c[0]), ['stop', 'door', 'go']);
}
// ---- 여객기: 접근 자리 ----
{
  const { approach, onRunway, FINAL } = await import('../public/jobs/pilot.js'), { airports, point } = await import('../public/airports/layout.js');
  for (const f of airports) for (const r of f.strips) {
    const a = approach(f, r, () => f.y), [mx, mz] = point(r, r.length / 2), fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw), dx = mx - a.x, dz = mz - a.z, n = Math.hypot(dx, dz);
    assert.ok((fx * dx + fz * dz) / n > .9999, `${f.code} ${a.name} 활주로를 바라본다`); assert.ok(Math.abs(n - r.length / 2 - FINAL) < 1); assert.ok(a.y - f.y > 300 && a.y - f.y < 450);
    assert.ok(onRunway(f, mx, mz)); assert.ok(!onRunway(f, a.x, a.z));
  }
  const f = airports[0], r = f.strips[0], [x] = point(r, -3000), hill = (px, pz) => Math.hypot(px - point(r, -3000)[0], pz - point(r, -3000)[1]) < 900 ? 900 : f.y; assert.ok(Number.isFinite(x)); assert.equal(approach(f, r, hill).name, r.high, '산이 있는 쪽을 피한다');
}
// ---- 응급실 ----
{
  const { CASES } = await import('../public/jobs/doctor.js'); assert.equal(new Set(CASES.map(c => c[0])).size, CASES.length);
  for (const [say, find, opts] of CASES) { assert.equal(opts.length, 3); assert.equal(new Set(opts).size, 3); for (const s of [say, find, ...opts]) assert.ok(en[s], s); }
}
// ---- KTX: 달리는 동안의 확인 ----
{
  for (const [occ, want] of [['KTX 기관사', 'ktx'], ['응급헬기 기장', 'air'], ['견인차 기사', 'tow'], ['어부', 'fish'], ['항공기 기장', 'pilot'], ['지하철 기관사', 'metro']]) assert.equal(roleOf(occ), want, occ);
  const { midAt, FAST } = await import('../public/jobs/metro.js'), L = 40000, v = 80, at = k => midAt(L * k + 1, L, v)?.[0]; assert.equal(at(.22), 'alert'); assert.equal(at(.52), 'neutral'); assert.equal(at(.4), undefined);
  assert.equal(midAt(L * .22 + v * FAST.answer + 1, L, v), null, '늦으면 놓친다'); assert.equal(midAt(1200, 5000, v), null, '짧은 구간에는 없다'); assert.equal(midAt(L * .22 + 1, L, 5), null);
}
// ---- 견인차: 고리와 차의 끝 ----
{
  const { gripOf, RULE: T } = await import('../public/jobs/tow.js'), w = { x: 0, z: 0, yaw: 0, len: 4.6 }, f = gripOf([0, 3], 0, w), b = gripOf([0, -3], Math.PI, w);
  assert.equal(f.nose, 1); assert.equal(b.nose, -1); assert.ok(Math.abs(f.d - .7) < 1e-9 && f.d < T.reach); assert.ok(f.skew < 1e-6 && b.skew < 1e-6, '앞뒤 어느 쪽을 보든 나란하면 된다'); assert.ok(gripOf([0, 3], Math.PI / 2, w).skew > T.skew, '가로로 대면 걸지 못한다'); assert.ok(gripOf([0, 9], 0, w).d > T.reach);
}
// ---- 응급헬기: 갈 병원과 시간 ----
{
  const { hospitalFor, limit } = await import('../public/jobs/air.js'), rows = json('data/bases/heli.json').heli.map(([name, x, z, kind, all]) => ({ name, x, z, kind, all: !!all })), q = rows[3], got = hospitalFor(rows, q.x + 5, q.z, false);
  assert.ok(got.d <= 5.01 && rows.length > 5); const n = hospitalFor(rows, 0, 0, true); assert.ok(n === null || n.d >= hospitalFor(rows, 0, 0, false).d, '밤에는 뜨는 병원이 더 적다'); assert.equal(hospitalFor([], 0, 0, false), null); assert.ok(limit(9000) > limit(3000) && limit(0) > 60);
}
// ---- 어부: 줄 감기와 바다로 트인 쪽 ----
{
  const { wind, seaward } = await import('../public/jobs/fish.js'), play = wait => { const s = { k: 0, t: 0, slip: 0 }; let t = 0, r = ''; for (; t < 120 && r !== 'done'; t += .05) r = wind(s, .05, wait(s, t) ? 1 : 0, 0, Math.sin(t * 1.3)); return { ...s, sec: t, r }; };
  const careful = play(s => s.t < .6), greedy = play(() => true); assert.equal(careful.r, 'done'); assert.equal(careful.slip, 0, '팽팽할 때 쉬면 미끄러지지 않는다'); assert.ok(careful.sec < 30, `${careful.sec}`); assert.ok(greedy.slip > 3, '마구 누르면 미끄러진다');
  const s = { k: .5, t: .9, slip: 0 }; wind(s, .05, 0, 1); assert.ok(s.t < .45, '풀어 주면 줄이 느슨해진다');
  const open = seaward(0, 0, (x, z) => z > -40); assert.ok(open && Math.cos(open.a) > 0); assert.equal(seaward(0, 0, (x, z) => Math.hypot(x, z) < 120), null, '막힌 물가');
}
{ // 새 일은 신고가 없을 때 퇴근해도 장면에 아무것도 남기지 않는다
  for (const r of ['tow', 'fish', 'air']) { const fetch0 = globalThis.fetch; globalThis.fetch = async () => ({ json: async () => json('data/bases/heli.json') }); globalThis.document.baseURI = 'http://localhost/'; const w = world(), n = w.c.scene.children.length, d = globalThis.__koopDuty = createDuty(w.c); assert.equal(await d.start(r), true, r); await w.go(1); d.stop(''); assert.equal(d.role, null); assert.equal(w.st.costume, null); assert.equal(w.services.size, 0); assert.equal(w.c.scene.children.length, n, r); assert.equal(w.paid.length, 0); globalThis.fetch = fetch0; }
}
// ---- 도중에 끝나는 근무 ----
{ // 체포되면 근무가 끝난다. 부서진 내 차는 퇴근해도 고쳐져 있지 않고, 하늘에서 퇴근하면 헬기를 그대로 몬다
  const w = world(), d = globalThis.__koopDuty = createDuty(w.c), F = w.fleet; F.remember = () => ({ id: F.currentId, hp: w.st.car.hp }); F.recall = o => { F.currentId = o.id; w.st.car.hp = o.hp; }; F.siren = on => { F.sirenOn = on; };
  w.st.car.hp = 31; await d.start('police'); assert.equal(w.st.car.hp, 100); F.siren(true); w.st.stay = { id: 'custody1' }; await w.go(.2); assert.equal(d.role, null); assert.equal(F.currentId, 'sedan_c'); assert.equal(w.st.car.hp, 31, '공짜로 고쳐지지 않는다'); assert.equal(F.sirenOn, false);
  w.st.stay = null; const fetch0 = globalThis.fetch; globalThis.fetch = async () => ({ json: async () => json('data/bases/heli.json') }); await d.start('air'); w.st.mode = 'drive'; w.st.car.agl = 120; d.stop(''); assert.equal(F.currentId, 'heli', '하늘에서 차로 바뀌지 않는다'); globalThis.fetch = fetch0;
}
{ // 기관사: 종점에서 끝나거나 도중에 운전실을 떠나면 지나온 역만큼 받는다
  const { create, DWELL } = await import('../public/jobs/metro.js');
  for (const [how, want] of [['leave', 1], ['terminus', 2]]) {
    const done = [], w = world(), ride = { cab: true, speed: 20, age: 0, index: 0, distance: 1400 }, order = [{ name: '가' }, { name: '나' }, { name: '다' }], t = w.st.metro = { station: {}, ride, run: { order, tracks: [{ length: 1500 }, { length: 1500 }] } };
    const J = create(w.c, { me: () => w.st.pos, here() {}, show() {}, done: o => done.push(o) }, 'metro'); J.step(.1); J.step(.1); assert.equal(J.run.live, true);
    Object.assign(ride, { index: 1, speed: 20, distance: 10 }); J.step(.1); assert.equal(J.run.stops, 1); if (how === 'terminus') Object.assign(ride, { index: 2, speed: 0, age: 60 }); else ride.cab = false;
    J.step(.1); J.step(.1); assert.equal(done.length, 1, how); assert.equal(done[0].base, Math.round(worth('metro', want * (25 + DWELL)) * .4 / 100) * 100, how); assert.match(done[0].text, new RegExp(`${want}개 역 운행, 확인 0/${want * 3}`));
  }
}
{ // 버스: 다른 노선을 고르면 다닌 정류장만큼 받고 다른 노선이 온다
  const { create } = await import('../public/jobs/bus.js'), shown = [], done = [], w = world(), line = (no, z) => ({ no, name: '노선', id: no, r: { stops: Array.from({ length: 8 }, (_, i) => ({ name: no + i, x: i * 300, z, i })) } }); w.c.routes = () => [line('101', 0), line('202', 40)];
  const J = create(w.c, { me: () => w.st.pos, show: m => shown.push(m), done: o => done.push(o), lost() {}, say() {} }); J.start(); J.step(.1); const a = J.run.key; shown.at(-1).acts.find(x => x[0] === 'other')[2](); assert.notEqual(J.run.key, a); assert.equal(done.length, 0);
}
for (const R of Object.values(ROLES)) assert.equal(typeof (await R.module()).create, 'function', R.name);
console.log('player duty OK');
process.exit(0);
