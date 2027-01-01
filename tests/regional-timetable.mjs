// 지방 열차 시각표의 작은 부품들(public/props-ext/timetable/): 시계, 요일, 내보낼 때, 지연, 정차, 안내판 줄. 자료 없이 계산만 본다.
import assert from 'node:assert/strict';
import { createClock, AHEAD } from '../public/props-ext/timetable/clock.js';
import { createService } from '../public/props-ext/timetable/service.js';
import { runsOn, serviceTime, serviceWeekday } from '../public/props-ext/timetable/calendar.js';
import { createQueue, HOLD, SHORTEST } from '../public/props-ext/timetable/queue.js';
import { delayAt, delayOf } from '../public/props-ext/timetable/delay.js';
import { callsOf, ENDS, planOf, stationAt, WAIT, waitSec } from '../public/props-ext/timetable/stops.js';
import { departuresAt, hhmm } from '../public/props-ext/timetable/departures.js';
import { decodeTile, keysNear, KEEP, createStore } from '../public/props-ext/timetable/store.js';
import { itxCars, itxName, STOCK, TYPES } from '../public/props-ext/timetable/stock.js';
import { finish, listPasses, nearest, pickRun, timeAt } from '../public/props-ext/timetable/passes.js';

const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a} vs ${b}`);
// 시계: 40배로 1초에 한 번 움직이는 게임 시계의 배속을 재고, 멈추면 실제 속도로 AHEAD분까지만 이어 간다
{
  const c = createClock(); let h = 8;
  for (let i = 0; i < 1200; i++) { if (i % 20 === 0) h += 40 / 3600; c.step(.05, h); }
  near(c.rate, 40, 6, 'rate of a fast clock'); assert.ok(c.fast); near(c.min, h * 60, 1, 'follows the clock');
  const stop = h; for (let i = 0; i < 600; i++) c.step(1, stop);
  assert.ok(!c.fast, 'a stopped clock runs at real speed'); near(c.min, stop * 60 + 10, 1, 'ten real minutes on');
  for (let i = 0; i < 4000; i++) { c.step(1, stop); assert.ok(c.min <= stop * 60 + AHEAD + .1); }
  c.step(1, 3); assert.ok(c.jumped); near(c.min, 180, .01, 'jumps with the clock'); assert.equal(c.step(1, undefined), false);
  const r = createClock(); let t = 23.99; for (let i = 0; i < 200; i++) { t += 1 / 3600; r.step(1, t % 24); } assert.ok(!r.fast && r.min < 5, 'past midnight at real speed');
}
// 요일: 새벽 3시 전은 전날 운행일
assert.deepEqual(serviceTime(8.5, 3), { min: 510, wd: 3 }); assert.deepEqual(serviceTime(.5, 0), { min: 1470, wd: 6 }); assert.equal(serviceWeekday({ weekday: 5 }), 5);
assert.ok(runsOn(0b0000010, 1) && !runsOn(0b0000010, 0));
// 내보낼 때: 실제 속도면 제때, 선로가 막히면 HOLD분까지 기다리고, 빠른 시계면 간격을 둔다
{
  const list = [{ train: 1, t: 500 }, { train: 2, t: 502 }, { train: 3, t: 530, late: 4 }], lead = () => 120, q = createQueue(), at = {};
  for (let m = 490; m < 540; m += .1) { const p = q.next(6, list, { min: m, rate: 1, fast: false, jumped: m === 490, lead }); if (p) at[p.train] = m; }
  near(at[1], 498, .2, 'two minutes ahead'); near(at[2], 500, .2, 'second'); near(at[3], 532, .2, 'late train');
  const b = createQueue(); let n = 0; for (let m = 490; m < 520; m += .1) if (b.next(6, list, { min: m, rate: 1, fast: false, jumped: m === 490, lead, free: () => m > 500 + HOLD })) n++;
  assert.equal(n, 0, 'a blocked train is given up');
  const many = Array.from({ length: 600 }, (_, i) => ({ train: i, t: 400 + i })), f = createQueue(), sent = [];
  for (let s = 0; s < 600; s += .25) if (f.next(.25, many, { min: 410 + s * 40 / 60, rate: 40, fast: true, jumped: s === 0, lead })) sent.push(s);
  assert.ok(sent.length > 5 && sent.length <= 600 / SHORTEST + 1, `${sent.length} trains in ten minutes of a fast clock`); for (let i = 1; i < sent.length; i++) assert.ok(sent[i] - sent[i - 1] >= SHORTEST);
}
// A timetable poll spans several rendered frames. Seeking on the first
// frame must not dispatch a train from the skipped part of the morning.
function morning() {
  const index = { trains: [[1, 101, 127, 0, 0, 0, 0, 1], [1, 102, 127, 0, 0, 0, 0, 1]],
    stations: [['가', 0, 0], ['나', 1000, 0]] };
  const tile = decodeTile({ w: [[0, 0, 1000, 0]], p: [[0, 0, 503, 504], [0, 1, 506, 507]] });
  const service = createService({ store: { index, near: () => [tile] }, day: () => 20790 });
  const tick = (min, dt = .25) => service.step(dt, { px: 0, pz: 0, h: min / 60 });
  service.setRuns([{ pts: [[0, 0], [1000, 0]], L: 1000, D: [0, 1000] }]);
  for (let i = 0; i < 100 && !service.list.length; i++) tick(480);
  assert.equal(service.list.length, 2);
  return tick;
}
for (const first of [.05, .25]) {
  const tick = morning();
  assert.equal(tick(505, first), null);
  if (first < .25) assert.equal(tick(505, .25 - first), null, 'skip 08:23 after jumping to 08:25');
  assert.equal(tick(506, 60)?.no, 102, 'the first regular service after the jump still runs');
}
{
  const tick = morning();
  tick(undefined);
  tick(505, .05);
  assert.equal(tick(505, .2), null, 'resuming a missing clock does not catch up old trains');
}
// A long fast-forward interval must not suppress the first train after a seek.
{
  const q = createQueue();
  const list = [{ train: 1, t: 500 }, { train: 2, t: 526 }];
  const tick = (min, jumped = false) => q.next(.25, list, {
    min, rate: 40, fast: true, jumped, lead: () => 0,
  });
  tick(499);
  assert.equal(tick(500), list[0]);
  assert.equal(tick(525, true), null);
  assert.equal(tick(526), list[1]);
}
// 지연: 분위수를 지나고 줄지 않으며, 같은 날 같은 열차는 같다
assert.deepEqual([0, .25, .5, .9, 1].map(u => delayAt(u, 0, 2, 10)), [0, 0, 2, 10, 15]);
{ let p = -1; for (let u = 0; u <= 1; u += .01) { const v = delayAt(u, 1, 3, 9); assert.ok(v >= p); p = v; } const R = [0, 101, 127, 0, 2, 9]; assert.equal(delayOf(R, 20800), delayOf(R, 20800)); const D = Array.from({ length: 4000 }, (_, d) => delayOf(R, d)).sort((a, b) => a - b); near(D[2000], 2, 1, 'median'); near(D[3600], 9, 1, '90 %'); }
// 정차: 시각표의 역에만, 출발역과 종착역은 길게
const stations = [['가', 0, 0], ['나', 10000, 0], ['다', 20000, 0]];
assert.equal(stationAt(stations, 9800, 100), 1); assert.equal(stationAt(stations, 5000, 0), -1);
assert.equal(waitSec({ wait: 0 }), WAIT[0]); assert.equal(waitSec({ wait: 9 }), WAIT[1]); assert.equal(waitSec({ wait: 0 }, true), ENDS);
const tile = decodeTile({ w: [[0, 0, 10000, 0, 10000, 0]], p: [[0, 0, 480, 500, 0, 480, 0, 1, 489, 2, 2, 500, 0], [1, 1, 600, 620, 2, 600, 0, 0, 620, 0]] });
const index = { stations, trains: [[1, 1201, 127, 0, 0, 0, 0, 2], [0, 102, 1, 0, 0, 0, 2, 0]] };
assert.deepEqual(planOf([{ station: 1 }, { station: 7 }], callsOf([tile]).get(0), index.trains[0]).map(o => [o.q.station, o.dwell]), [[1, 105]]); assert.deepEqual(planOf([{ station: 1 }], callsOf([tile]).get(1), index.trains[1]), [], 'the KTX passes without stopping');
// 안내판 줄: 요일, 종착역, 지난 열차를 가린다
assert.equal(hhmm(1500), '01:00'); assert.deepEqual(departuresAt([tile], index, 1, { min: 480, wd: 3, day: 1 }).map(d => [d.time, d.type, d.to]), [['08:11', '무궁화호', '다']]);
assert.equal(departuresAt([tile], index, 2, { min: 480, wd: 3, day: 1 }).length, 0, 'nothing on Wednesday, and the terminus lists no departure'); assert.equal(departuresAt([tile], index, 2, { min: 480, wd: 0, day: 1 }).length, 1); assert.equal(departuresAt([tile], index, 1, { min: 492, wd: 3, day: 1 }).length, 0);
// 부산 08:50 행신행이 8분 늦으면 08:52 대전행이 먼저 떠난다. 예정 시각은 그대로 표시한다.
{
  const busan = { stations: [['부산'], ['행신'], ['대전']], trains: [[0, 20, 127, 2, 5, 10, 0, 1], [1, 1192, 127, 0, 0, 4, 0, 2]] };
  const board = { passes: [{ train: 0, calls: [0, 530, 0] }, { train: 1, calls: [0, 532, 0] }] };
  const next = (min, n) => departuresAt([board], busan, 0, { min, wd: 2, day: 20816, n }).map(d => [d.no, d.time, d.late]);
  assert.deepEqual(next(529, 1), [[1192, '08:52', 0]]);
  assert.deepEqual(next(533, 1), [[20, '08:50', 8]]);
  board.passes[1].calls[1] = 538;
  assert.deepEqual(next(529, 2), [[20, '08:50', 8], [1192, '08:58', 0]], 'scheduled time breaks an estimated departure tie');
}
// 길 위의 시각: 역에 선 시간을 지나 앞뒤로 나뉜다. 거꾸로 가는 열차는 반대로
near(timeAt(tile.passes[0], 20000, 5000, [[10000, 489, 491]]), 484.5, .01, 'halfway to the stop'); near(timeAt(tile.passes[0], 20000, 15000, [[10000, 489, 491]]), 495.5, .01, 'after the stop'); near(timeAt(tile.passes[1], 20000, 5000), 615, .01, 'the other way');
assert.equal(nearest(tile.ways[0].p, tile.ways[0].D, 5000, 30).d, 30);
// 복선: 동쪽(+x)으로 가는 열차는 왼쪽인 북쪽(-z) 선로, 서쪽은 남쪽 선로
{
  const run = z => ({ pts: [[3000, z, 0], [7000, z, 0]], D: [0, 4000], L: 4000 }), N = run(-2), S = run(2), M = finish(listPasses([N, S], [tile], 5000, 0, i => stations[i].slice(1)));
  assert.equal(M.matched.size, 2); const [a, b] = M.passes; assert.ok(a.r === N && a.dir === 1 && b.r === S && b.dir === -1, 'left hand running'); near(a.t, 484.5, .01, 'pass time');
  assert.equal(finish(listPasses([{ pts: [[5000, -900, 0], [5000, 900, 0]], D: [0, 1800], L: 1800 }], [tile], 5000, 0, i => stations[i].slice(1))).matched.size, 0, 'a crossing line does not match');
  assert.equal(pickRun([{ r: { L: 4000 }, at: { d: 5, x: 0, z: 2 } }, { r: { L: 4000 }, at: { d: 9, x: 0, z: -2 } }], 1, 0).at.z, -2);
}
// 자료 받기: 다 받기 전에는 null, 걸친 타일만, KEEP개까지만 남긴다
{
  assert.deepEqual(keysNear(8000, 8000), ['0_0']); assert.equal(keysNear(100, 100).length, 4);
  const asked = [], get = async u => { asked.push(String(u).split('/').pop()); return String(u).endsWith('regional-trains.json') ? { ...index, tiles: Array.from({ length: 20 }, (_, i) => i + '_0'), gaps: [] } : { w: [], p: [] }; }, s = createStore('http://x/', get), wait = () => new Promise(r => setTimeout(r));
  assert.equal(s.near(8000, 8000), null); await wait(); assert.equal(s.near(8000, 8000), null); await wait(); assert.equal(s.near(8000, 8000).length, 1); assert.deepEqual(asked, ['regional-trains.json', 'tt_0_0.json']);
  for (let i = 1; i < 20; i++) { s.near(8000 + i * 16000, 8000); await wait(); s.near(8000 + i * 16000, 8000); } assert.ok(s.tiles.size <= KEEP, `${s.tiles.size} tiles kept`);
}
assert.equal(STOCK.length, TYPES.length); assert.deepEqual(itxCars(3), [7, 7, ~7]); assert.deepEqual([0, 1, 5].map(i => itxName(i, 6, 2)), ['itxHead@2', 'itxMid@2', 'itxTail@2']);
console.log('[PASS] regional timetable: clock speed, service day, dispatch, delays, stops, left hand running, boards and tile cache');
