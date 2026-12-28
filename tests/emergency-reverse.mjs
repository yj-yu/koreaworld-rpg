// 길가로 후진하던 소방차 뒤의 구급차가 잠깐 섰다가 다시 앞으로 나온다.
// node tests/emergency-reverse.mjs
import assert from 'node:assert/strict';
import { createBypass, gap } from '../public/traffic-ext/bypass.js';

const car = (kind, x, state, tx = 1) => ({
  kind, edge: { L: 100, tx }, lo: 0, lane: 0, len: 4.7, wid: 1.85, active: true, em: { state },
  motion: [tx > 0 ? x : 100 - x, 0, 0, 0, x, 0, 0, tx, 0, tx * Math.PI / 2, 0, 0],
});
function straight(ag, dir, steps) {
  const tx = ag.motion[7];
  return Array.from({ length: steps + 1 }, (_, i) => ({
    x: ag.motion[4] + tx * dir * i * .3, z: ag.motion[6], tx, tz: 0, d: dir, w: false,
  }));
}
function street(agents) {
  return createBypass({
    agents, st: { mode: 'other' }, surf: () => 0,
    laneMin: () => -3, laneRight: () => 3, laneCount: () => 1, laneOffset: () => 0,
    sample(e, m, out) { out[0] = e.tx > 0 ? m[0] : e.L - m[0]; out[1] = 0; out[2] = e.tx; out[3] = 0; },
  });
}
function exercise({ parked = false, clear = false, dir = -1, dt = .05 } = {}) {
  const engine = car('firetruck', 50, 'drive');
  const amb = car('ambulance', 50 + dir * 10.4, parked ? 'there' : 'drive');
  const by = street([engine, amb]);
  // 주차 경로를 찾은 시점에는 끝점에서 두 차 사이에 30 cm가 남는다.
  const path = straight(engine, dir, 18);
  by.follow({ ag: engine, state: 'drive' }, path);
  let nearest = Infinity;
  for (let tick = 0; tick < Math.ceil(10 / dt); tick++) {
    // 구급차가 0.5초 동안 천천히 앞으로 움직인 뒤 선다.
    const time = tick * dt;
    if (!parked && dir < 0 && time >= 3.4 && time < 3.9) {
      amb.motion[1] = 1;
      amb.motion[0] += dt;
      amb.motion[4] = amb.motion[0];
    } else amb.motion[1] = 0;
    if (clear && time >= 5) amb.active = false;
    engine.yard?.drive(engine, engine.motion, dt);
    if (amb.active) nearest = Math.min(nearest, gap(engine.motion[4], 0, 1, 0, 4.7, 1.85, amb.motion[4], 0, 1, 0, 4.7, 1.85));
  }
  assert.ok(nearest >= 0, '두 출동 차량의 차체가 겹쳤다 ' + nearest);
  assert.equal(engine.yard, null, '주차 시도가 끝나야 한다');
  if (clear || parked || dir > 0) assert.equal(engine.motion[4], path.at(-1).x);
  else assert.ok(engine.motion[4] < 50 && engine.motion[4] > path.at(-1).x);
}
// 대원이 내린 뒤 서로 등을 진 두 구급차가 한 빈자리로 후진한다.
// 각각의 경로는 상대가 서 있을 때 30 cm를 남기지만 동시에 움직이면 겹친다.
function bothReverse(dt, swap) {
  const a = car('ambulance', 40, 'there', -1);
  const b = car('ambulance', 51.3, 'there');
  const agents = swap ? [b, a] : [a, b], by = street(agents);
  for (const ag of agents) by.follow({ ag, state: 'there' }, straight(ag, -1, 21));
  let nearest = Infinity;
  for (let tick = 0; tick < Math.ceil(10 / dt); tick++) {
    for (const ag of agents) {
      ag.yard?.drive(ag, ag.motion, dt);
      nearest = Math.min(nearest, gap(a.motion[4], 0, -1, 0, a.len, a.wid, b.motion[4], 0, 1, 0, b.len, b.wid));
    }
  }
  assert.ok(nearest >= 0, '동시에 후진하는 구급차가 겹쳤다 ' + nearest);
  assert.ok(a.motion[4] > 40 && b.motion[4] < 51.3);
  for (const ag of agents) assert.equal(ag.yard, null);
}
// 앞차가 이미 벗어난 경로점으로 뒤차와의 거리를 재면 3 cm 전진하고 다시 막힌다.
function pullAway(dt) {
  const a = car('ambulance', 50, 'there'), b = car('ambulance', 45.26, 'there');
  const path = straight(a, 1, 10);
  street([a, b]).follow({ ag: a, state: 'there' }, path);
  for (let t = 0; t < 6; t += dt) a.yard?.drive(a, a.motion, dt);
  assert.equal(a.motion[4], path.at(-1).x, '뒤차에서 멀어질 수 있어야 한다');
}
// 비스듬히 멈춘 채 다시 주차를 시도할 때, 출발 전에 차도 방향으로 돌면 옆차와 겹친다.
function retry(dt) {
  const a = car('ambulance', 40, 'there'), b = car('ambulance', 43.082, 'there');
  const path = straight(a, 1, 10), m = a.motion;
  m[7] = Math.cos(.148); m[8] = -Math.sin(.148); m[9] += .148;
  b.motion[6] = 1.804;
  const clearance = () => gap(m[4], m[6], m[7], m[8], a.len, a.wid, b.motion[4], b.motion[6], 1, 0, b.len, b.wid);
  const start = clearance();
  assert.ok(start > 0);
  street([a, b]).follow({ ag: a, state: 'there' }, path);
  for (let t = 0; t < 1; t += dt) a.yard.drive(a, m, dt);
  assert.ok(clearance() >= start - 1e-6, '정지한 차가 제자리에서 돌았다');
  b.active = false;
  for (let t = 0; t < 5; t += dt) a.yard?.drive(a, m, dt);
  assert.equal(m[4], path.at(-1).x);
}
for (const dt of [.1, .05, 1 / 30, 1 / 60, 1 / 120]) {
  exercise({ dt });
  exercise({ dt, clear: true });
  exercise({ dt, parked: true });
  exercise({ dt, dir: 1 });
  bothReverse(dt, false);
  bothReverse(dt, true);
  pullAway(dt);
  retry(dt);
}
console.log('[PASS] emergency reverse clearance');
