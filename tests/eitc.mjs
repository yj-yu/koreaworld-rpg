// 근로장려금 (public/lib/kr-paycheck.js eitc, god/body.js monthOf ei): 국세청 가구 유형별 구간, 8월 월급날. 반기 지급은 tests/credit-paydays.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { eitc, EITC } from '../public/lib/kr-paycheck.js';
assert.equal(EITC.m, 8);
// 단독: 400만 미만 점증, 400~900 평탄 165만, 900~2200 점감
assert.equal(eitc(200, 'single'), 825000);
assert.equal(eitc(600, 'single'), 1650000);
assert.equal(eitc(1550, 'single'), 825000);
assert.equal(eitc(2200, 'single'), 0);
// 홑벌이 최대 285만(700~1400), 맞벌이 최대 330만(800~1700), 상한 3200, 4400
assert.equal(eitc(1000, 'one'), 2850000); assert.equal(eitc(3200, 'one'), 0);
assert.equal(eitc(1200, 'dual'), 3300000); assert.equal(eitc(3050, 'dual'), 1650000); assert.equal(eitc(4400, 'dual'), 0);
assert.equal(eitc(0, 'single'), 0);
// body.js: 8월에만, 일하는 사람만
const { monthOf, settleWallet, payOf } = await import('../public/god/body.js');
const { halfYearly } = await import('../public/lib/credit-paydays.js');
const regular = Array.from({ length: 50 }, (_, i) => 'e' + i).find(id => !halfYearly(true, id)); // 8월에 한 번에 받는 가구
const old = { uuid: regular, age: 72, occupation: '회사원', household_type: '1인 가구', district: '전북 전주시 완산구' }; // 70세 넘으면 월 165만 원 x 전북 임금 비(3,521 / 4,294) = 135만 원 -> 연 1,620만 원, 단독
assert.equal(payOf(old), 135, 'regional wage');
assert.equal(monthOf({ ...old, district: '노원구' }, Date.UTC(2026, 7, 10, 3)).ei, 0, 'Seoul 165 x 1.13 = 186 -> 2,232만 원, over the single cap');
const aug = monthOf(old, Date.UTC(2026, 7, 10, 3)), jul = monthOf(old, Date.UTC(2026, 6, 10, 3));
assert.equal(jul.ei, 0);
assert.ok(aug.sp === null, 'single');
assert.equal(aug.ei, eitc(135 * 12, 'single'));
assert.ok(aug.ei > 0, 'ei ' + aug.ei);
const rich = monthOf({ uuid: 'e2', age: 45, occupation: '회사원', household_type: '1인 가구' }, Date.UTC(2026, 7, 10, 3));
assert.equal(rich.ei, 0);
const none = monthOf({ uuid: 'e3', age: 70, occupation: '은퇴', household_type: '1인 가구' }, Date.UTC(2026, 7, 10, 3));
assert.equal(none.ei, 0, 'no job');
// 8월 월급날(2026-08-25 화)을 지나는 정산에 들어감
const s = settleWallet(old, 5e5, 48, Date.UTC(2026, 7, 26, 3));
assert.ok(s.pay === 1 && s.ye >= aug.ei + aug.rt + aug.hi, JSON.stringify(s)); // 8월 월급날엔 주민세(rt, 음수)도 함께
// 폰, 화면, 영어
assert.ok(fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8').includes('(mo.ei || 0)'));
assert.ok(fs.readFileSync(new URL('../public/life/life-ui.js', import.meta.url), 'utf8').includes("T['bodyEi'"));
const lu = JSON.parse(fs.readFileSync(new URL('../public/data/life-ui.json', import.meta.url), 'utf8')), en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
assert.ok(en[lu.t.bodyEi]);
console.log('eitc ok', aug.ei);
// 폰 월급 문자: 월급 밖 몫(연말정산, 명절 상여, 근로장려금)은 한 줄씩 따로
{
  const ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), P = JSON.parse(fs.readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8'));
  assert.match(ph, /for \(const \[k, t\] of \[\['ye', 'payYe'\], \['hi', 'payHi'\], \['hb', \(civ && T\.payHbCivSeol \? 'payHbCiv' : 'payHb'\) \+ \(mo\.hbKind === '설날' \? 'Seol' : 'Chu'\)\], \['ei', 'payEi'\], \['cc', 'payCc'\], \['pt', 'payPt'\], \['rt', 'payRt'\], \['ct', 'payCt'\], \['ca', 'payCa'\], \['pen', 'payPen'\]\]\) if \(mo\[k\]\) msg\(k === 'pen' \? T\.penFrom : T\.payFrom/);
  for (const k of ['payYe', 'payYeOut', 'payHi', 'payHiOut', 'payHbSeol', 'payHbChu', 'payEi']) assert.ok(en[P.t[k]], k);
}
