// 자동차보험 (lib/car-insurance.js): 발표 값과 맞는지, 한 해에 한 번 저마다 다른 달에 저축에서 나가는지
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MILEAGE, OWN, RISE, INS_IN_SPEND, renewalMonth, ownDamage, isOnline, premium, mileageBack, renewIn } from '../public/lib/car-insurance.js';
import { carOf } from '../public/lib/car-tax.js';
import { monthOf, settleWallet } from '../public/god/body.js';
const near = (a, b, d, why) => assert.ok(Math.abs(a - b) <= d, `${why}: ${a}, expected ${b}`);
const mean = (a, f) => a.reduce((s, x) => s + f(x), 0) / a.length;
const src = p => fs.readFileSync(new URL('../public/' + p, import.meta.url), 'utf8'), read = p => JSON.parse(src(p));
const day = (m, d) => Date.UTC(2026, m - 1, d, 3);

// 서울 거리 시민 가운데 살림을 맡은 사람의 차: 2025년 평균 보험료, 자기차량손해, 온라인, 돌려받는 몫
const heads = read('data/npc/seoul-citizens.json').citizens.flatMap(n => [...Array(40)].map((_, i) => ({ ...n, uuid: n.uuid + ':' + i })))
  .map(n => ({ n, id: n.uuid, age: +n.age, mo: monthOf(n, day(11, 10)) })).filter(h => h.mo.head && h.mo.stock);
const owners = heads.map(h => ({ ...h, car: carOf(h.mo.regId, h.id, 2025) })).filter(h => h.car).map(h => {
  const fee = premium(h.car, h.age, h.id, 2025, 6);
  return { ...h, fee, back: mileageBack(fee, h.id, 2025) };
});
const paid = owners.filter(h => h.back);
near(mean(owners, h => h.fee - h.back) / 1e4, 68, 2, 'mean premium after refunds');
near(mean(owners, h => h.back) / mean(owners, h => h.fee), .102, .008, 'refunds in all premiums');
near(paid.length / owners.length, MILEAGE.join * MILEAGE.back, .03, 'refunded');
near(mean(paid, h => h.back) / 1e4, MILEAGE.man, .6, 'mean refund');
near(mean(owners, h => +ownDamage(h.car, h.id)), .858, .025, 'own damage');
near(mean(owners, h => +isOnline(h.age, h.id)), .514, .06, 'online');
assert.ok(owners.every(h => h.back < h.fee && h.fee > 15e4 && h.fee < 40e5));
near(mean(owners, h => h.fee - h.back) * owners.length / heads.length / 12 / mean(heads, h => h.mo.C), INS_IN_SPEND, .002, 'share of spending');

// 같은 사람이면 새 차, 큰 차, 전기차가 비싸고, 스물둘은 마흔다섯보다 비싸다. 한 번 뺀 자기차량손해는 돌아오지 않는다
const ids = [...Array(400)].map((_, i) => 'car' + i), car = (cc, age) => ({ cc, age });
for (const id of ids) {
  const fee = (c, age = 45) => premium(c, age, id, 2025, 6);
  assert.ok(fee(car(998, 5)) < fee(car(1598, 5)) && fee(car(1598, 5)) < fee(car(1998, 5)) && fee(car(1998, 5)) < fee(car(2497, 5)));
  const years = [...Array(16)].map((_, i) => i + 1);
  assert.ok(years.every(a => a === 1 || fee(car(1598, a)) <= fee(car(1598, a - 1))));
  assert.ok(years.every(a => a === 1 || !ownDamage(car(1598, a), id) || ownDamage(car(1598, a - 1), id)));
  assert.ok(fee(car(1598, 5), 22) > fee(car(1598, 5), 45));
}
near(mean(ids, id => +ownDamage(car(0, 9), id)), OWN.ev, .03, 'own damage of electric cars');

// 2026년 3월에 드는 보험부터 오른다. 그 앞은 그대로
near(mean(ids, id => premium(car(1598, 5), 45, id, 2026, 3) / premium(car(1598, 5), 45, id, 2026, 2)), RISE.k, .001, 'rise');
assert.ok(ids.every(id => premium(car(1598, 5), 45, id, 2026, 2) === premium(car(1598, 5), 45, id, 2025, 12) && premium(car(1598, 5), 45, id, 2027, 1) === premium(car(1598, 5), 45, id, 2026, 3)));

// 드는 달은 열두 달에 고르고, 한 해에 한 번이며, 차가 없으면 내지 않는다
const months = Array(13).fill(0);
for (const h of heads) months[renewalMonth(h.id)]++;
assert.ok(months.slice(1).every(c => Math.abs(c / heads.length - 1 / 12) < .025), String(months));
for (const h of heads.slice(0, 300)) {
  const due = [...Array(12)].map((_, i) => renewIn(h.mo.regId, h.age, h.id, 2026, i + 1)).filter(Boolean);
  assert.equal(due.length, carOf(h.mo.regId, h.id, 2026) ? 1 : 0);
  assert.ok(due.every(r => r.pay === r.fee - r.back && r.pay > 0));
}

// 지갑: 드는 달 월급날에 저축에서 빠지고, 지갑으로 들어오는 돈은 그대로다
const buyer = heads.find(h => renewalMonth(h.id) === 6 && monthOf(h.n, day(6, 10)).icBack && h.mo.gross > 0 && !/공무원|교사/.test(h.n.occupation || ''));
const mo = monthOf(buyer.n, day(6, 25)), s = settleWallet(buyer.n, 3e6, 48, day(6, 26));
assert.ok(mo.ic < 0 && mo.ic === mo.icBack - mo.icFee);
assert.ok(Object.is(monthOf(buyer.n, day(7, 10)).ic, 0));
assert.equal(s.pay, 1);
assert.equal(s.save, Math.round((mo.save + mo.jt + mo.tf + mo.ic + mo.it + mo.li + mo.si) / 100) * 100);
assert.equal(s.inc, Math.round((mo.net + mo.ye + mo.hi + mo.hb + mo.ei + mo.cc + mo.pt + mo.rt + mo.ct + mo.ca + mo.pen) / 100) * 100);

// 문구: 휴대폰 문자와 내 몸 화면, 영어
const en = read('i18n/en.json'), phone = read('data/phone.json').t, life = read('data/life-ui.json').t;
for (const t of [phone.payIc, phone.payIcBack, life.bodyIc, life.bodyIcBack]) assert.ok(t && en[t], t);
assert.ok(src('phone/phone.js').includes("'payIcBack' : 'payIc'") && src('life/life-ui.js').includes('T.bodyIcBack : T.bodyIc'));
console.log('[PASS] car-insurance', heads.length, owners.length, Math.round(mean(owners, h => h.fee - h.back)));
