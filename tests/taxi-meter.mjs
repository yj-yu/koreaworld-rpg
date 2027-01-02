// 폰 택시 미터(public/phone/taxi-meter.js): 여럿이 함께 하는 세계의 실제 주행은 달린 만큼 낸다.
// 서울 중형택시 기본 4,800원(1.6 km), 131 m마다 100원, 시속 15.72 km 아래 30초마다 100원
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
const { newMeter, meterTick, meterFare, TIME_S } = await import('../public/phone/taxi-meter.js');
const eco = await import('../public/lib/kr-life-economy.js');
const q = eco.calcTaxiFare({ distM: 5000 / 1.3, region: 'seoul', hour: 12 }), tariff = { base: q.base, baseM: q.baseM, stepM: q.stepM, nightRate: q.nightRate };
assert.deepEqual([tariff.base, tariff.baseM, tariff.stepM, TIME_S], [4800, 1600, 131, 30], 'Seoul tariff comes from the repo data');
assert.equal(meterFare({ m: 500 }, tariff), 4800, '0.5 km is the base fare');
assert.equal(meterFare({ m: 1600 }, tariff), 4800, '1.6 km is still the base fare');
assert.equal(meterFare({ m: 1601 }, tariff), 4900);
assert.equal(meterFare({ m: 5000 }, tariff), 4800 + Math.ceil(3400 / 131) * 100, '5 km');
assert.equal(meterFare({ m: 5000 }, tariff), q.fare, 'the meter and the estimate agree for the same road distance');
assert.equal(meterFare({ m: 5000 }, { ...tariff, nightRate: 1.2 }), 8900, '20 % at 22 and 2 to 4');
assert.equal(meterFare({ m: 5000 }, { ...tariff, nightRate: eco.calcTaxiFare({ distM: 1, region: 'seoul', hour: 0 }).nightRate }), 10400, '40 % from 23 to 2');
assert.equal(meterFare({ m: 5000, slowS: 90 }, tariff), 7700, '90 slow seconds are three more steps');
assert.equal(meterFare({ m: 1000, hopM: 4000 }, tariff), q.fare, 'a hopped rest is charged as in the estimate');
assert.equal(meterFare({ m: 9000 }, { ...tariff, cap: q.fare }), q.fare, 'never more than the quote');
assert.equal(meterFare({ m: 5000 }, { ...tariff, k: 1.2 }), 8900, 'out of city share');
// early exit after 2 km of a 5 km quote: 5,200 won, 2,200 won less than the quote
assert.equal(q.fare - meterFare({ m: 2000 }, { ...tariff, cap: q.fare }), 2200);
// ticks: 60 fps at 36 km/h for 100 s is 1 km with no slow time, a 400 m jump and a 60 s pause are not counted, then 60 s of crawling at 3.6 km/h
const M = newMeter(0, 0, 0); let x = 0, t = 0;
for (let i = 0; i < 6000; i++) meterTick(M, x += 1 / 6, 0, t += 1 / 60);
assert.ok(Math.abs(M.m - 1000) < 1e-6 && M.slowS === 0);
meterTick(M, x += 400, 0, t += 1 / 60); meterTick(M, x += 1, 0, t += 60);
assert.ok(Math.abs(M.m - 1000) < 1e-6 && M.slowS === 0, 'jumps and long gaps are ignored');
for (let i = 0; i < 3600; i++) meterTick(M, x += 1 / 60, 0, t += 1 / 60);
assert.ok(Math.abs(M.m - 1060) < 1e-6 && Math.abs(M.slowS - 60) < 1e-6);
assert.equal(meterFare(M, tariff), 4800, '1,060 m and 60 slow seconds stay inside the base stretch');
const P = JSON.parse(read('data/phone.json')).t, E = JSON.parse(read('i18n/en.json'));
for (const k of ['taxiDoneM', 'taxiOffM']) { assert.ok(P[k].includes('{m}') && P[k].includes('{f}')); assert.ok(E[P[k]].includes('{m}') && E[P[k]].includes('{f}') && E[P[k]].includes('{n}')); }
const src = String(read('phone/phone.js'));
assert.ok(/tp\.due \?\? X\(tp\.base/.test(src) && /cap: tp\.fare/.test(src) && /trip\.meter && st\.mode === 'drive'/.test(src), 'only a live ride with a meter changes what is paid');
console.log('[PASS] taxi meter: base stretch, distance and time steps, night, hop, cap, early exit, tick filter');
