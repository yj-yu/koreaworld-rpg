// 길가로 후진하던 소방차 뒤의 구급차가 잠깐 섰다가 다시 앞으로 나온다.
// node tests/emergency-reverse.mjs
import assert from 'node:assert/strict';
import { createBypass, gap } from '../public/traffic-ext/bypass.js';

function exercise({ parked = false, clear = false, dir = -1, dt = .05 } = {}) {
  const edge = { L: 100 };
  const car = (kind, x, state) => ({
    kind, edge, lo: 0, lane: 0, len: 4.7, wid: 1.85, active: true, em: { state },
    motion: [x, 0, 0, 0, x, 0, 0, 1, 0, Math.PI / 2, 0, 0],
  });
  const engine = car('firetruck', 50, 'drive');
  const amb = car('ambulance', 50 + dir * 10.4, parked ? 'there' : 'drive');
  const by = createBypass({
    agents: [engine, amb], st: { mode: 'other' }, surf: () => 0,
    laneMin: () => -3, laneRight: () => 3, laneCount: () => 1, laneOffset: () => 0,
    sample(_, m, out) { out[0] = m[0]; out[1] = 0; out[2] = 1; out[3] = 0; },
  });
  // 주차 경로를 찾은 시점에는 끝점에서 두 차 사이에 30 cm가 남는다.
  const path = Array.from({ length: 19 }, (_, i) => ({
    x: 50 + dir * i * .3, z: 0, tx: 1, tz: 0, d: dir, w: false,
  }));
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
for (const dt of [.05, 1 / 30, 1 / 60]) {
  exercise({ dt });
  exercise({ dt, clear: true });
  exercise({ dt, parked: true });
  exercise({ dt, dir: 1 });
}
console.log('[PASS] emergency reverse clearance');
