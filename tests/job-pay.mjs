// 근무 보수(public/jobs/pay.js): 한 시간 벌이가 실제 한 달 실수령 / 18시간과 맞고, 경력이 오를수록 커지고, 멀리 가는 일이 손해가 아니고, 119 보수도 같은 표를 쓴다.
// Pay per job follows real monthly take-home over the 18 hours of play a game month lasts, and rises along the career.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WAGE, MONTH_H, SEC, USUAL, hourly, worth } from '../public/jobs/pay.js';
import { DUTY, JOB, settle, taxiFare, quickTip, limitOf, tripScale, rankOf } from '../public/quests/shift.js';
import { MONTH, DAY_S } from '../public/life/own-rules.js';
import { netPay } from '../public/lib/kr-paycheck.js';
import { share } from '../public/jobs/fish.js';

assert.deepEqual(Object.keys(WAGE).sort(), [...DUTY].sort(), '근무마다 임금이 있다');
assert.equal(MONTH_H, MONTH * DAY_S / 3600, '월세와 같은 한 달');
const day = Date.parse('2026-12-28T00:00:00+09:00');
for (const [k, [gross, net]] of Object.entries(WAGE)) assert.equal(net, Math.round(netPay(gross * 1e4, day, 40) / 1e4), k);

// 쉬지 않고 한 시간 일하기. done: 그 일을 직접 마친 횟수
function hour(kind, sec, base, done = 0, extra = {}) {
  let t = 0, won = 0, shift = { n: JOB.comboMax, at: 1e12 }; const start = done;
  for (; t < 3600 * 3; done++) { t += sec; const r = settle({ base, xp: 0, ...extra, shift, done: start, now: 1e12 + t * 1e3 }); won += r.won; shift = r.shift; }
  return won / t * 3600;
}
const mean = { football: SEC.football(), baseball: SEC.baseball('bat'), snow: SEC.snow(), sanitation: SEC.sanitation(), tow: .45 * SEC.tow(1000) + .28 * SEC.battery() + .27 * SEC.flat(), police: .3 * SEC.hitrun() + .15 * SEC.drunk() + .3 * SEC.snatch() + .25 * SEC.quarrel(),
  amb: SEC.amb(215, 1028), fire: SEC.fire(215), bus: 5 * SEC.bus(430), metro: 134, ktx: 309, air: SEC.air(9800), pilot: SEC.pilot(), doctor: SEC.doctor(), fish: SEC.fish(), aquaculture: SEC.aquaculture() };
const per = {};
for (const k of DUTY) {
  per[k] = hour(k, mean[k], worth(k, mean[k]), JOB.ranks[2]);
  assert.ok(Math.abs(per[k] / hourly(k) - 1) < .04, `${k}: ${Math.round(per[k])} / ${Math.round(hourly(k))}`);
  assert.ok(mean[k] < JOB.windowMin * 60, `${k}: 연속이 이어진다`); assert.ok(hour(k, mean[k], worth(k, mean[k]), 1e3) < hourly(k) * 1.25, k);
}
const taxi = done => { const r = rankOf(done), d = 1200 * tripScale(r), route = d * 1.3, limit = limitOf('taxi', route), t = limit * .6; return hour('taxi', t + 60, taxiFare(d), done, { tip: quickTip(t, limit, route), drove: true }); };
console.log('won per hour', JSON.stringify({ taxi: [taxi(0), taxi(1e3)].map(Math.round), ...Object.fromEntries(Object.entries(per).map(([k, v]) => [k, Math.round(v)])) }));
assert.ok(per.tow > taxi(0) && per.bus > taxi(1e3), '택시 다음 일이 택시보다 낫다');
for (const [a, b] of [['tow', 'bus'], ['bus', 'metro'], ['metro', 'ktx'], ['ktx', 'pilot'], ['bus', 'amb'], ['amb', 'doctor'], ['amb', 'air'], ['air', 'pilot']]) assert.ok(per[b] > per[a] * 1.05, `${a} < ${b}`);
assert.ok(per.doctor < taxi(1e3) * 5, '맨 위도 택시의 다섯 배를 넘지 않는다');

// 멀수록 더 받고, 무게대로 나눈 어부의 몫은 보통 날에 표와 같다
for (const f of ['tow', 'air', 'bus', 'fire', 'escort']) assert.ok(SEC[f](3000) > SEC[f](500), f);
assert.ok(worth('amb', SEC.amb(200, 4000)) > worth('amb', SEC.amb(200, 500)) * 1.5); assert.equal(share(153), worth('fish', SEC.fish())); assert.ok(share(222) > share(90) * 2);
assert.equal(USUAL, 1.7);

// 보수는 표 한 곳에서만 온다
for (const f of ['tow', 'air', 'police', 'pilot', 'doctor', 'fish', 'duty', 'bus', 'metro']) assert.match(fs.readFileSync(new URL(`../public/jobs/${f}.js`, import.meta.url), 'utf8'), /from '\.\/pay\.js'/, f);
assert.match(fs.readFileSync(new URL('../public/carjack/carjack.js', import.meta.url), 'utf8'), /duty\.worth\('amb'[^]*duty\.worth\('fire'/);
console.log('job pay OK');
