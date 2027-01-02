// 구급차 출동(public/traffic-ext/dispatch.js, emergency-crew.js, ambulance.js, ambulance-kit.js):
// 설 자리와 갈 길, 벽을 돌아 걷기, 뒷문을 잘라 여는 형상, 도착부터 병원으로 떠날 때까지의 순서.
// Emergency dispatch: where it stops, the way there, walking round walls, the rear doors cut from the baked van, and the whole visit.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { stopsNear, routesTo, createDispatch } from '../public/traffic-ext/dispatch.js';
import { clear, findPath } from '../public/traffic-ext/emergency-crew.js';
import { cutRear, createStretcher, BED, FLOOR, GRIP, LEAF } from '../public/traffic-ext/ambulance-kit.js';
import { createService } from '../public/traffic-ext/ambulance.js';
import { witness } from '../public/life/witness.js';
import { createCasualties } from '../public/life/casualties.js';

// ---- 길: 동쪽으로 뻗은 두 토막과 곁길 하나 ----
const road = (id, u, v, x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L; return { id, u, v, L, w: 6, x0, z0, dx0: dx, dz0: dz, dx1: dx, dz1: dz }; };
const sample = (e, i, o) => { const s = i[0]; o[0] = e.x0 + e.dx0 * s; o[1] = e.z0 + e.dz0 * s; o[2] = e.dx0; o[3] = e.dz0; };
const A = road(0, 1, 2, 0, 0, 200, 0), B = road(1, 2, 3, 200, 0, 400, 0), side = road(2, 4, 2, 200, -150, 200, 0), away = road(3, 2, 5, 200, 0, 200, 150), roads = [A, B, side, away];
{
  const [e, s] = stopsNear({ x: 300, z: 6 }, roads, sample, { along: -7, min: 3.2, reach: 90 })[0];
  assert.equal(e, B); assert.ok(Math.abs(s - 107) <= 2, `7 m past the patient, stops at ${s}`);
  assert.equal(stopsNear({ x: 300, z: 900 }, roads, sample, { reach: 90 }).length, 0, '길에서 너무 멀다');
  const tree = routesTo(B, 107, roads);
  assert.equal(tree.get(A).n, B); assert.equal(tree.get(A).d, 107); assert.ok(tree.has(side)); assert.ok(!tree.has(away), '거꾸로 갈 수 없는 길');
  assert.ok(!routesTo(B, 107, roads, a => a === side).has(side), '금지된 회전');
}

// ---- 출동 한 번: 부르고, 달리고, 서고, 떠난다 ----
const doc = globalThis.document; globalThis.__game = {};
function dispatchFixture() {
  const ag = { kind: 'ambulance', active: false, motion: new Float64Array(16), len: 5.3 }, ended = [], P = { x: 300, y: 0, z: 6 };
  const D = createDispatch({
    THREE, scene: new THREE.Scene(), st: { pos: P }, agents: [ag], sample, eachNear: (x, z, fn) => roads.forEach(fn), surf: () => 0, ground: () => 0, ready: () => true, closed: () => true,
    unseen: () => true, canRetire: () => true, rider: () => null, barNow() {},
    spawnAgent(a, px, pz, n, _, __, [e, s]) { a.active = true; a.edge = e; a.motion[0] = s; a.spawnN = (a.spawnN || 0) + 1; },
  });
  return { ag, ended, P, D };
}
{
  const { ag, ended, P, D } = dispatchFixture();
  assert.equal(D.call({ kind: 'firetruck', x: 300, z: 6 }), null); assert.equal(D.why, 'busy');
  let stopped = 0; const run = D.call({ kind: 'ambulance', x: 300, z: 6, along: -7, min: 3.2, onStop: () => stopped++, onEnd: (r, why) => ended.push(why) });
  assert.ok(run && ag.sr && ag.em === run && run.left > 150, '안 보이는 데서 출발한다');
  assert.equal(D.call({ kind: 'ambulance', x: 300, z: 6 }), null, '차가 한 대뿐이다');
  let t = 0; const o = [0, 0, 0, 0];
  for (; t < 120 && run.state === 'drive'; t += .05) {
    const m = ag.motion; m[1] = D.speed(ag, ag.edge, m[0], 14); m[0] += m[1] * .05;
    if (m[0] > ag.edge.L) { m[0] -= ag.edge.L; ag.edge = ag.way.get(ag.edge); }
    o[0] = m[0]; sample(ag.edge, o, o); m[4] = o[0]; m[6] = o[1]; m[7] = o[2]; m[8] = o[3];
    D.frame(.05, t, P.x, P.z);
  }
  assert.equal(run.state, 'there'); assert.equal(stopped, 1); assert.ok(run.quiet, '서면 사이렌을 끈다'); assert.ok(Math.abs(ag.motion[4] - 307) < 3); assert.equal(D.speed(ag, ag.edge, 0, 14), 0);
  run.release({ siren: true }); assert.deepEqual(ended, ['done']); assert.ok(ag.sr && !ag.em && ag.motion[2] < 1); run.release(); assert.equal(ended.length, 1);
  assert.equal(ag.run, null, 'a returned ambulance no longer points at the call');

  // Taking a patrol car already on the road attaches the arrest to the
  // stop and end callbacks. Reusing the same car must not keep the caller.
  ag.kind = 'police';
  const adopt = () => D.adopt(ag, { x: 400, z: 6, onStop: () => stopped++, onEnd: (r, why) => ended.push(why) });
  const patrol = adopt();
  assert.ok(patrol && ag.run === patrol);
  patrol.release({ home: false });
  assert.equal(ag.run, null);
  assert.equal(ag.em, null);
  const second = adopt();
  assert.ok(second && ag.run === second);
  patrol.release();
  assert.equal(ag.run, second, 'a late release cannot cancel another call');
  const replacement = { kind: 'police' };
  ag.run = replacement;
  second.release({ home: false });
  assert.equal(ag.run, replacement);
  assert.deepEqual(ended, ['done', 'done', 'done']);
  D.dispose();
}

// 우회 재시도와 정체 처리 시점이 같은 프레임에 겹친다. 실제 탐색을
// 시작한 첫 프레임만 보므로 CPU 속도나 벽시계에 의존하지 않는다.
for (const near of [false, true]) {
  const { ag, P, D } = dispatchFixture(), m = ag.motion;
  const r = D.call({ kind: 'ambulance', x: P.x, z: P.z }), spawn = ag.spawnN;
  assert.ok(r && r.left > 150);
  if (near) { ag.edge = r.plan.e; m[0] = r.plan.s - 50; r.left = r.d0 = 50; }
  const pose = []; sample(ag.edge, m, pose); [m[4], m[6], m[7], m[8]] = pose;
  ag.ru = true; m[1] = 0; r.rest = .01; r.jam = r.still = near ? 14 : 18;
  if (near) r.misses = 2;
  D.frame(.05, 20, P.x, P.z);
  assert.equal(D.by.stats.tries, 1);
  if (near) {
    assert.equal(r.state, 'there');
    assert.ok(!r.search && !r.jam, '도착한 구급차의 우회 탐색이 다음 이송에 남아 있다');
    assert.ok(r.goTo({ x: 380, z: 0 }));
    assert.ok(!r.search && !r.jam && !r.rest && !r.misses && !r.turn);
  } else {
    assert.ok(r.search && r.state === 'drive');
    assert.equal(ag.spawnN, spawn, '우회를 찾는 중에는 정체 구간 너머로 옮기지 않는다');
    r.search = null; ag.ru = false;
    D.frame(.05, 20.05, P.x, P.z);
    assert.equal(D.stats.hops, 1, '탐색 중이 아니면 시야 밖 정체 복구를 유지한다');
  }
  D.dispose();
}

// ---- 걷기: 벽을 돌아가고, 갇히면 가장 가까운 데까지 ----
const wall = (x, z) => Math.abs(x - 5) < .5 && z > -4 && z < 6;
{
  const way = findPath([0, 0], [10, 0], wall); let at = [0, 0];
  for (const p of way) { assert.ok(clear(at, p, wall), '벽을 뚫지 않는다'); at = p; } assert.deepEqual(at, [10, 0]);
  const box = (x, z) => Math.max(Math.abs(x - 10), Math.abs(z)) > 1.2 && Math.max(Math.abs(x - 10), Math.abs(z)) < 2.2, near = findPath([0, 0], [10, 0], box).at(-1);
  assert.ok(Math.hypot(near[0] - 10, near[1]) < 3.6 && !box(...near));
}

// Police radio a call in right away. Skip the walk to the van, keep the
// actual dispatch, carry seat, handoff, and next call.
for (const again of [false, true]) {
  const { carry } = await import('../public/life/carried.js');
  const C = globalThis.__koopCasualties = createCasualties(), st = { mode: 'walk', pos: new THREE.Vector3(), camDist: 5 };
  globalThis.__game = { st };
  const ag = { active: true, motion: new Float64Array(16) };
  let active;
  const dispatch = { custody: { job: { down: true } }, free: () => !active, call(o) {
    return active = { state: 'drive', ag, left: 300, cancel() { active = null; this.state = 'end'; o.onEnd(this, 'cancel'); } };
  } };
  const S = createService({ THREE, st, dispatch, scene: new THREE.Scene(), agents: [ag], coll: { push: () => false }, ground: () => 0, surf: () => 0 });
  const fall = () => C.collapse({ who: 'player', key: 'player', pos: st.pos }), e = fall();
  S.frame(.01, 0); const job = S.jobs[0];
  assert.ok(job && C.finish(e.id, job.id, { away: true }));
  job.trip = carry({ ag, id: job.id, pose: () => ({ x: 0, y: 0, z: 0 }), onEnd: () => active?.cancel() });
  S.frame(.01, 1); assert.equal(C.hp('player'), 40, '탑승한 환자');
  if (!again) st.seat = null;
  C.setHp('player', 94); const next = again ? fall() : null;
  S.frame(.01, 2);
  assert.equal(C.hp('player'), again ? 0 : 94, '이전 탑승객의 체력이 남지 않는다');
  assert.equal(C.of('player'), next); assert.ok(job.trip.over && !st.seat && !active);
  if (again) { S.frame(.2, 2.2); assert.equal(S.jobs[0]?.e, next, '같은 차가 새 환자에게 바로 출동한다'); }
  S.dispose();
}

// ---- 뒷문: 실제 길거리 구급차 형상에서 ----
globalThis.fetch = async u => { const b = fs.readFileSync(path.join(process.cwd(), 'public', String(u).replace(/^\.?\//, ''))); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
const M = await import('../src/fleet/models.js'); await M.loadTrafficPack('models/traffic-pack.fmb');
const van = M.parkedGeometry('suv_mid', 'amb');
{
  const c = cutRear(van), wide = Math.max(...LEAF.map(p => p[0]));
  assert.ok(c.left.length > 1500 && c.right.length > 1500 && c.body.length > 30000, `${c.body.length / 3} ${c.left.length / 3} ${c.right.length / 3}`);
  assert.equal(c.names[0], 'position');
  for (const [k, s] of [['left', 1], ['right', -1]]) for (const [x, , z] of c[k]) assert.ok(x * s > -.03 && x * s < wide + .03 && z < -2.1, k + ' leaf stays on its side of the rear');
  const bed = createStretcher(THREE, new THREE.MeshBasicMaterial()), size = new THREE.Vector3(); bed.set(.84, 0); new THREE.Box3().setFromObject(bed.o).getSize(size);
  assert.ok(size.x < 2 * wide && size.z < BED + .35, `the stretcher (${size.x.toFixed(2)} x ${size.z.toFixed(2)} m) fits the doorway`);
}

// ---- 현장: 가짜 차와 몸으로 도착부터 떠날 때까지 ----
async function visit({ late = false, who, at, blocked = () => false, stop, base, reach = false, fence = null }) {
  const C = globalThis.__koopCasualties = createCasualties(), log = [], toasts = [], acts = new Set();
  const body = () => ({ size: 1, body: { size: 1, row: 0, get level() { return t % 4 < .3 ? -1 : 3; } }, obj: arm(), dispose() {}, step() {}, acts: { start(name) { acts.add(name); return { g: { name } }; }, stop() {} } });
  // 오른손이 앞뒤로 흔들리는 몸. 가방이 이 손에 붙어 있는지 본다
  const bag = { held: 0, off: 0, alone: 0, bare: 0, put: 0 }, arm = () => { const o = new THREE.Object3D(); for (const k of ['Middle2R', 'Middle4R']) { const f = new THREE.Object3D(); f.name = k; f.position.set(-.3, .7, .2); o.add(f); } return o; };
  const watchBag = () => {
    const j = S.jobs[0], m = j?.m, o = j?.bag?.o; if (!j?.van || !o || m.gone) return; const d = m.n.d;
    if (!d) { if (j.carry) { bag.bare++; if (o.visible) bag.alone++; } return; }
    if (j.carry && d.body.level < 0) { if (o.visible) bag.alone++; return; } // 몸이 잠깐 안 그려지는 동안
    if (!j.carry) { if (o.visible) { bag.put++; assert.ok(Math.abs(o.position.y) < .01, '내려놓은 가방은 땅에 있다'); } return; }
    const p = d.obj.children[0].getWorldPosition(new THREE.Vector3()); bag.held++; bag.off = Math.max(bag.off, Math.hypot(p.x - o.position.x, p.y - o.position.y - GRIP, p.z - o.position.z)); d.obj.children.forEach(f => { f.position.z = .2 * Math.sin(t * 9); });
  };
  const me = new THREE.Object3D(); globalThis.__game = { avatar: { makeDouble: async () => (late ? null : body()) }, getPerson: () => me, get shown() { return me.visible; } };
  const g = van.clone(); g.setAttribute('aSig', new THREE.InstancedBufferAttribute(new Float32Array(4), 1));
  const inst = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), 4); inst.rIM = inst; inst.sigA = new Float32Array(4);
  const ag = { im: inst, slot: 1, active: true, motion: new Float64Array(16), len: 5.3, wid: 1.85 }; ag.motion[8] = 1; // 북쪽(+z)을 보고 (0, 0)에 선다
  const scene = new THREE.Scene(), hidden = []; let call = null, over = null, drive = null;
  const dispatch = { why: '', free: () => !call, call(o) { call = o; return run; } };
  const run = { ag, state: 'drive', quiet: false, place: (s, a) => [s, a], release(o) { over = { ...o }; run.state = 'end'; call.onEnd(run, 'done'); }, cancel() { run.state = 'end'; call.onEnd(run, 'cancel'); }, aim() {}, left: 900 };
  if (base) { run.base = base; run.goTo = (p, o) => { drive = { p, o }; run.state = 'drive'; }; }
  // fence: { x, z0, z1 } 얇은 울타리(보도 울타리처럼 두께 14 cm). 실제 충돌처럼 가까운 면으로 밀어낸다
  const push = (p, r) => {
    if (blocked(p.x, p.z)) return true;
    if (!fence) return false;
    const x0 = fence.x - .07, x1 = fence.x + .07, qx = Math.min(x1, Math.max(x0, p.x)), qz = Math.min(fence.z1, Math.max(fence.z0, p.z)), dx = p.x - qx, dz = p.z - qz, d = Math.hypot(dx, dz);
    if (d >= r) return false;
    if (d > 1e-9) { p.x = qx + dx / d * (r + .01); p.z = qz + dz / d * (r + .01); } else p.x = p.x < fence.x ? x0 - r - .01 : x1 + r + .01;
    return true;
  };
  const cross = { people: 0, bed: 0, worst: 0 }, was = new Map(), FOOT = [-.95, .95], inFence = (x, z) => fence && Math.abs(x - fence.x) < .07 && z > fence.z0 && z < fence.z1;
  const watchFence = () => {
    const over = (k, x, z) => { const w = was.get(k); was.set(k, [x, z]); return w && (w[0] - fence.x) * (x - fence.x) < 0 && z > fence.z0 && z < fence.z1; };
    for (const m of S.crew.list) if (over(m, m.x, m.z)) cross.people++;
    const b = S.jobs[0]?.bedOut && S.jobs[0].b; if (b) { if (over(b, b.x, b.z)) cross.bed++; let n = 0; for (let k = FOOT[0]; k <= FOOT[1]; k += .05) if (inFence(b.x + Math.sin(b.yaw) * k, b.z + Math.cos(b.yaw) * k)) n = 1; cross.worst += n / 30; }
  };
  const S = createService({ THREE, scene, st: { pos: { x: 0, y: 0, z: 0 } }, dispatch, toast: x => toasts.push(x), agents: [ag], coll: { push }, surf: () => 0, ground: () => 0, veil: (a, on) => hidden.push(on) });
  C.on(ev => log.push(ev));
  const e = C.collapse({ who, key: who === 'player' ? 'player' : 'x1', pos: at }); let t = 0, top = 0, draws = 0;
  const P = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }; if (base) globalThis.__game.st = { mode: 'walk', pos: P, camYaw: 0, camDist: 5, seat: null };
  const go = async (sec, until) => { for (let i = 0; i < sec * 30 && !until?.(); i++) { t += 1 / 30; C.step(1 / 30); witness.step(1 / 30); S.frame(1 / 30, t, () => {}); watchBag(); if (fence) watchFence(); { let n = 0; scene.traverseVisible(o => { if (o.isMesh) n++; }); draws = Math.max(draws, n); } if (e.bed) top = Math.max(top, e.bed.y); if (i % 15 === 0) await new Promise(r => setImmediate(r)); } };
  witness.calls.clear(); await go(3); assert.equal(call, null, '아직 아무도 신고하지 않았다'); await go(20, () => call); assert.equal(call?.kind, 'ambulance'); assert.equal(e.state, 'claimed');
  run.state = 'there'; call.onStop(run); await go(1); if (stop) { await go(stop); run.state = 'end'; call.onEnd(run, 'gone'); await go(2); } else await go(140, () => over || drive);
  const seat = globalThis.__game.st?.seat; if (drive) { seat?.(1 / 30); await go(2); }
  const out = { far: 0, line: null, seen: false }; if (reach) acts.delete('push_bed'); // 병원 앞: 경내로 들어가 들것으로 내린다
  if (drive && reach) {
    run.state = 'there'; run.enter = (line, parked) => { out.line = line; parked(); return true; }; drive.o.onStop();
    await go(80, () => { const s = globalThis.__game.st; s.seat?.(1 / 30); if (s.seat && globalThis.__game.shown) { out.seen = true; out.far = Math.max(out.far, Math.hypot(P.x, P.z)); } return over; });
  }
  const left = scene.children.length, ended = over; S.dispose?.();
  return { bag, cross, out, drive, seat, P, C, e, ended, log, toasts, acts, over, t, top, hidden, left, draws };
}
{ // 시민: 치료하고, 들것에 싣고, 병원으로
  const r = await visit({ who: 'citizen', at: { x: 2.5, y: 0, z: -9, yaw: .7 } });
  assert.deepEqual(r.log, ['down', 'claimed', 'treating', 'gone']); assert.deepEqual(r.over, { siren: true }); assert.ok(r.t < 90, `${r.t.toFixed(0)} s`); assert.equal(r.draws, 2, '차 하나, 안쪽과 들것과 가방 하나');
  for (const a of ['open_door', 'push_bed', 'tend']) assert.ok(r.acts.has(a), a); assert.ok(r.top > FLOOR + .2, '차 안까지 올라간다');
  assert.ok(r.bag.held > 60 && r.bag.put > 60 && r.bag.off < .06 && !r.bag.alone, `가방은 손에 들려 있거나 땅에 있다: ${JSON.stringify(r.bag)}`); assert.ok(r.acts.has('carry_bag') && r.acts.has('pick_up'));
  assert.deepEqual(r.hidden, [true, false], '문을 연 차 대신 다시 길거리 차'); assert.equal(r.left, 0, '사람도 도구도 남지 않는다');
}
{ // 대원의 몸을 늦게 받으면 그동안 가방만 혼자 다니지 않는다
  const r = await visit({ who: 'citizen', at: { x: 2.5, y: 0, z: -24, yaw: .7 }, late: true });
  assert.ok(r.bag.bare > 60); assert.equal(r.bag.alone, 0, '몸 없이 가방만 보인다'); assert.equal(r.left, 0);
}
{ // 플레이어: 그 자리에서 치료받고 일어난다
  const r = await visit({ who: 'player', at: { x: 2.5, y: 0, z: -9, yaw: 2 } });
  assert.deepEqual(r.log, ['down', 'claimed', 'treating', 'recovered']); assert.deepEqual(r.over, { siren: false }); assert.equal(r.left, 0); assert.ok(r.toasts.length >= 3);
}
{ // 플레이어, 나온 병원을 아는 곳(서울): 들것에 실려 그 병원으로 떠나고, 건너뛰거나 도착할 때까지 차와 함께 움직인다
  const base = { kind: 'hospital', name: '시험병원', grade: '지역응급의료센터', x: 500, z: 0 }, r = await visit({ who: 'player', at: { x: 2.5, y: 0, z: -9, yaw: 2 }, base });
  assert.deepEqual(r.log, ['down', 'claimed', 'treating', 'gone']); assert.equal(r.drive.p, base); assert.ok(r.drive.o.siren, '사이렌을 켜고 간다'); assert.ok(!r.ended, '병원에 닿기 전에는 끝나지 않는다');
  assert.equal(typeof r.seat, 'function', '차에 실려 있다'); assert.ok(Math.abs(r.P.x) < 1 && r.P.z < 0, '환자실에 누워 있다'); assert.equal(r.C.hp('player'), 40);
}
{ // 병원에 닿으면: 문 가까이까지 들어가고, 들것을 꺼내 밀고 간다. 끝나면 아무것도 남지 않는다
  const base = { kind: 'hospital', name: '시험병원', grade: '지역응급의료센터', x: 40, z: -60 }, r = await visit({ who: 'player', at: { x: 2.5, y: 0, z: -9, yaw: 2 }, base, reach: true });
  const e = r.out.line?.at(-1); assert.ok(e && Math.abs(Math.hypot(e[0] - 40, e[1] + 60) - 9) < 1.5, '문 앞 9 m에 선다'); assert.ok(r.out.seen, '들것에 누운 몸이 보인다'); assert.ok(r.out.far > 8, `들것이 ${r.out.far.toFixed(0)} m 간다`);
  for (const a of ['open_door', 'push_bed']) assert.ok(r.acts.has(a), a); assert.ok(r.over, '차가 풀려난다'); assert.equal(r.left, 0);
}
{ // 담 너머: 닿지 못하면 돌아가고, 맡은 사람을 놓아준다
  const r = await visit({ who: 'citizen', at: { x: 20, y: 0, z: -9, yaw: 0 }, blocked: x => x > 9 && x < 11 });
  assert.ok(r.over, '떠난다'); assert.ok(!r.log.includes('treating')); assert.equal(r.left, 0); assert.notEqual(r.e.by && r.e.state, 'claimed');
}
{ // 보도 울타리: 차는 차도에, 환자는 울타리 뒤 인도에. 대원과 들것은 끝을 돌아서 다녀온다
  // The van stands at the kerb, the fence .25 m behind it, the patient on the pavement: everybody goes round its end, nobody through it.
  const F = { x: -1.5, z0: -12, z1: 2 };
  for (const [x, z, yaw] of [[-3, -7, 0], [-2.3, -7, 0], [-2.3, -6, 3], [-3, -8, 1.57], [-3, -5, -1.57], [-2.1, -9, .4], [-4.5, -7, 2.4]]) for (const who of ['citizen', 'player']) {
    const base = who === 'player' ? { kind: 'hospital', name: '시험병원', grade: '지역응급의료센터', x: 500, z: 0 } : undefined;
    const r = await visit({ who, at: { x, y: 0, z, yaw }, fence: F, base }), tag = `${who} at ${x}, ${z}, yaw ${yaw}: ${JSON.stringify(r.cross)}, ${r.t.toFixed(0)} s`;
    if (process.env.SHOW) { console.log(tag, r.log.join(' ')); continue; }
    assert.ok(r.log.includes('gone'), tag); assert.equal(r.cross.people, 0, tag); assert.equal(r.cross.bed, 0, tag); assert.ok(r.cross.worst < .2, tag); assert.ok(r.acts.has('push_bed') && r.acts.has('tend'), tag);
  }
}
{ // 긴 울타리(끝까지 40 m), 건물과 울타리 사이가 2.4 m인 좁은 인도에서도 돌아서 데려온다
  for (const [name, o] of [['long', { fence: { x: -1.5, z0: -45, z1: 40 } }], ['narrow', { fence: { x: -1.5, z0: -12, z1: 4 }, blocked: x => x < -3.9 }]]) {
    const r = await visit({ who: 'citizen', at: { x: -2.6, y: 0, z: -7, yaw: .2 }, ...o }), tag = `${name}: ${JSON.stringify(r.cross)}, ${r.t.toFixed(0)} s, ${r.log.join(' ')}`;
    if (process.env.SHOW) { console.log(tag); continue; }
    assert.ok(r.log.includes('gone'), tag); assert.equal(r.cross.people, 0, tag); assert.equal(r.cross.bed, 0, tag);
  }
}
for (const stop of [4, 22, 34]) { // 도중에 차를 빼앗기거나 멀어져도 깨끗이 끝나고 환자가 갇히지 않는다
  const r = await visit({ who: 'citizen', at: { x: 2.5, y: 0, z: -9, yaw: .7 }, stop });
  assert.equal(r.left, 0); assert.ok(r.e.state === 'gone' || r.e.state === 'recovered' || r.e.by == null, `${stop} s: ${r.e.state}`);
}
if (doc === undefined) delete globalThis.document;
{
  const t0 = performance.now(); cutRear(van); assert.ok(performance.now() - t0 < 400, '한 번 자르는 데 걸리는 시간');
}
console.log('ambulance dispatch ok: stops, routes, one call, paths, rear doors, six kinds of visit');
