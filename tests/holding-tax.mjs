// 종합부동산세 (lib/holding-tax.js): 12월 한 번, 자가만, 과세인원과 평균 세액, 재산세 순위와의 짝, 저축과 휴대폰 문자
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { HOLD_TAX, CURVE, curveAt, holdShare, holdBill, holdTax } from '../public/lib/holding-tax.js';
import { propTax, propRank } from '../public/lib/kr-paycheck.js';
import { TENURE_SIDO, TENURE_NAT } from '../public/lib/tenure.js';
import { HH_SIDO } from '../public/npc/regional-citizen.js';
const near = (a, b, d, why) => assert.ok(Math.abs(a - b) <= d, `${why}: ${a}, expected ${b}`);

// 비율 표를 2026년 고지 통계에서 다시 계산한다 (천 명, 천 가구)
const { share, mean } = HOLD_TAX, ind = 1 - 58 / 726.454, seoulPay = 459.263 * ind, seoulOwn = HH_SIDO.서울 * .483;
const own = (sido, id) => HH_SIDO[sido] * TENURE_SIDO[id][0] / 100 * 57.6 / TENURE_NAT[0];
const gg = own('경기', 'gyeonggi'), ic = own('인천', 'incheon'), rest = 12965 - seoulOwn - gg - ic;
near(share.gyeonggi, 155 * ind / gg, .001, 'gyeonggi');
near(share.incheon, (726.454 * .863 - 459.263 - 155) * ind / ic, .001, 'incheon');
near(share.other, 726.454 * .137 * ind / rest, .001, 'other');
near(share.national, 726.454 * ind / 12965, .001, 'national');
// 강남권: 구별 공동주택 수(초과 가구 / 비율, 용산은 약 4만)로 묶은 12억 원 초과 비율, 나머지 서울은 뺀 값
const over = [[99.327, .561], [69.773, .549], [13.431 / .177, .358], [16, .401]], units = over.reduce((s, [n, p]) => s + n / p, 0);
near(share.gangnam, over.reduce((s, [n]) => s + n, 0) / units, .005, 'gangnam');
const gOwn = seoulOwn * units / 2782.147, gPay = gOwn * share.gangnam;
near(share.seoul, (seoulPay - gPay) / (seoulOwn - gOwn), .002, 'seoul');
// 세액: 서울 합은 전국 평균 x 인원, 강남권 몫은 2025년 결정세액 비
near(gPay * mean.gangnam / (seoulPay * mean.other), 5049 / 7411, .01, 'gangnam amount');
near(((seoulPay - gPay) * mean.seoul + gPay * mean.gangnam) / (seoulPay * mean.other), 1, .01, 'seoul amount');

// 퍼짐: 평균 1, 2023년분 1주택자 분위별 평균(전체 82만 원에 대한 비)
const N = 100000, avgOf = (a, b) => { let s = 0; for (let i = 0; i < N; i++) s += curveAt(a + (b - a) * (i + .5) / N); return s / N; };
near(avgOf(0, 1), 1, .01, 'mean');
for (const [a, b, won] of [[0, .1, 1.8], [0, .5, 10.8], [0, .9, 36.7], [.9, 1, 490], [.99, 1, 1848]]) near(avgOf(a, b) * 82 / won, 1, .02, `quantile ${a} ~ ${b}`);
near(curveAt(.5001) * 82, 26.8, .5, 'median');
for (let i = 1; i <= 1000; i++) assert.ok(curveAt(i / 1000) >= curveAt((i - 1) / 1000), 'monotone');
assert.equal(CURVE.at(-1)[0], 1);

// 시민: 몫과 평균, 12월만, 자가만, 재산세가 많은 집부터
const M = 60000, ids = [...Array(M)].map((_, i) => 's' + i);
for (const id of ['gangnam', 'seoul', 'gyeonggi', 'jeonnam']) {
  const pay = ids.map(s => holdBill('자가', id, s)).filter(Boolean);
  near(pay.length / M, holdShare(id), .006, id);
  if (id !== 'jeonnam') near(pay.reduce((a, b) => a + b) / pay.length / (mean[id] ?? mean.other), 1, .12, id + ' mean');
}
const payer = ids.find(s => holdBill('자가', 'seoul', s) > 1e6), none = ids.find(s => !holdBill('자가', 'seoul', s));
assert.ok(propRank(payer) > propRank(none) && -propTax('자가', 1, payer, 7) > -propTax('자가', 1, none, 7));
for (const t of ['전세', '월세', '무상', '', null]) assert.equal(holdBill(t, 'seoul', payer), 0);
for (let m = 1; m <= 12; m++) assert.equal(holdTax('자가', 'seoul', payer, m), m === 12 ? -holdBill('자가', 'seoul', payer) : 0);
assert.ok(Object.is(holdTax('자가', 'seoul', none, 12), 0));

// 지갑: 생활비는 그대로이고 저축에서 빠진다 (12월 월급날은 24일)
const { monthOf, settleWallet } = await import('../public/god/body.js');
const at = (m, d) => Date.UTC(2026, m - 1, d, 3), n = { uuid: payer, age: 52, occupation: '회사원', housing_type: '자가', district: '서울 노원구' };
const dec = monthOf(n, at(12, 10)); assert.equal(dec.regId, 'seoul'); assert.equal(dec.jt, holdTax('자가', 'seoul', payer, 12));
assert.equal(monthOf(n, at(11, 10)).jt, 0); assert.equal(monthOf({ ...n, housing_type: '월세' }, at(12, 10)).jt, 0);
const s = settleWallet(n, 3e6, 48, at(12, 25)), day = monthOf(n, at(12, 24)); assert.equal(s.pay, 1);
assert.equal(s.save, Math.round((day.save + day.jt + day.li + day.si) / 100) * 100);
assert.equal(s.inc, Math.round((day.net + day.ye + day.hi + day.hb + day.ei + day.cc + day.pt + day.rt + day.ct + day.ca + day.pen) / 100) * 100);
assert.equal(monthOf({ ...n, age: 21, occupation: '학생', family_type: '부모와 함께' }, at(12, 10)).jt, 0, '용돈 받는 학생');

// 문구: 휴대폰 문자와 내 몸 화면, 영어
const rd = p => fs.readFileSync(new URL('../public/' + p, import.meta.url), 'utf8'), en = JSON.parse(rd('i18n/en.json'));
assert.ok(rd('phone/phone.js').includes("f('payJt', { v: won(-mo.jt) })") && rd('life/life-ui.js').includes('T.bodyJt'));
assert.ok(en[JSON.parse(rd('data/phone.json')).t.payJt] && en[JSON.parse(rd('data/life-ui.json')).t.bodyJt]);
console.log('holding-tax ok', dec.jt);
