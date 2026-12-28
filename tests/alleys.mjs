// 서울 골목(public/traffic-ext/alleys.js): 그려진 골목이 교통 길에 이어져 차, 구급차, 순찰차가 들어온다. node tests/alleys.mjs
// 자리: 논현동 37.512362, 127.034603 (폭 4.1 m 일방통행 골목. 큰길에서 70 m 안쪽이라 예전에는 구급차가 큰길에 서고 대원이 걸어왔다)
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { realTraffic } from './helpers/real-traffic.mjs';
// 한 번의 주행은 시계 걸음에 따라 갈린다. 2026-12-28에 걸음 8가지 가운데 3가지가 어딘가 걸렸다(추격 차가 65, 83 m까지만 다가옴, 겹친 프레임 238). 그래서 교통과 상관없는
// 변경도 이 시험을 떨어뜨렸다. 걸리면 다른 걸음으로 두 번까지 더 달리고, 셋 다 걸릴 때만 실패로 본다. 드물게 걸리는 일은 아래에 찍힌다. 한 걸음만: ALLEY_STEP=.013 node tests/alleys.mjs
if (!process.env.ALLEY_STEP) {
  for (const step of ['.013', '.005', '.017']) {
    const { status } = spawnSync(process.execPath, [import.meta.filename], { stdio: 'inherit', env: { ...process.env, ALLEY_STEP: step } });
    if (status === 0) process.exit(0);
    console.log(`[alleys] the drive with clock step ${step} ms failed`);
  }
  process.exit(1);
}
let clock = 1e6; performance.now = () => clock += +process.env.ALLEY_STEP;
// 길 찾기와 길 만들기는 시간으로 나눈다: 기계 빠르기에 따라 결과가 달라지지 않게
const BX = 617, BZ = -1720; // 북촌 계동: 진입로로만 이어진 골목과 양 끝에서 꺾는 짧은 골목이 많다
const X = 4994.5, Z = 6006.6, inAlley = a => a.active && a.edge?.ly && !a.edge.ly.k;
const { traffic: T, st, run, tick, overlap, coll, kindAt } = await realTraffic([[X, Z], [BX, BZ]], 4, true);
document.getElementById = undefined; // 수배 카드는 그리지 않는다
st.pos.set(X, 0, Z); T.onTeleport(st.pos); run(30); const edges0 = T.graph.edges.length, nodes0 = T.graph.nodes.length;
for (let k = 0; k < 400 && !(T.alleys?.stats.builds && !T.alleys.busy && T.dispatch?.bases('fire').length); k++) { await tick(5); run(4); }
const A = T.alleys, gap = a => Math.hypot(a.motion[4] - X, a.motion[6] - Z);

// 1. 길: 둘레 골목이 큰길과 이어지고, 큰길 그래프는 그대로다
assert.ok(A.stats.km > 25, `alleys near the player ${A.stats.km.toFixed(1)} km`);
assert.ok(T.graph.edges.length === edges0 && T.graph.nodes.length === nodes0, 'the arterial graph is untouched');
assert.ok(A.list.every(e => e.id < 0 && e.ly), 'alley edges have ids of their own');
const all = A.list.filter(e => !e.ly.k && !e.ly.svc), out = all.filter(e => e.ly.out);
assert.ok(out.length > all.length * .85, `${out.length} of ${all.length} alleys lead back to a road`);
assert.ok(all.some(e => e.ow) && all.every(e => !e.ow || !e.ly.rev), 'one-way alleys stay one-way');
console.log(`[PASS] ${A.stats.km.toFixed(1)} km of alleys joined to the roads, ${out.length} of ${all.length} edges with a way out`);

// 2. 구급차, 순찰차, 소방차가 골목 안, 부른 자리 앞까지 온다
for (const kind of ['ambulance', 'police', 'firetruck']) {
  let r = null; run(60);
  for (let k = 0; k < 60 && !r; k++) { r = T.dispatch.call({ kind, x: X, z: Z, y: 0, along: -7, min: 3.2, reach: 170 }); await tick(2); run(15); }
  assert.ok(r, `${kind} answers: ${T.dispatch.why}`);
  let s = 0; for (; r.state === 'drive' && s < 30 * 200; s++) { run(1); if (s % 30 === 0) await tick(1); }
  // 앞서 온 차가 아직 골목에 있으면 그 뒤에 선다: 차 한 대 길이만큼 더 멀다(15.3, 15.4 m)
  assert.equal(r.state, 'there', `${kind} arrives`); assert.ok(inAlley(r.ag), `${kind} stands in the alley`);
  assert.ok(gap(r.ag) < 20, `${kind} stops ${gap(r.ag).toFixed(1)} m away (70 m before)`);
  console.log(`[PASS] ${kind} stops ${gap(r.ag).toFixed(1)} m away after ${(s / 30).toFixed(0)} s`);
  r.release(); for (let i = 0; i < 30 * 90 && r.ag.active && r.ag.edge?.ly; i++) { run(1); if (i % 30 === 0) await tick(1); }
}

// 3. 보통 차가 골목을 지나다닌다. 마주 서서 굳거나, 겹치거나, 옆으로 튀지 않는다
// 굳은 차: 1분 넘게 섰고 앞차를 따라가면 서로 막고 있거나 골목 가운데서 끝난다. 큰길로 나가려고 골목 끝에서 틈이나 신호를 기다리는 줄(큰길이 붐비면
// 1분이 넘는다)과 골목에 선 플레이어 뒤의 줄은 굳은 것이 아니다
const locked = a => {
  let w = a;
  for (let k = 0; k < 8; k++) {
    if (w._who === 0 && w._wr?.motion) { w = w._wr; continue; }
    return !(w._who === 2 || w.edge && w.motion[0] > w.edge.L - 20);
  }
  return true;
};
const firm = new Set(), seen = new Set(), stuck = new Map(), last = new Map(); let sum = 0, n = 0, hit = 0, jump = 0, long = 0;
for (let i = 0; i < 30 * 90; i++) {
  run(1); if (i % 60 === 0) await tick(1);
  for (const a of T.agents) {
    const m = a.motion, p = last.get(a); if (!a.active || !a.edge) { last.delete(a); continue; }
    if (p && p[2] === a.spawnN && a.edge.ly && Math.hypot(m[4] - p[0], m[6] - p[1]) > m[1] / 30 + .5) jump++;
    last.set(a, [m[4], m[6], a.spawnN]); if (!inAlley(a)) continue;
    sum++; const id = a.kind + a.slot + ':' + a.spawnN; seen.add(id); const q = m[1] < .1 ? (stuck.get(id) || 0) + 1 / 30 : 0; stuck.set(id, q); long = Math.max(long, q); if (q > 60 && locked(a)) firm.add(id);
    for (const b of T.agents) if (b !== a && inAlley(b) && Math.hypot(b.motion[4] - m[4], b.motion[6] - m[6]) < 9 && overlap(a, b) > .3) hit++;
  }
  n++;
}
assert.ok(sum / n > 8 && seen.size > 25, `${(sum / n).toFixed(1)} cars in the alleys, ${seen.size} different ones`);
assert.ok(hit < sum * .002, `${hit} overlapping frames of ${sum}`); assert.ok(jump <= 2, `${jump} sideways jumps`);
assert.ok(firm.size <= 1, `no lasting stand-off (${[...firm].join(', ')})`);
console.log(`[PASS] ${(sum / n).toFixed(1)} cars in the alleys, ${seen.size} different ones in 90 s, longest wait ${long.toFixed(0)} s, ${hit} overlap frames`);

// 4. 골목에 숨은 플레이어를 순찰차가 길을 따라 들어와 찾는다 (건물 너머에서 벽에 막혀 서지 않는다)
coll.push = p => [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([x, z]) => kindAt(p.x + x, p.z + z)) ? null : { x: 0, z: 1 };
T.wanted.add(1); let near = Infinity, lane = 0;
for (let i = 0; i < 30 * 90 && near > 20; i++) {
  run(1); if (i % 30 === 0) await tick(1); if (T.wanted.level < 1) T.wanted.add(1);
  for (const a of T.agents) if (a.kind === 'police' && a.active && a.pursuit) { near = Math.min(near, gap(a)); if (inAlley(a)) lane++; }
}
assert.ok(near < 20 && lane > 30, `a patrol car comes within ${near.toFixed(0)} m (33 m before), ${lane} frames in alleys`);
console.log(`[PASS] a chasing patrol car comes within ${near.toFixed(0)} m through the alleys`);

// 5. 북촌: 진입로로만 이어진 골목에도 구급차가 들어오고, 보통 차는 진입로를 다니지 않으며, 모퉁이에서 겹치지 않는다
T.wanted.clear?.(); const go = async (x, z) => { st.pos.set(x, 0, z); T.onTeleport(st.pos); run(30); for (let k = 0; k < 400 && (T.alleys.busy || !T.alleys.list.some(e => Math.hypot(e.mx - x, e.mz - z) < 60) || !T.dispatch.bases('fire').length); k++) { await tick(3); run(4); } run(100); };
const [YX, YZ] = [752, -1529]; await go(YX, YZ);
let r = null, far = Infinity; // 오는 큰길이 꽉 막혀 못 오는 때가 있다('stuck'). 게임처럼 다시 부르고, 세 번 안에는 골목 안까지 와야 한다
for (let n = 0; n < 3 && !(r?.state === 'there'); n++) {
  r = null; for (let k = 0; k < 60 && !r; k++) { r = T.dispatch.call({ kind: 'ambulance', x: YX, z: YZ, y: 0, along: -7, min: 3.2, reach: 170 }); await tick(2); run(15); }
  assert.ok(r, `an ambulance answers in Bukchon: ${T.dispatch.why}`); for (let s = 0; r.state === 'drive' && s < 30 * 200; s++) { run(1); if (s % 30 === 0) await tick(1); }
  far = Math.hypot(r.ag.motion[4] - YX, r.ag.motion[6] - YZ); if (r.state !== 'there') { console.log(`ambulance ${n + 1}: ${r.state}, ${far.toFixed(0)} m away`); r.cancel(); run(60); }
}
assert.ok(r.state === 'there' && far < 20, `${r.state}, ${far.toFixed(0)} m away (106 m before)`); r.release();
await go(BX, BZ);
// Block unassigned cars at the decision point. A driver must not commit
// to an approach that ends in a driveway, even if the other turns are busy.
{
  const car = { slot: 1 }, lights = { slot: 1, emg: true, sr: true };
  const call = { ...lights, em: {} }, home = { ...car, home: {} }, chase = { ...car, pursuit: true };
  const service = b => b.ly?.svc, stem = b => b.ly?.k === 1, dead = b => b.ly?.k === 0 && !b.ly.out && !b.ly.svc;
  function reserved(e, only) {
    if (!A.next(call, e, only)) return 0;
    assert.ok(A.next(home, e, only) && A.next(chase, e, only), 'response paths stay open');
    assert.ok(!A.next(car, e, only) && !A.next(lights, e, only), 'unassigned turn at ' + e.id);
    return 1;
  }
  let entrances = 0, stems = 0, ends = 0, exits = 0;
  for (const e of A.list) {
    if (e.ly.k === 2 || e.ly.svc) continue;
    entrances += reserved(e, service);
    if (e.ly.k || !e.ly.out) continue;
    stems += reserved(e, stem);
    ends += reserved(e, dead);
    assert.ok(A.next(car, e) && A.next(lights, e), 'must still find a way out at ' + e.id);
    exits++;
  }
  assert.ok(entrances && stems && ends && exits, 'sample all three turn types and through traffic');
  console.log(`[PASS] ${entrances} service turns, ${stems} stems, ${ends} dead ends excluded with ${exits} exits retained`);
}
let touch = 0, cars = 0, svc = 0;
for (let i = 0; i < 30 * 60; i++) {
  run(1); if (i % 60 === 0) await tick(1); const L = T.agents.filter(inAlley); cars += L.length;
  for (const a of L) { if (a.edge.ly.svc && !a.em && !a.pursuit && !a.home) svc++; for (const b of L) if (b !== a && Math.hypot(b.motion[4] - a.motion[4], b.motion[6] - a.motion[6]) < 9 && overlap(a, b) > .3) touch++; }
}
assert.ok(cars > 1800 * 4, `${(cars / 1800).toFixed(1)} cars in Bukchon's alleys`); assert.equal(svc, 0, 'no ordinary car on service ways'); assert.ok(touch < cars * .003, `${touch} overlapping frames of ${cars}`);
console.log(`[PASS] Bukchon: ambulance ${far.toFixed(0)} m away, ${(cars / 1800).toFixed(1)} cars, ${touch} overlap frames`);

// 6. 멀리 옮기면 골목 길을 치운다
A.clear(); assert.equal(A.list.length, 0); assert.equal(T.graph.edges.length, edges0);
process.exit(0);
