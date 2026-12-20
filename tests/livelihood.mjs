// 혼자 사는 일 없는 25~64세(연금 전)는 생계급여 1인 가구 최대액(god/body.js LIVELIHOOD), 가족과 살면 가족 용돈 60만 원 그대로
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { payOf, onLivelihood, livelihoodAt, LIVELIHOOD, rentTier, housingBenAt } from '../public/god/body.js';
assert.equal(livelihoodAt(Date.parse('2026-12-31T14:00Z')), 820556, '2026-12-31 23시 한국'); assert.equal(livelihoodAt(Date.parse('2026-12-31T15:00Z')), 875533, '2027-01-01 0시 한국');
const one = { age: 40, occupation: '무직', family_type: '혼자 사는 가구' };
assert.ok(onLivelihood(one)); assert.ok(Math.abs(payOf(one) - livelihoodAt() / 1e4) < .06, String(payOf(one)));
assert.equal(payOf({ ...one, family_type: '부부' }), 60, '가족과 살면 용돈'); assert.equal(payOf({ ...one, age: 22 }), 51, '25세 아래(대학생 용돈)');
assert.equal(payOf({ ...one, age: 70 }), 120, '65세 넘으면 연금'); assert.ok(!onLivelihood({ ...one, occupation: '학생' }) && !onLivelihood({ ...one, occupation: '회사원' }));
assert.ok(LIVELIHOOD.every(([ym, w]) => /^\d{4}-\d\d$/.test(ym) && w > 8e5 && w < 1e6));
const ph = fs.readFileSync('public/phone/phone.js', 'utf8'); assert.ok(ph.includes('BD.onLivelihood?.(me) ? T.livFrom'));
const en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8')), PJ = JSON.parse(fs.readFileSync('public/data/phone.json', 'utf8')); assert.ok(en[(PJ.t || PJ).livFrom]);
// 주거급여: 월세면 급지 1인 기준임대료를 더함
assert.equal(rentTier('seoul'), 1); assert.equal(rentTier('incheon'), 2); assert.equal(rentTier('busan'), 3); assert.equal(rentTier('gyeongnam', '경남 창원시'), 3); assert.equal(rentTier('gyeongnam', '경남 김해시'), 4);
assert.equal(housingBenAt(1, Date.parse('2026-06-01T03:00Z')), 369000); assert.equal(housingBenAt(4, Date.parse('2027-02-01T03:00Z')), 234000);
{ const r = { ...one, housing_type: '월세', district: '서울 마포구' }, j = { ...r, district: '전남 순천시' };
  assert.ok(Math.abs(payOf(r) - (livelihoodAt() + housingBenAt(1)) / 1e4) < .06, String(payOf(r))); assert.ok(payOf(j) < payOf(r)); assert.ok(Math.abs(payOf({ ...r, housing_type: '자가' }) - livelihoodAt() / 1e4) < .06); }
// 급여 지급일 20일, 쉬는 날이면 전 평일(2026-12-20 일요일 -> 18일 금요일)
{ const { benefitDay, isBenefitDay } = await import('../public/lib/kr-holidays.js'); assert.equal(benefitDay(2026, 12), 18); assert.equal(benefitDay(2027, 1), 20);
  assert.ok(isBenefitDay(Date.parse('2026-12-18T03:00Z')) && !isBenefitDay(Date.parse('2026-12-20T03:00Z'))); assert.ok(ph.includes('(BD.pays20 ?? BD.onLivelihood)?.(me) && HD.isBenefitDay ? HD.isBenefitDay() : HD.isPayDay()')); }
// 돌아온 몸 정산(settleWallet)도 20일에 들어옴: 2027-01-19 ~ 01-21 사흘에 한 번, 2027-01-25만 지나면 없음
{ const { settleWallet } = await import('../public/god/body.js'), { daysSinceBenefit } = await import('../public/lib/kr-holidays.js'), p = { ...one, uuid: 'liv1' };
  assert.equal(daysSinceBenefit(Date.parse('2027-01-22T03:00Z')), 2); assert.equal(daysSinceBenefit(Date.parse('2027-01-05T03:00Z')), 18, '12-18부터');
  assert.equal(settleWallet(p, 1e5, 60, Date.parse('2027-01-21T03:00Z')).pay, 1); assert.equal(settleWallet(p, 1e5, 60, Date.parse('2027-01-26T03:00Z')).pay, 0, '25일 월급날은 안 받음'); }
console.log('livelihood OK');
// 공무원 보수도 20일(공무원보수규정 20조): 공공행정 업종 시민은 2027-01-20에 받고 25일엔 안 받음, 회사원은 25일
{ const { settleWallet, pays20, CIVIL } = await import('../public/god/body.js');
  const gov = { name: '공', uuid: 'gov1', age: 41, occupation: '공공행정 사무', family_type: '부부', district: '대전 서구' }, co = { ...gov, uuid: 'co1', occupation: '제조 사무' };
  assert.ok(pays20(gov) && !pays20(co) && CIVIL.test('소방공무원') && !CIVIL.test('교육 전문가'));
  assert.equal(settleWallet(gov, 1e5, 60, Date.parse('2027-01-20T03:00Z')).pay, 1); assert.equal(settleWallet(gov, 1e5, 60, Date.parse('2027-01-26T03:00Z')).pay, 0);
  assert.equal(settleWallet(co, 1e5, 60, Date.parse('2027-01-26T03:00Z')).pay, 1);
  { const fs = await import('node:fs'), ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), PJ = JSON.parse(fs.readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8'));
    assert.ok(/BD\.CIVIL\?\.test\(me\.occupation/.test(ph) && /'civIn'/.test(ph) && PJ.t.civFrom && /20일/.test(PJ.t.civIn), '공무원 보수 문자'); }
  console.log('civil payday OK'); }
