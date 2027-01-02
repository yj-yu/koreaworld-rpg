// 부른 택시(public/traffic-ext/called-taxi.js): 설 수 있는 자리만 고르고, 플레이어가 문까지 걸어가 직접 타야 떠나고, 어떤 끝이든 한 번만 알린다.
// 요금은 내릴 때 온 만큼만 낸다(public/phone/phone.js). 택시 색과 문 유리는 거리의 차와 같아야 한다(patrol-cabin.js).
// A called taxi stops only where it may, waits until the player walks over and gets in, and reports its end exactly once.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { placesToStop, createService, WAIT, SEARCH } from '../public/traffic-ext/called-taxi.js';
import { stopsNear, KINDS } from '../public/traffic-ext/dispatch.js';
import { card } from '../public/life/carried.js';
import { repaint } from '../public/traffic-ext/patrol-cabin.js';

const line = (x0, z0, x1, z1, o = {}) => { const L = Math.hypot(x1 - x0, z1 - z0), dx0 = (x1 - x0) / L, dz0 = (z1 - z0) / L; return { x0, z0, L, w: 10, c: 2, stopS: -1, dx0, dz0, dx1: dx0, dz1: dz0, ...o }; };
const sample = (e, i, o) => { const s = i[0]; o[0] = e.x0 + e.dx0 * s; o[1] = e.z0 + e.dz0 * s; o[2] = e.dx0; o[3] = e.dz0; };

// ---- 설 자리 ----
{
  const main = line(0, 0, 200, 0), cross = line(100, -80, 100, 80), alley = line(40, 0, 40, 60, { w: 4 }), all = [main, cross, alley], ok = placesToStop(all, sample), at = s => ok(main, s, s, 0, 1, 0);
  assert.equal(at(100), false, '교차로 한가운데'); assert.equal(at(90), false, '횡단보도 둘레'); assert.equal(at(70), true); assert.equal(at(125), true, '교차로를 지나서');
  assert.equal(ok({ ...main, el: 3 }, 190, 190, 0, 1, 0), false, '신호 정지선 앞'); assert.equal(at(190), true);
  assert.equal(at(40), false, '골목 어귀'); assert.equal(at(50), true, '골목 옆은 조금만 비운다');
  assert.equal(ok({ ...main, stopS: 70 }, 75, 75, 0, 1, 0), false, '버스 정류장'); assert.equal(ok({ ...main, c: 0 }, 70, 70, 0, 1, 0), false, '고속도로'); assert.equal(ok({ ...main, jr: 1 }, 70, 70, 0, 1, 0), false, '고속도로 진입로');
  // 부른 자리가 교차로 앞이면 같은 길의 가장 가까운 다른 자리에 선다
  const [[e, s]] = stopsNear({ x: 100, z: 9 }, all, sample, { reach: 250, len: KINDS.taxi.len, ok }), p = s; assert.ok(e === cross || p < 81 || p > 119, `${p}`);
  const only = stopsNear({ x: 96, z: 9 }, [main, cross].map(r => r), sample, { reach: 250, len: 5, ok }).find(q => q[0] === main); assert.ok(only[1] <= 81 || only[1] >= 119, '교차로를 비킨다'); assert.ok(Math.abs(only[1] - 96) < 25, '그래도 가장 가까운 데');
}
// ---- 칠: 칠한 면만, 거리에서 보이던 색으로 ----
{
  const g = new THREE.BufferGeometry(); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array([.584, .617, .651, .02, .02, .02]), 3)); g.setAttribute('aCoat', new THREE.BufferAttribute(new Float32Array([1, 0, 0, 0, 2, 0, 0, 0]), 4));
  repaint(g, [.947, .171, .008]); const c = [...g.attributes.color.array]; for (const [i, v] of [.947, .171, .008, .02, .02, .02].entries()) assert.ok(Math.abs(c[i] - v) < 1e-5);
}

// ---- 이야기: 가짜 출동으로 끝까지 ----
const tick = () => new Promise(r => setImmediate(r));
function world({ road = true, model = false } = {}) {
  globalThis.__game = { getPerson: () => new THREE.Object3D(), velVec: new THREE.Vector3(), fleet: { model: () => null, specs: {} }, ensureFleet: async () => {} };
  const st = { pos: new THREE.Vector3(10, 0, 9), mode: 'walk', yaw: 0, walkPhase: 0, onGround: true, metro: null, seat: null, stay: null }, calls = [], ends = [], runs = [];
  const dispatch = { call: o => { calls.push(o); if (!road) return null; const run = { o, state: 'drive', left: 100, ag: { active: true, slot: 1, spawnN: 1, motion: [0, 0, 0, 0, 10, 0, 5, 1, 0, 0, 0] }, release(q) { run.state = 'end'; run.gone = q; } }; runs.push(run); return run; } };
  const S = createService({ THREE, scene: new THREE.Scene(), st, dispatch, toast() {}, agents: [], surf: () => 0, sample, eachNear() {}, veil() {} });
  const job = S.call({ to: { x: 500, z: 0 }, plate: 'x', onEnd: (why, share) => ends.push([why, share]) });
  return { S, st, calls, ends, runs, job, go: async (sec, f) => { for (let i = 0; i < sec * 10 && !f?.(); i++) { S.frame(.1); if (i % 10 === 0) await tick(); } } };
}
{ // 길이 없으면 한동안 찾아보고 알린다
  const w = world({ road: false }); assert.equal(w.S.call({}), null, '두 대는 부를 수 없다'); await w.go(SEARCH - 3); assert.deepEqual(w.ends, []); await w.go(8); assert.deepEqual(w.ends, [['none', 0]]); assert.ok(w.calls.length > 5 && w.calls.every(c => c.kind === 'taxi')); assert.equal(w.S.busy, false);
}
{ // 오는 동안 취소: 요금 없이 끝나고 차는 제 갈 길을 간다
  const w = world(); await w.go(2); assert.equal(w.job.state, 'coming'); assert.equal(w.job.left, 100); assert.equal(w.st.seat, null, '플레이어는 자유롭다'); w.job.cancel(); w.job.cancel(); assert.deepEqual(w.ends, [['left', 0]]); assert.equal(w.runs[0].state, 'end');
}
{ // 멀리 가 버리면 떠난다, 오다가 막히면 다시 부른다
  const w = world(), lose = why => { const r = w.runs.at(-1); r.state = 'end'; r.o.onEnd(r, why); }; await w.go(2); lose('stuck'); await w.go(3); assert.equal(w.runs.length, 2, '다시 부른다'); lose('far'); await w.go(1); assert.deepEqual(w.ends, [['left', 0]]);
}
{ // 치울 때도 한 번
  const w = world(); await w.go(2); w.S.dispose(); w.S.dispose(); assert.deepEqual(w.ends, [['left', 0]]); assert.equal(w.st.stay, null);
}
{ // Stay at the same rear door while parking and remounting a shared bike.
  const w = world(), calls = [], show = card.show;
  const model = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.5, 4.7));
  body.name = 'body'; model.add(body);
  model.userData.seats = [[.4, .5, .3], [-.4, .5, .3], [.4, .5, -.8], [-.4, .5, -.8]];
  globalThis.__game.fleet = { model: () => model, specs: { sedan_mid: { height: 1.5 } } };
  card.show = prompt => calls.push(prompt);
  try {
    await w.go(.1);
    w.runs[0].o.onStop(w.runs[0]);
    await w.go(2);
    assert.equal(w.job.state, 'waiting');
    const [x, z] = w.job.car.at(...w.job.car.stand(3));
    w.st.pos.set(x, 0, z);
    w.st.bike = true;
    await w.go(1);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].onPress, null);
    w.st.bike = false;
    await w.go(1);
    assert.equal(calls.length, 2, 'dismount updates the prompt once without walking away');
    const first = calls[1].onPress;
    w.st.bike = true; first(); w.st.bike = false;
    await w.go(.1);
    assert.equal(w.job.state, 'waiting', 'do not queue a press while cycling');
    first(); w.st.bike = true; // Changed after pressing, before the next frame.
    await w.go(1);
    assert.equal(w.job.state, 'waiting');
    assert.equal(calls.length, 3);
    assert.equal(calls[2].onPress, null);
    w.st.parkBike = () => true;
    w.st.bike = false; // A fall has not released the saddle.
    await w.go(1);
    assert.equal(calls.length, 3);
    w.st.parkBike = null;
    await w.go(1);
    first();
    await w.go(.1);
    assert.equal(w.job.state, 'waiting', 'ignore an earlier boarding button');
    assert.equal(calls.length, 4);
    calls[3].onPress();
    await w.go(.1);
    assert.equal(w.job.state, 'boarding');
    assert.equal(w.st.stay, w.job);
    assert.deepEqual(w.ends, []);
  } finally { card.show = show; w.S.dispose(); }
}
assert.ok(WAIT >= 120, '걸어갈 시간');

// ---- 요금: 부를 때가 아니라 내릴 때 ----
const phone = readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), call = phone.slice(phone.indexOf('const callTaxi ='), phone.indexOf('const payTaxi ='));
assert.doesNotMatch(call, /\bpay\(|addWon\(-/, '부를 때는 내지 않는다'); assert.match(phone, /why === 'left'\) \{ trip = null; refresh\(\); return; \}/, '타지 않으면 요금이 없다');
const src = readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8'); assert.match(src, /ag !== ridingAgent && !ag\.em\) sp = hail\(/, '부름을 받고 가는 택시는 길에서 다른 손님을 태우지 않는다');
console.log('called taxi ok: legal places to stop, paint, search, cancel, call again, one ending, fare on getting out');

// Retry on a wide street. Only the estimated side-street buffer can relax.
// Keep the marked bus stop and BOTH places where a passenger needs to stand.
for (const kind of ['open', 'alternate', 'bus', 'wall']) {
  const road = line(0, 0, 500, 0, { w: 18, stopS: 202 });
  const side = line(198, -80, 198, 80, { w: 18 });
  const st = { pos: new THREE.Vector3(200, 0, 8), mode: 'walk' };
  const ends = [], plans = [];
  const dispatch = { call(o) {
    const best = stopsNear(o, [road], sample, { ...o, len: KINDS.taxi.len })[0];
    if (!best) return null;
    plans.push(best[1]);
    return { state: 'drive', ag: { active: true, motion: new Float64Array(16) }, release() {} };
  } };
  const coll = { push({ x, z }) {
    if (kind === 'open') return false;
    if (kind === 'wall') return z > 10; // first check at 9.3 passes, second at 10.3 fails
    return x < 196 || x > (kind === 'bus' ? 207 : 220);
  } };
  const s = createService({ THREE, st, dispatch, coll, sample, surf: () => 0,
    eachNear(x, z, add) { add(road); if (kind !== 'open') add(side); } });
  for (let i = 0; i < 2; i++) {
    const job = s.call({ to: { x: 750, z: 8 }, onEnd: why => ends.push(why) });
    for (let t = 0; s.busy && job.state === 'search' && t < (SEARCH + 1) * 10; t++) s.frame(.1);
    if (kind === 'open' || kind === 'alternate') {
      assert.equal(job.state, 'coming');
      assert.equal(job.asks, kind === 'open' ? 1 : 6);
      assert.ok(Math.abs(plans[i] - 202) >= 14, 'outside the bus stop');
      if (kind === 'alternate') assert.ok(plans[i] >= 216 && plans[i] <= 220, 'use the open kerb');
      job.cancel();
    } else {
      assert.equal(s.busy, false, 'bounded search even when no door is usable');
      assert.equal(plans.length, 0, kind);
    }
    assert.equal(ends.length, i + 1);
    assert.equal(ends[i], plans.length ? 'left' : 'none');
  }
  s.dispose();
}


await import('./helpers/phone-taxi-owner.mjs');
