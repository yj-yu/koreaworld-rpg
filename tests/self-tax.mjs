// 자영업자의 종합소득세 (lib/self-tax.js): 세율과 발표된 구간 평균에 맞는지, 5월과 11월에만 저축에서 나가는지
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PUBLISHED, PREPAY_MIN, levy, keep, yearTax, split, selfTax } from '../public/lib/self-tax.js';
import { monthOf, settleWallet } from '../public/god/body.js';
const near = (a, b, d, why) => assert.ok(Math.abs(a - b) <= d, `${why}: ${a}, expected ${b}`);
const src = p => fs.readFileSync(new URL('../public/' + p, import.meta.url), 'utf8'), read = p => JSON.parse(src(p));
const day = (m, d, y = 2026) => Date.UTC(y, m - 1, d, 3);

// 산출세액: 국세청 누진공제표(126만, 576만, 1,544만, 1,994만, 2,594만, 3,594만, 6,594만 원)로 따로 계산한 값과 같다
for (const [base, rate, off] of [[1000, .06, 0], [1400, .06, 0], [3000, .15, 126], [5000, .15, 126], [7000, .24, 576], [12000, .35, 1544], [20000, .38, 1994], [40000, .4, 2594], [70000, .42, 3594], [120000, .45, 6594]]) near(levy(base * 1e4), (base * rate - off) * 1e4, 1, 'levy ' + base);
assert.equal(levy(0), 0); assert.equal(levy(-5), 0);
for (const [income, base, tax] of PUBLISHED) near(levy(base * 1e6) * keep(income * 1e6) / 1e6, tax, .001, 'published ' + income);

// 이 모형의 공제(국민연금 9.5 %)로 계산한 세금을 발표된 구간 평균과 견준다. 2천만 ~ 1억 원. 평균에는 가족을 공제받는 사람이 섞여 있어
//   가족 한 명을 공제받는 사람으로 재면 15 % 안에서 맞고, 혼자인 사람은 평균보다 많이 낸다
const rows = PUBLISHED.slice(1, 5).map(([income, , tax]) => ({ income, tax, model: yearTax(income * 1e6, Math.min(income * 1e6, 6.59e6 * 12) * .095, 2) / 1e6, alone: yearTax(income * 1e6, Math.min(income * 1e6, 6.59e6 * 12) * .095, 1) / 1e6 }));
for (const r of rows) { near(r.model / r.tax, 1, .15, 'income ' + r.income); assert.ok(r.alone > r.model); }

// 더 벌면 더 내고, 가족이 많으면 덜 내고, 세금이 번 돈보다 크지 않다
for (let man = 100; man <= 3000; man += 25) {
  const inc = man * 12e4;
  assert.ok(yearTax(inc + 3e5) >= yearTax(inc) && yearTax(inc, 0, 3) <= yearTax(inc) && yearTax(inc) < inc * .45, String(man));
}

// 나누기: 절반이 50만 원 미만이면 중간예납이 없고, 지방소득세 10 %는 5월에
assert.deepEqual(split(999990), { prepay: 0, report: 1099980 });
assert.deepEqual(split(1000000), { prepay: 500000, report: 600000 });
assert.deepEqual(split(3333330), { prepay: 1666000, report: 2000660 });
assert.deepEqual(split(0), { prepay: 0, report: 0 });

const who = { gross: 5e6, pension: 475000, health: 383000, people: 1 };
const year = [...Array(12)].map((_, i) => selfTax({ ...who, month: i + 1 }));
assert.deepEqual(year.flatMap((r, i) => r.pay ? [i + 1] : []), [5, 11]);
near(year.reduce((s, r) => s + r.pay, 0), year[0].set * 12, 12, 'set aside covers the year');
assert.deepEqual(selfTax({ ...who, exempt: true, month: 5 }), { set: 0, pay: 0 });

// 시민: 가게 사장은 5월과 11월에만, 농부와 직장인은 내지 않는다
const base = { uuid: 'st1', age: 45, sex: '여자', district: '마포구', family_type: '혼자 거주', marital_status: '미혼', sim: { wageMan: 500 } };
const shop = { ...base, occupation: '마포구 가게 사장' }, farm = { ...base, occupation: '농림어업 숙련 종사자' }, office = { ...base, occupation: '경영 사무원' };
const at = (n, m) => monthOf(n, day(m, 10));
for (let m = 1; m <= 12; m++) {
  const s = at(shop, m);
  assert.equal(s.tax, 0); assert.equal(s.it < 0, m === 5 || m === 11, 'shop ' + m);
  if (s.it) assert.equal(s.itPre, m === 11);
  assert.ok(Object.is(at(farm, m).it, 0) && Object.is(at(office, m).it, 0));
}
assert.deepEqual([at(shop, 6).self, at(farm, 6).self, at(office, 6).self], ['shop', 'farm', '']);
assert.ok(at(office, 6).tax > 0 && at(farm, 6).tax === 0);
// 떼어 두는 몫만큼 생활비를 늘리지 않는다: 세금이 없는 농부가 같은 돈을 벌면 더 쓴다
assert.ok(at(shop, 6).C < at(farm, 6).C && at(shop, 6).net === at(farm, 6).net);
assert.ok(-at(shop, 11).it >= PREPAY_MIN);

// 지갑: 세금은 저축에서 빠지고 생활비 통장에 들어오는 돈은 그대로
for (const m of [5, 6, 11]) {
  const mo = monthOf(shop, day(m, 25)), s = settleWallet(shop, 3e6, 10 * 24, day(m, 27));
  assert.equal(s.pay, 1);
  near(s.save, mo.save + mo.jt + mo.tf + mo.ic + mo.it + mo.li + mo.si, 100, 'savings ' + m);
  near(s.inc, mo.net + mo.ye + mo.hi + mo.hb + mo.ei + mo.cc + mo.pt + mo.rt + mo.ct + mo.ca + mo.pen, 100, 'income ' + m);
}

// 문구: 휴대폰 문자와 내 몸 화면, 영어
const en = read('i18n/en.json'), phone = read('data/phone.json').t, life = read('data/life-ui.json').t;
for (const t of [phone.payIt, phone.payItPre, phone.ownIn, phone.farmIn, life.bodyPaySelf, life.bodyPayFarm, life.bodyIt, life.bodyItPre]) assert.ok(t && en[t], t);
assert.ok(src('phone/phone.js').includes("f(mo.itPre ? 'payItPre' : 'payIt'") && src('life/life-ui.js').includes('m.itPre ? T.bodyItPre : T.bodyIt'));
console.log('[PASS] self-tax', rows.map(r => `${r.income}: ${r.model.toFixed(2)} / ${r.tax}`).join(', '), 'shop', at(shop, 5).it, at(shop, 11).it);
