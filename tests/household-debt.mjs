// 가구 금융부채와 이자 (lib/household-debt.js): 조사 표에 맞는 보유 비율과 금액, 이자 셈, 누가 내는지, 저축과 문구
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DEBT, debtShare, debtMean, debtOf, monthInterest } from '../public/lib/household-debt.js';
const near = (a, b, d, why) => assert.ok(Math.abs(a - b) <= d, `${why}: ${a}, expected ${b}`);
const rd = p => fs.readFileSync(new URL('../public/' + p, import.meta.url), 'utf8');

// 표 자체가 맞물리는지: 전체 평균 = 보유 비율 x 보유 가구 평균 (2026년 7,009만, 2022년 6,803만 원)
near(DEBT.hold * DEBT.mean, 7009, 10, '2026 average');
near(DEBT.base.hold * DEBT.base.mean, DEBT.sido.national, 5, '2022 average');

// 한 종류의 가구: 뽑은 비율과 평균이 식과 같고, 시민마다 고정
const N = 40000, kind = { age: 45, tenure: '전세', regionId: 'seoul' };
const all = [...Array(N)].map((_, i) => debtOf({ ...kind, seed: 'h' + i })), has = all.filter(Boolean);
near(has.length / N, debtShare(45, '전세'), .01, 'share');
near(has.reduce((a, b) => a + b) / has.length / 1e4 / debtMean(45, '전세', 'seoul'), 1, .05, 'mean');
assert.equal(debtOf({ ...kind, seed: 'h7' }), debtOf({ ...kind, seed: 'h7' }));
// 방향: 60세 이상은 적게 빌리고, 월세는 전세보다, 전남은 경기보다 적고, 소득이 많으면 더 빌린다
assert.ok(debtShare(65, '자가') < debtShare(45, '자가'));
assert.ok(debtMean(45, '월세', 'seoul') < debtMean(45, '전세', 'seoul') && debtMean(45, '자가', 'jeonnam') < debtMean(45, '자가', 'gyeonggi'));
assert.equal(debtMean(45, '자가', 'gangnam'), debtMean(45, '자가', 'seoul'));
near(debtMean(45, '자가', 'seoul', 2) / debtMean(45, '자가', 'seoul'), 2 ** DEBT.el, 1e-9, 'income');

// 이자: 1억 원에 연 4.56 %면 한 달 38만 원, 소득의 40 %까지만
assert.equal(monthInterest(1e8, 5e6), 380000);
assert.equal(monthInterest(1e9, 5e6), 2e6);
assert.equal(monthInterest(0, 5e6), 0);

// 서울 거리 시민(같은 사람을 여러 씨앗으로): 조사와 같은 크기
const { monthOf, settleWallet } = await import('../public/god/body.js');
const at = (m, d) => Date.UTC(2026, m - 1, d, 3), C = JSON.parse(rd('data/npc/seoul-citizens.json')).citizens;
const homes = C.flatMap(n => [...Array(40)].map((_, i) => ({ ...n, uuid: n.uuid + ':' + i }))).map(n => monthOf(n, at(11, 10))).filter(m => m.head && m.stock);
const owe = homes.filter(m => m.debt), avg = f => owe.reduce((a, m) => a + f(m), 0) / owe.length;
near(owe.length / homes.length, DEBT.hold, .05, 'street share');
near(avg(m => m.debt) / 1e4, DEBT.mean, DEBT.mean * .15, 'street mean');
assert.ok(owe.every(m => m.li < 0 && -m.li <= (m.net + m.pen + (m.sp?.net || 0)) * DEBT.dsr + 10));
assert.ok(homes.every(m => m.debt || Object.is(m.li, 0)));

// 지갑: 생활비와 저축 계획은 그대로이고, 월급날 저축에서 빠진다
const n = [...Array(50)].map((_, i) => ({ uuid: 'debt' + i, age: 45, occupation: '회사원', housing_type: '자가', district: '서울 노원구' })).find(x => monthOf(x, at(11, 10)).debt);
const mo = monthOf(n, at(11, 25)), s = settleWallet(n, 3e6, 48, at(11, 26));
assert.equal(s.pay, 1);
assert.equal(s.save, Math.round((mo.save + mo.jt + mo.li + mo.si) / 100) * 100);
assert.equal(monthOf(n, at(3, 10)).debt, monthOf(n, at(11, 10)).debt, '달이 바뀌어도 같은 빚');
assert.equal(monthOf({ ...n, age: 21, occupation: '학생', family_type: '부모와 함께' }, at(11, 10)).debt, 0, '용돈 받는 학생');

// 문구: 휴대폰 문자와 내 몸 화면, 영어
const en = JSON.parse(rd('i18n/en.json'));
assert.ok(rd('phone/phone.js').includes("f('payLi', { v: won(-mo.li) })") && rd('life/life-ui.js').includes('T.bodyLi'));
assert.ok(en[JSON.parse(rd('data/phone.json')).t.payLi] && en[JSON.parse(rd('data/life-ui.json')).t.bodyLi]);
console.log('household-debt ok', owe.length, homes.length, mo.debt, mo.li);
