// 월급 실수령 (public/lib/kr-paycheck.js takeHome: 4대 보험 근로자 몫 + 간이세액표 소득세, 그 날 요율) 과 body.js 배선
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { takeHome, incomeTax, ratesAt, NP_CAP, netPay } from '../public/lib/kr-paycheck.js';

const d26 = Date.parse('2026-12-13T12:00:00+09:00'), d27 = Date.parse('2027-03-02T12:00:00+09:00');
// 1. 요율: 2027년부터 국민연금 5%, 장기요양 0.4997%
assert.equal(ratesAt(d26).np, .0475); assert.equal(ratesAt(d27).np, .05); assert.equal(ratesAt(Date.parse('2026-12-31T23:59:00+09:00')).np, .0475);
// 2. 간이세액표 예시 값 그대로, 사이는 곧게
assert.equal(incomeTax(3e6), 61110); assert.equal(incomeTax(5e6), 224580); assert.equal(incomeTax(1e6), 0);
assert.ok(incomeTax(3.5e6) > 61110 && incomeTax(3.5e6) < 132250);
// 3. 300만 원(2026): 보험 291,522 + 세금 67,221 -> 약 264만 원 (88%)
const p3 = takeHome(3e6, d26);
assert.equal(p3.ins, 291522); assert.equal(p3.tax, 67221); assert.equal(p3.net, 2641250);
// 4. 실수령 비율은 월급이 오를수록 줄고(누진), 2027이 조금 적다
const r = g => netPay(g, d26) / g; assert.ok(r(2e6) > r(3e6) && r(3e6) > r(5e6) && r(5e6) > r(1e7));
assert.ok(r(2e6) > .88 && r(2e6) < .9 && r(5e6) > .84 && r(5e6) < .86 && r(1e7) > .7 && r(1e7) < .8, 'ratios');
assert.ok(netPay(3e6, d27) < netPay(3e6, d26));
// 5. 국민연금 상한
assert.equal(takeHome(2e7, d26).ins - takeHome(1.9e7, d26).ins, Math.round(1e6 * (.03595 + .004724 + .009)), 'pension capped at ' + NP_CAP);
assert.equal(takeHome(0).net, 0); assert.equal(takeHome(-5).net, 0);
// 6. 몸의 지갑이 씀 (평균 0.85 대신)
const body = fs.readFileSync(new URL('../public/god/body.js', import.meta.url), 'utf8');
assert.ok(body.includes(`import { netPay, takeHome, yearEnd, YEAR_END, hiSettle, holBonus, eitc, EITC, npOn, NP_AVG_MAN, workPension, oldPension, OLD_PEN_IDLE, OLD_PEN_NONE, propTax, resTax, childAllow, wageK, oldIncK, dispK } from '../lib/kr-paycheck.js';`), 'import');
assert.ok(body.includes("pc = job ? takeHome(gross, t, n.age, SELF.test(n.occupation || '')) : null /* 자영업자는 지역가입자 보험료 */, net = pc ? pc.net : gross;"), 'monthOf');
assert.doesNotMatch(body.replace(/TAKE = 0\.85/, ''), /\* TAKE\b/);
const { monthOf } = await import('../public/god/body.js');
for (const t of [d26, d27]) {
  const budget = monthOf({ age: 41, occupation: '회사원', sim: { wageMan: 300 } }, t);
  const { net, ins, tax } = budget;
  assert.deepEqual({ net, ins, tax }, takeHome(3e6, t, 41), 'wallet uses the selected year');
}
const m = monthOf({ uuid: 'x', age: 41, occupation: '사무원', family_type: '혼자 거주' }, d26);
assert.ok(m.net > 0 && m.net % 10 === 0);
assert.ok(m.gross > m.net && Math.abs(m.gross - m.ins - m.tax - m.net) < 20, 'breakdown adds up');
const lu = JSON.parse(fs.readFileSync(new URL('../public/data/life-ui.json', import.meta.url), 'utf8')), en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
assert.ok(en[lu.t.bodyPay], 'bodyPay en');
assert.match(fs.readFileSync(new URL('../public/life/life-ui.js', import.meta.url), 'utf8'), /m\.gross && fill\(m\.self === 'farm' \? T\.bodyPayFarm : m\.self \? T\.bodyPaySelf : T\.bodyPay, \{ g: w\(m\.gross\), a: w\(m\.ins\), t: w\(m\.tax\) \}\)/);
// 문장마다 따로 둬야 영어 사전이 문장을 찾는다 (한 덩어리면 낱말만 옮겨 뒤섞인다)
assert.ok(fs.readFileSync(new URL('../public/life/life-ui.js', import.meta.url), 'utf8').includes('`<span>${x}</span>`'));
for (const k of ['bodyMoney', 'bodyMoneyDip', 'bodyStock', 'bodyDual', 'bodySpWork', 'bodySpOld']) assert.ok(en[lu.t[k]], k);
console.log('paycheck OK');
// 국민연금 기준소득월액 상하한은 7월 고시마다 (2025-07 637만, 2026-07 659만, 하한 40만, 41만)
{
  const { npBaseAt } = await import('../public/lib/kr-paycheck.js');
  const jun = Date.parse('2026-06-15T12:00:00+09:00'), jul = Date.parse('2026-07-15T12:00:00+09:00');
  assert.deepEqual(npBaseAt(jun).slice(1), [400000, 6370000]); assert.deepEqual(npBaseAt(jul).slice(1), [410000, 6590000]);
  const npJ = (g, t) => takeHome(g, t).ins - Math.round(g * (.03595 + .004724 + .009));
  assert.ok(Math.abs(npJ(8e6, jun) - 6370000 * .0475) <= 1 && Math.abs(npJ(8e6, jul) - 6590000 * .0475) <= 1, '상한 고시 따라');
  assert.ok(Math.abs(npJ(3e5, jul) - 410000 * .0475) <= 1, '하한 아래 월급도 하한으로');
  assert.equal(takeHome(0, jul).ins, 0);
  console.log('paycheck np base OK');
}
// 국민연금은 18세 이상 60세 미만만 (국민연금법 8조): 60세 넘은 근로자는 국민연금 몫이 빠짐
{
  const { takeHome: th, npPays } = await import('../public/lib/kr-paycheck.js');
  const t = Date.UTC(2026, 9, 1, 3), a = th(3e6, t, 45), b = th(3e6, t, 62), c = th(3e6, t);
  assert.equal(npPays(17), false); assert.equal(npPays(18), true); assert.equal(npPays(59), true); assert.equal(npPays(60), false);
  assert.equal(a.ins, c.ins, '나이 모르면 낸다');
  assert.equal(a.ins - b.ins, Math.round(3e6 * .0475), '62세는 국민연금 4.75% 없음');
  assert.ok(b.net > a.net);
  const { monthOf } = await import('../public/god/body.js');
  const m45 = monthOf({ uuid: 'q', age: 45, occupation: '회사원', sim: { wageMan: 300 } }, t), m62 = monthOf({ uuid: 'q', age: 62, occupation: '회사원', sim: { wageMan: 300 } }, t);
  assert.equal(m62.ins, b.ins); assert.equal(m45.ins, a.ins);
  console.log('paycheck np age OK');
}
// 자영업자(지역가입자): 국민연금, 건강보험, 장기요양 두 배, 고용보험 0
{ const { takeHome: th } = await import('../public/lib/kr-paycheck.js');
  const t = Date.UTC(2026, 11, 10), e = th(4e6, t, 45), s = th(4e6, t, 45, true);
  assert.ok(s.net < e.net && s.ins > e.ins * 1.8 && s.ins < e.ins * 2.1, 'self ins ' + e.ins + ' ' + s.ins); assert.equal(s.tax, 0); assert.equal(s.np, Math.round(4e6 * .095)); /* 소득세는 5월과 11월에 (tests/self-tax.mjs) */
  const { monthOf } = await import('../public/god/body.js'), b = { uuid: 'p1', age: 45, district: '마포구', household_type: '1인 가구' };
  assert.ok(monthOf({ ...b, uuid: undefined, name: 'p1', occupation: '도소매 가게 사장' }, t).net < monthOf({ ...b, uuid: undefined, name: 'p1', occupation: '도소매 판매' }, t).net);
  const o = th(3e6, t, 66), y = th(3e6, t, 64);
  assert.ok(o.ins < y.ins, '65세 이상 고용보험료 없음 ' + o.ins + ' ' + y.ins);
  console.log('self-employed insurance OK'); }
