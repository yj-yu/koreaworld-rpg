// 쫓기다 쓰러진 플레이어의 연행(public/traffic-ext/custody-ambulance.js): 한 팀이 남고, 구급차가 병원 대신 경찰서로 가고, 순찰차가 앞장선다.
// 어떤 끝이든 벌금은 한 번, 누운 사람은 남지 않고, 아무도 닿지 못해도 병원이 아니라 유치장에서 깨어난다.
// A player who collapses while chased: one team stays, the ambulance drives to the police station behind the patrol car, and every ending pays once.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createService } from '../public/traffic-ext/custody.js';
import { createService as createAmbulance } from '../public/traffic-ext/ambulance.js';
import { pace, inTracks, createTrail } from '../public/traffic-ext/custody-ambulance.js';
import { casualties as CA, createCasualties, TREATED, ARREST } from '../public/life/casualties.js';

globalThis.document ??= { baseURI: 'http://x/', body: null, head: null, getElementById: () => null };
const warned = []; console.warn = (...a) => warned.push(a); // 유치장의 방은 화면 없이 만들 수 없다

// ---- 앞장선 차와 뒤따르는 차의 간격 ----
{
  assert.deepEqual(pace(-5, 10, 10), { lead: null, back: 0 }, '순찰차가 앞에 나올 때까지 구급차가 기다린다'); assert.equal(pace(-5, 10, 10, 99).back, null, '끝없이 기다리지는 않는다');
  assert.deepEqual(pace(35, 20, 20), { lead: null, back: null }, '알맞은 간격에서는 둘 다 최고 속도'); assert.equal(pace(200, 20, 5).lead, 0, '너무 벌어지면 순찰차가 선다');
  // 앞차는 20 m/s, 신호 하나에 구급차가 10초 묶여도 다시 붙고 들이받지 않는다
  let a = 20, b = 0, va = 0, vb = 0, near = 99, far = 0; for (let t = 0; t < 120; t += .1) {
    const p = pace(a - b, va, vb, 99); va = Math.min(va + .3, 20, p.lead ?? 20); vb = t > 20 && t < 30 ? 0 : Math.max(vb - .6, Math.min(vb + .3, 20, p.back ?? 20)); a += va * .1; b += vb * .1; near = Math.min(near, a - b); far = Math.max(far, a - b);
  }
  assert.ok(near > 7 && far < 110 && a - b < 60, `가까이 ${near.toFixed(1)} m, 멀리 ${far.toFixed(1)} m, 끝 ${(a - b).toFixed(1)} m`); assert.ok(b > 1500, '빠르게 간다');
  const e = {}, dead = { dead: true }, own = new Map([[e, 'own']]); assert.equal(inTracks(new Map([[e, 'lead']]), own).get(e), 'lead'); assert.equal(inTracks(new Map([[e, dead]]), own).get(e), 'own'); assert.equal(inTracks(new Map(), null).get(e), undefined);
}
// ---- 앞차의 자국: 되돌아가는 길에서 바로 옆을 스쳐도 아직 뒤따르는 중이다 ----
{
  const at = (x, z, tx = 1) => { const m = new Float64Array(16); m[4] = x; m[6] = z; m[7] = tx; return m; }, T = createTrail(); assert.equal(T.gap(at(0, 0)), null);
  T.add(20, 0); assert.equal(T.gap(at(0, 0)), 20); assert.equal(T.gap(at(30, 0)), -10, '아직 앞에 나오지 못했다');
  for (let x = 22; x <= 100; x += 2) T.add(x, 0); for (let z = 2; z <= 6; z += 2) T.add(100, z); for (let x = 98; x >= 10; x -= 2) T.add(x, 6);
  assert.ok(Math.abs(T.gap(at(10, 0)) - (10 + 80 + 6 + 90)) < 1, '유턴한 앞차가 옆에 있어도 길을 따라 잰다'); assert.ok(Math.abs(T.gap(at(60, 0)) - 136) < 1); assert.ok(T.gap(at(98, 3)) < 100); assert.equal(T.gap(at(400, 300)), null, '다른 길로 갔다');
}

// ---- 가짜 구급차와 함께 처음부터 끝까지 ----
const tick = () => new Promise(r => setImmediate(r)), station = { kind: 'police', name: '시험경찰서', x: 900, z: 30 };
function world({ rescue = true, by = '' } = {}) {
  const body = () => ({ size: 1, obj: new THREE.Object3D(), dispose() {}, step() {}, acts: { start: name => ({ g: { name } }), stop() {} } }), person = new THREE.Object3D();
  const st = { pos: new THREE.Vector3(10, 0, 9), mode: 'walk', yaw: 0, walkPhase: 0, metro: null, seat: null, stay: null }, toasts = [], calls = [];
  globalThis.__game = { avatar: { makeDouble: async () => body() }, getPerson: () => person, velVec: new THREE.Vector3(), st };
  CA.setHp('player', 100); CA.hurt('player', 200, by); const e = CA.collapse({ who: 'player', key: 'player', pos: { x: 10, y: 0, z: 9, yaw: .5 } });
  const run = { state: 'drive', left: 50, ag: { active: true, len: 5, wid: 2, motion: new Float64Array(16) }, place: (s, a) => [16 + a, 9 - s], release() { this.state = 'end'; } }, amb = { e, run, end: false, held: null, loaded: false };
  const dispatch = { nearest: k => k === 'police' ? station : null, call: o => { calls.push(o); return null; }, adopt: () => null, rescue: { jobs: rescue ? [amb] : [], hold(job, held) { job.held = held; } } };
  const S = createService({ THREE, scene: new THREE.Scene(), st, dispatch, toast: t => toasts.push(t), agents: [], coll: { push: () => false }, surf: () => 0, sample() {}, eachNear() {}, veil() {}, spawnAgent: () => false });
  let paid = 0; const go = async (sec, f) => { for (let i = 0; i < sec * 20 && !f?.(); i++) { S.frame(.05, i * .05, () => {}); if (S.busy) st.seat?.(.05); if (i % 10 === 0) await tick(); } };
  assert.equal(S.arrest(1, { fine: 50000, settle: () => paid++ }), true);
  // 구급차가 하는 일을 차례로
  const load = async () => { CA.claim(e.id, 'amb'); run.state = 'there'; await go(4); CA.treat(e.id, 'amb'); await go(2); amb.loaded = true; await go(1); }, board = () => { CA.finish(e.id, 'amb', { away: true }); amb.held.boarded(amb); };
  return { S, st, e, amb, run, toasts, calls, go, load, board, get paid() { return paid; }, done(name) { assert.equal(S.busy, false, name + ': 끝난다'); assert.equal(paid, 1, name + ': 벌금은 한 번'); assert.equal(CA.of('player'), null, name + ': 누운 사람이 남지 않는다'); assert.equal(st.seat, null, name); assert.equal(st.stay, null, name); assert.equal(S.crew.members?.length || 0, 0, name); S.dispose(); assert.equal(paid, 1, name); } };
}
{ // 구급차에 실려 경찰서까지. 순찰차를 못 구해도 구급차는 떠난다
  const w = world(); await w.go(6); assert.ok(w.S.job.down); assert.equal(w.S.job.crew.length, 2, '두 사람이 남는다'); assert.equal(w.st.seat, null, '아직 누워 있다'); assert.equal(w.S.tended, true, '수배가 저절로 식지 않는다');
  assert.equal(w.amb.held.base, station, '병원 대신 경찰서'); assert.ok(w.calls.length && w.calls.every(c => c.kind === 'police'), '함께 온 차가 없으면 한 대 부른다');
  await w.go(2); assert.match(w.S.job.words, /체포합니다/, '누운 채로 권리를 듣는다'); await w.go(25, () => /변호인/.test(w.S.job.words)); assert.match(w.S.job.words, /변호인/); await w.load(); w.board(); assert.ok(w.S.job.leave); assert.ok(!w.S.job.off, '출발하기 전에는 건너뛸 수 없다'); let t = 0; while (!w.amb.held.ready() && t < 40) { await w.go(1); t++; } assert.ok(t < 30, '순찰차를 한없이 기다리지 않는다'); assert.ok(w.S.job.off, '출발하면 건너뛸 수 있다');
  await w.go(5); assert.ok(w.S.busy && w.paid === 0, '가는 중'); w.amb.held.arrived('there', w.run); await w.go(2); assert.ok(w.S.job.cuffed && w.st.seat, '구급차 옆에 수갑을 차고 선다'); assert.ok(w.S.job.crew.length >= 1, '경찰관이 곁에');
  await w.go(150, () => !w.S.busy); w.done('도착'); assert.equal(w.run.state, 'end', '구급차는 돌아간다'); assert.ok(CA.hp('player') >= TREATED);
}
for (const [name, at] of [['누워 있을 때 건너뛰기', 3], ['실린 뒤 건너뛰기', 0]]) {
  const w = world(); await w.go(at || 2); if (!at) { await w.load(); w.board(); await w.go(2); } w.S.job.skip = true; await w.go(8, () => !w.S.busy); w.done(name); assert.ok(CA.hp('player') >= TREATED, name);
}
{ // 그 자리에서 치료받고 일어나면 걸어서 가는 연행으로
  const w = world(); await w.go(3); CA.claim(w.e.id, 'amb'); CA.treat(w.e.id, 'amb'); await w.go(1); CA.finish(w.e.id, 'amb'); await w.go(14, () => w.S.job?.cuffed); assert.ok(w.S.job?.cuffed, '일어난 뒤 수갑'); assert.equal(w.S.job.down, false); w.S.job.skip = true; await w.go(8, () => !w.S.busy); w.done('일어남');
}
{ const w = world(); await w.go(3); CA.drop('player'); await w.go(2, () => !w.S.busy); w.done('권능으로 떠남'); }
{ const w = world(); await w.go(3); await w.load(); w.board(); w.amb.held.arrived('lost'); await w.go(2, () => !w.S.busy); w.done('차에서 사라짐'); }

// ---- 경찰관에게 맞아 쓰러지면 구급차 없이 바로 연행한다 ----
{
  const w = world({ by: 'police' }), J = w.S.job; assert.equal(w.e.felled, 'police'); assert.ok(J.beaten && !J.down, '구급차 연행이 아니다'); await w.go(.2);
  assert.equal(CA.of('player'), null, '구급차가 맡을 사람이 남지 않는다'); assert.ok(w.st.seat && w.st.stay); assert.equal(w.amb.held, null); assert.ok(CA.hp('player') > 0 && CA.hp('player') < TREATED, '다친 채로 간다'); assert.ok(!J.off, '출발하기 전에는 건너뛸 수 없다');
  const body = globalThis.__game.getPerson(), top = () => new THREE.Vector3(0, 1.7, 0).applyQuaternion(body.quaternion), face = () => new THREE.Vector3(0, 0, 1).applyQuaternion(body.quaternion).y;
  assert.ok(face() > .99 && top().y < .01, '등을 대고 누워 있다'); const feet = body.position.clone(), head = top(); assert.ok(Math.hypot(feet.x - 10 - Math.sin(.5) * .9, feet.z - 9 - Math.cos(.5) * .9) < .01, '누운 자리 그대로');
  await w.go(20, () => J.floor.roll >= 1); assert.ok(face() < -.99, '엎어 놓는다'); assert.ok(top().distanceTo(head) < .01 && body.position.distanceTo(feet) < .15, '머리와 발은 제자리'); assert.ok(!J.cuffed);
  await w.go(20, () => J.cuffed); assert.equal(J.cuffs, 'cuffed_back'); let prev = top().y, jump = 0; await w.go(20, () => { jump = Math.max(jump, Math.abs(top().y - prev)); prev = top().y; return J.lie <= 0; }); await w.go(.1); assert.ok(top().y > 1.69, '일으켜 세운다'); assert.ok(jump < .35, `몸이 튀지 않는다: ${jump}`);
  assert.match(J.words, /👮/, '권리를 알린다'); await w.go(3); assert.ok(w.calls.every(c => c.kind === 'police')); w.S.job.skip = true; await w.go(8, () => !w.S.busy); w.done('맞아 쓰러짐');
}
{ // 마지막 한 대만 따진다. 차, 폭발, 경찰특공대는 비어 있다. 너무 오래 안 오면 구급차를 부른다
  const C = createCasualties(), fall = () => C.collapse({ who: 'player', key: 'player', pos: { x: 0, y: 0, z: 0, yaw: 0 } }); C.hurt('player', 90, 'police'); C.hurt('player', 90); let e = fall(); assert.equal(e.felled, ''); assert.equal(C.forPolice(e), false); C.drop('player');
  C.hurt('player', 90); C.hurt('player', 14, 'police'); C.hurt('player', 50); e = fall(); assert.equal(e.felled, 'police'); assert.equal(C.forPolice(e), true); C.step(ARREST + 1); assert.equal(C.forPolice(e), false); C.drop('player'); C.hurt('player', 200); assert.equal(fall().felled, '', '지난 일은 잊는다');
}
{ const w = world({ by: 'police' }), J = w.S.job; CA.claim(w.e.id, 'amb'); await w.go(1); assert.ok(J.down && w.amb.held, '구급차를 따라 간다'); CA.drop('player'); await w.go(2, () => !w.S.busy); w.done('구급대가 먼저'); }

// ---- 아무도 닿지 못하면 병원이 아니라 유치장 ----
{
  const C = globalThis.__koopCasualties = createCasualties(), st = { mode: 'walk', pos: new THREE.Vector3(), camYaw: 0, camDist: 5, seat: null }, custody = { job: { down: true } };
  const S = createAmbulance({ THREE, scene: new THREE.Scene(), st, dispatch: { why: '', custody, free: () => false, bases: () => [], nearest: () => null, call: () => null }, toast() {}, agents: [], coll: { push: () => false, hits: () => false, roofAt: () => 0, roadAt: () => 0 }, surf: () => 0, ground: () => 0, night: () => 0, asset: p => p, veil() {} });
  const e = C.collapse({ who: 'player', key: 'player', pos: { x: 0, y: 0, z: 0, yaw: 0 } }); S.frame(.05, .05, () => {}); for (let i = 0; i < 400 && !custody.job.skip; i++) { C.step(1); }
  assert.equal(custody.job.skip, true); assert.equal(C.of('player'), e, '옮기는 일은 연행이 맡는다'); S.dispose();
}
console.log('custody ambulance ok: spacing, one team, station instead of hospital, skip, up on the spot, left, nobody could come'); process.exit(0);
