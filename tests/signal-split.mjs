// 줄이 긴 쪽에 초록불을 더 주는 배분(public/traffic-ext/signal-split.js): 켜진 불이 건너뛰지 않고, 건너는 시간이 남고, 줄이 없어지면 계획으로 돌아간다.
// Usage: node tests/signal-split.mjs
import assert from 'node:assert/strict';
import { createSplit, MIN_S } from '../public/traffic-ext/signal-split.js';
import { signalPhaseState, leftArrow } from '../src/traffic/signals.js';

const DT = 1 / 30, laneCount = () => 2;
// queue(t): [축 0에 선 차, 축 1에 선 차]
function drive({ s1 = 21, na = 0, off = 5, flags = 13, real = 1, secs = 600, queue }) {
  const L = [0, 0, 0, 1, off, 10, flags, 8]; Object.assign(L, { s1, na, stem: 0, real });
  const E = [0, 1].map(ea => ({ el: 0, ea })), agents = Array.from({ length: 24 }, (_, i) => ({ active: false, edge: E[i % 2], motion: [0, 0], bx: -1 }));
  const split = createSplit({ agents, lights: [L], laneCount }), out = { veh: 0, ped: 0 }, walk = [Infinity, Infinity], since = [0, 0], old = [-1, -1], seen = [];
  for (let t = 0; t < secs; t += DT) {
    const q = queue(t);
    agents.forEach((a, i) => { a.active = (i >> 1) < q[i % 2]; });
    split.update(t);
    let open = 0;
    for (const ax of [0, 1]) {
      const { veh, ped } = signalPhaseState(L, t, ax, out), go = veh === 0 ? 1 : 0;
      open += veh < .9 ? 1 : 0;
      // 초록 다음은 황색이다. 바로 빨강이나 화살표로 건너뛰면 차가 급히 선다
      if (old[ax] === 0) assert.ok(veh === 0 || veh === .5, `axis ${ax}: green jumped to ${veh} at ${t.toFixed(1)} s`);
      if (go && old[ax] !== 0) since[ax] = t;
      if (!go && old[ax] === 0 && t > 60) walk[ax] = Math.min(walk[ax], t - since[ax]);
      assert.ok(flags & 2 || !(ped > 0 && veh > .4), 'walk light only beside a green');
      old[ax] = veh;
    }
    assert.ok(open < 2, `both axes open at ${t.toFixed(1)} s`);
    seen.push(L.s1);
  }
  return { L, seen, walk, left: split.seen.size };
}

// 1. 한쪽 줄만 길면 그쪽 몫이 늘지만, 다른 쪽은 화살표를 빼고도 건널 시간 7초가 남는다
for (const [ax, q] of [[0, [10, 1]], [1, [1, 10]]]) for (const off of [0, 5, 33.5]) {
  const r = drive({ off, queue: () => q }), own = ax ? 42 - r.L.s1 : r.L.s1;
  assert.ok(own > 23.5 && own <= 42 - MIN_S - 3.5, `axis ${ax} gets ${own} s`);
  assert.ok(Math.min(...r.walk) > 6.9, `shortest green ${r.walk}`);
}
// 2. 화살표가 없는 축은 MIN_S까지
{ const r = drive({ s1: 26, na: 2, queue: () => [10, 0] }); assert.equal(leftArrow(r.L, 1), 0); assert.equal(r.L.s1, 42 - MIN_S); assert.ok(r.walk[1] > 9.9); }
// 3. 계획이 이미 최소보다 짧으면 더 줄이지도, 억지로 늘리지도 않는다
{ const r = drive({ s1: 30, na: 2, queue: () => [10, 0] }); assert.equal(r.L.s1, 30); }
// 4. 줄이 비슷하면 그대로, 사라지면 계획한 값으로 돌아가고 기억을 지운다
{ const r = drive({ queue: () => [5, 5] }); assert.ok(r.seen.every(s => s === 21)); }
{ const r = drive({ queue: t => t < 300 ? [10, 0] : [0, 0] }); assert.ok(Math.max(...r.seen) > 23); assert.equal(r.L.s1, 21); assert.equal(r.left, 0); }
// 5. 서울 밖 추정 신호와 대각선 횡단 신호는 건드리지 않는다
for (const o of [{ real: 0 }, { flags: 15 }]) assert.ok(drive({ ...o, queue: () => [10, 0] }).seen.every(s => s === 21));
console.log('[PASS] signal-split: the longer queue gets more green, no lamp skips yellow, the crossing time stays, the plan returns');
