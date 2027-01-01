// 연말정산 (kr-paycheck yearEnd, body.js monthOf/settleWallet): 2월 월급날에 70.5 % 환급(평균 84.7만), 17.9 % 추가 납부(평균 117.1만)
import assert from 'node:assert/strict';
import { yearEnd, YEAR_END } from '../public/lib/kr-paycheck.js';
const N = 20000; let up = 0, dn = 0, sU = 0, sD = 0;
for (let i = 0; i < N; i++) { const v = yearEnd(YEAR_END.avgGross, 'p' + i); if (v > 0) { up++; sU += v; } else if (v < 0) { dn++; sD -= v; } }
assert.ok(Math.abs(up / N - .705) < .015, 'refund share ' + up / N);
assert.ok(Math.abs(dn / N - .179) < .015, 'pay share ' + dn / N);
assert.equal(sU / up, 847000); assert.equal(sD / dn, 1171000);
assert.equal(yearEnd(0, 'a'), 0, '소득 없으면 없음');
const big = [...Array(200)].map((_, i) => yearEnd(YEAR_END.avgGross * 2, 'p' + i)).find(v => v > 0);
assert.equal(big, 1694000, '월급 두 배면 두 배');
const sp = [...Array(50)].map((_, i) => 'p' + i).find(q => yearEnd(YEAR_END.avgGross, q) > 0);
assert.equal(yearEnd(1e9, sp) / yearEnd(YEAR_END.avgGross, sp), 3, '세 배까지만');
assert.equal(yearEnd(5e5, sp), 254000, '0.3배 아래로는 안 줄임');
// body: 2월이면 monthOf.ye, 다른 달은 0. 월급날을 지나는 settleWallet에 들어감
const { monthOf, settleWallet } = await import('../public/god/body.js');
const feb = Date.UTC(2027, 1, 26, 3), jan = Date.UTC(2027, 0, 26, 3);
let n = null;
for (let i = 0; i < 50 && !n; i++) { const c = { uuid: 'ye' + i, age: 41, occupation: '사무원', family_type: '혼자 거주' }; if (monthOf(c, feb).ye > 0) n = c; }
assert.ok(n, '환급받는 사람 하나');
assert.equal(monthOf(n, jan).ye, 0);
const m = monthOf(n, feb);
const s1 = settleWallet(n, 1e6, 48, feb); // 2/24~26: 월급날(2/25) 지남
assert.equal(s1.pay, 1); assert.equal(s1.ye, m.ye + m.hi);
const s0 = settleWallet(n, 1e6, 48, jan);
assert.equal(s0.ye, monthOf(n, jan).hi, 'only the health insurance installment in January');
assert.equal(monthOf({ uuid: 'z', age: 70, occupation: '무직', family_type: '혼자 거주' }, feb).ye, 0, '일하지 않으면 없음');
// 추가 납부가 남은 돈보다 커도 지갑은 0 아래로 안 감
let p = null; for (let i = 0; i < 200 && !p; i++) { const c = { uuid: 'yd' + i, age: 41, occupation: '사무원', family_type: '혼자 거주' }; if (monthOf(c, feb).ye < 0) p = c; }
assert.ok(p); assert.ok(settleWallet(p, 0, 48, feb).w >= 0);
console.log('year-end-tax ok', m.ye);
