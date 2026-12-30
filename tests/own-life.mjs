// 내 캐릭터의 살림 (public/life/own-rules.js): 차값과 할부, 보증금과 월세, 하루의 돈, 서울살이 단계, 예전 저장
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../public/life/own-rules.js';
import * as U from '../public/life/upkeep.js';
import * as I from '../public/lib/car-insurance.js';
import { carBill } from '../public/lib/car-tax.js';
import { SCOPE, swap } from '../public/god/body.js';

const specs = JSON.parse(readFileSync(new URL('../public/data/world-static.json', import.meta.url))).fleetSpecs.map(s => s[0]);
for (const id of Object.keys(R.CARS)) assert.ok(specs.includes(id), id);
for (const id of ['police_ev', 'ambulance', 'firetruck', 'swat', 'sedan_mid', 'shuttle', 'heli', 'airliner', 'toString']) assert.ok(!R.canBuy(id), id);

// 시작: 원룸 하나와 오토바이 하나
const o = R.fresh();
assert.ok(R.valid(o) && R.valid(R.citizen()) && R.valid(R.veteran({ home: {} })));
assert.deepEqual(o.cars.map(c => c.id), ['scooter_125']); assert.equal(o.home.type, 'studio');

// 취득세와 할부
assert.equal(R.carOffer('sedan_c').tax, 2058000);
assert.equal(R.carOffer('kcar_box').tax, 0);                 // 1,875만 원 아래 경차는 감면으로 0
assert.equal(R.carOffer('suv_ev').tax, 2303000);
for (const id of Object.keys(R.CARS)) for (const used of [true, false]) {
  const f = R.carOffer(id, used); assert.equal(f.down - f.tax + f.loan, f.price);
  assert.ok(f.monthly * 36 > f.loan && f.monthly * 36 < f.loan * 1.2);
}
// 사고 바로 팔면 손해다
for (const id of Object.keys(R.CARS)) if (id !== 'scooter_125') for (const used of [true, false]) {
  const p = R.fresh(); p.n.job = 10; const paid = R.buyCar(p, id, used, false); assert.ok(R.sellCar(p, id) < paid); assert.equal(p.cur, 'scooter_125');
  const l = R.buyCar(p, id, used, true); assert.ok(R.sellCar(p, id) < l, id + ' loan');
}
assert.equal(R.blockCar(o, 'kcar_box', true, false, 1e9), ''); assert.equal(R.blockCar(o, 'kcar_box', true, true, 1e9), 'work');
assert.equal(R.blockCar(o, 'kcar_box', true, false, 100), 'poor'); assert.equal(R.blockCar(o, 'scooter_125', true, false, 1e9), 'has');

// 할부는 36개월 뒤 끝난다
{ const p = R.fresh(); p.n.job = 10; R.buyCar(p, 'kcar_box', true, true); for (let i = 0; i < 36 * 30; i++) { assert.ok(p.cars[1].loan); R.passDay(p, 1e9); } assert.ok(!p.cars[1].loan); }

// 첫 달 월세는 냈다. 관리비, 공과금, 보험은 첫날부터. 모자라면 밀리고 밀린 동안 새로 못 산다
{ const p = R.fresh(), bill = R.daily(p), live = bill.home + bill.keep; assert.equal(bill.rent, 0); assert.ok(live > 4000 && live < 6000, live);
  for (let i = 0; i < 30; i++) assert.ok(Math.abs(R.passDay(p, 1e6) - live) <= 20);
  const day = R.passDay(p, 1e6); assert.ok(Math.abs(day - live - 21330) <= 20); assert.equal(R.passDay(p, 1000), 1000); assert.ok(p.due > 0);
  assert.equal(R.blockCar(p, 'kcar_box', true, false, 1e9), 'due'); const due = p.due; assert.ok(Math.abs(R.passDay(p, 1e6) - due - day) <= 20); assert.equal(p.due, 0); }

// 차를 가진 값: 세금은 시민의 자동차세와 같은 셈, 보험은 시민의 보험과 같은 표. 125cc 이륜차에는 세금이 없다
for (const id of Object.keys(R.CARS)) { assert.ok(U.SPEC[id], id); for (const age of [0, 7, 15]) { const y = R.yearly(id, age); assert.ok(y.ins > 1e5 && y.fix > 0 && y.km > 0 && y.tax >= 0, id); } }
assert.equal(R.yearly('scooter_125', 7).tax, 0); assert.equal(R.yearly('truck_1t', 0).tax, 28500); assert.equal(R.yearly('suv_ev', 7).tax, 130000);
assert.equal(R.yearly('sedan_c', 0).tax, Math.round(1598 * 140 * 1.3 / 10) * 10); assert.ok(Math.abs(R.yearly('sedan_c', 7).tax - 2 * carBill({ cc: 1598, age: 8 }, 6)) <= 20);
assert.ok(R.yearly('kcar_box', 7).ins < R.yearly('sedan_c', 7).ins && R.yearly('sedan_c', 7).ins < R.yearly('suv_ev', 7).ins && R.yearly('suv_ev', 0).ins < R.yearly('roadster', 0).ins);
assert.equal(U.INS.gross, I.GROSS); assert.equal(U.INS.norm, I.NORM); assert.equal(U.INS.rise, I.RISE.k); assert.deepEqual(U.INS.kind, I.KIND); assert.equal(U.INS.old, I.BODY.old); assert.equal(U.INS.fresh, I.BODY.fresh);
assert.ok(Math.abs(R.yearly('sedan_c', 7).ins - 68e4) < 15e4, 'near the published average');
// 달린 만큼 그날의 정비비에 들고, 내지 않는 날로 넘어가지 않는다
{ const p = R.fresh(), a = R.daily(p).keep; R.drove(p, 'scooter_125', 40); R.drove(p, 'heli', 40); assert.equal(R.daily(p).keep - a, 600); assert.ok(R.valid(p)); R.passDay(p, 1e6); assert.ok(Math.abs(R.daily(p).keep - a) <= 10); }
// 시민이 원래 타던 세단은 그 집 살림에서 내므로 겹치지 않는다. 새로 산 차만 낸다
{ const c = R.citizen(); assert.deepEqual(R.daily(c), { rent: 0, home: 0, car: 0, keep: 0 }); R.buyCar(c, 'kcar_box', true, false); assert.ok(R.daily(c).keep > 1000); }
// 관리비: 서울 밖은 낮고, 시민의 몸은 공과금을 생활비에서 이미 낸다. 서울 84㎡의 1월은 발표 값(31.9만 원) 둘레
{ const { seasonalUtility } = await import('../public/lib/kr-life-economy.js'), jan = seasonalUtility(1, 'seoul', U.HOME.apt84.hh).extraWon, h = R.homeCost('apt84', { extra: jan });
  assert.ok(Math.abs(h.fee + h.util - 319000) < 15000, h.fee + h.util); assert.ok(R.homeCost('apt84', { seoul: false }).fee < R.homeCost('apt84').fee); assert.equal(R.homeCost('studio', { life: true, extra: 5e4 }).util, 0);
  assert.deepEqual(R.homeCost(null), R.homeCost('studio')); for (const t of Object.keys(R.HOMES)) assert.ok(U.HOME[t], t); }

// 이사: 보증금은 돌려받고, 대출로 돈이 생기지는 않는다
{ const p = R.fresh(), a = R.moveOffer(p, R.homeOffer('villa')); assert.equal(a.loan, 0); assert.equal(a.pay, 2e7 + a.fee);
  p.n.job = 10; for (const t of ['villa', 'apt59', 'apt84']) { const m = R.moveOffer(p, R.homeOffer(t)); assert.ok(m.pay >= m.fee, t); }
  const v = R.moveOffer(p, R.homeOffer('villa')); assert.equal(R.moveIn(p, v), v.pay); assert.equal(p.home.loan, 1.5e7); assert.equal(v.pay, 5e6 + v.fee);
  assert.ok(R.daily(p).rent > R.homeOffer('villa').rent / 30); }
assert.ok(R.homeOffer('studio', .6).rent < R.homeOffer('studio').rent);

// 열 단계: 앞 단계를 건너뛰지 않고, 먼저 해 둔 일은 차례가 오면 바로 넘어간다
{ const p = R.fresh(); assert.equal(R.STEPS.length, 10); p.n.race = 1; assert.deepEqual(R.advance(p), []); assert.equal(R.progress(p).i, 0);
  Object.assign(p.n, { job: 10, km: 3, in: 1, help: 3, gu: ['a', 'b', 'c', 'd', 'e'] }); assert.deepEqual(R.advance(p), [0, 1, 2, 3, 4, 5]);
  R.buyCar(p, 'kcar_box', true, false); assert.deepEqual(R.advance(p), [6, 7]); R.sellCar(p, 'kcar_box');
  R.moveIn(p, R.moveOffer(p, R.homeOffer('villa'))); R.moveIn(p, R.moveOffer(p, R.homeOffer('apt59'))); assert.deepEqual(R.advance(p), [8, 9]); assert.equal(R.progress(p), null); }

// 예전 저장: 세단과 계약한 집이 남고 월세가 새로 생기지 않는다. 관리비와 차 유지비는 낸다
{ const p = R.veteran({ home: { name: '집' }, jobs: 12 }); assert.ok(R.has(p, 'sedan_c') && R.has(p, 'scooter_125')); assert.equal(p.cur, 'sedan_c'); assert.equal(p.home.rent, 0); assert.equal(R.daily(p).rent, 0); assert.ok(R.passDay(p, 1e6) < 1e4); }
assert.ok(!R.valid({ v: 1, cars: [{ id: 'nope', age: 0, at: 0 }], n: { gu: [] }, day: 0, due: 0, step: 0, home: null }));

// 시민으로 살다 와도 내 살림은 그대로
{ const m = new Map(), ls = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }, K = 'seoulworld-rpg.own.v1';
  assert.equal(SCOPE[K], '*'); ls.setItem(K, JSON.stringify(R.fresh())); ls.setItem('seoulworld.quests.v1', '{"won":5000,"xp":3}');
  swap(ls, 'sim:1', () => ({ 'seoulworld.quests.v1': { won: 9 } })); assert.equal(ls.getItem(K), null);
  swap(ls, 'me'); assert.deepEqual(JSON.parse(ls.getItem(K)), R.fresh()); assert.equal(JSON.parse(ls.getItem('seoulworld.quests.v1')).won, 5000); }
console.log('own life: ok');
