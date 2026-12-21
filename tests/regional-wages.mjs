// 시도별 임금(lib/kr-paycheck.js WAGE_SIDO, wageK; god/body.js payOf): 고용노동부 2026년 4월 시도별 임금, 근로시간 조사
//  (상용근로자 1인당 월 임금총액, 천 원). 연령대 평균 임금 x 시도 / 전국.
// Run: node tests/regional-wages.mjs
import assert from 'node:assert/strict';
import { WAGE_SIDO, wageK } from '../public/lib/kr-paycheck.js';
import { REGIONS } from '../public/lib/kr-life-economy.js';
import { payOf, monthOf } from '../public/god/body.js';

// 1. 모든 생활 경제 지역 id에 값이 있고, 발표 값 몇 개와 순서
for (const id of Object.keys(REGIONS)) assert.ok(WAGE_SIDO[id] > 3000, 'wage for ' + id);
assert.equal(WAGE_SIDO.national, 4294); assert.equal(WAGE_SIDO.seoul, 4852); assert.equal(WAGE_SIDO.jeju, 3408); assert.equal(WAGE_SIDO.ulsan, 4545);
const top = Object.entries(WAGE_SIDO).filter(([k]) => k !== 'national' && k !== 'gangnam').sort((a, b) => b[1] - a[1]).map(([k]) => k);
assert.deepEqual(top.slice(0, 3), ['seoul', 'ulsan', 'chungnam'], 'top three'); assert.equal(top.at(-1), 'jeju', 'lowest');
assert.equal(wageK('national'), 1); assert.equal(wageK('nowhere'), 1);
// 2. 같은 나이, 같은 일, 다른 시도
const w = d => payOf({ age: 42, occupation: '회사원', district: d });
assert.equal(w(''), 469, 'unknown place: national 40s average');
assert.equal(w('마포구'), Math.round(469 * 4852 / 4294));
assert.equal(w('제주특별자치도 제주시'), Math.round(469 * 3408 / 4294));
assert.ok(w('울산 남구') > w('부산 해운대구') && w('부산 해운대구') > w('대구 수성구'), 'Ulsan > Busan > Daegu');
// 3. 일하지 않는 사람, 정해 둔 임금은 그대로
assert.equal(payOf({ age: 70, occupation: '은퇴' }), 120, 'unknown place: national 65+');
// 65세 이상 일 안 하는 시민: 연금 아닌 몫(사적이전, 재산)만 시도 1인당 가계총처분가능소득 비(2024 지역소득)
assert.equal(payOf({ age: 70, occupation: '은퇴', district: '마포구' }), 127);
assert.equal(payOf({ age: 70, occupation: '은퇴', district: '제주특별자치도 제주시' }), 115);
{ const { DISP_SIDO, oldIncK } = await import('../public/lib/kr-paycheck.js');
  for (const id of Object.keys(REGIONS)) assert.ok(DISP_SIDO[id] > 2000, 'disp for ' + id);
  assert.equal(oldIncK('national'), 1); assert.equal(oldIncK('nowhere'), 1); assert.ok(oldIncK('ulsan') > oldIncK('busan') && oldIncK('busan') > oldIncK('jeju'), 'old income order'); }
assert.equal(payOf({ age: 30, occupation: '회사원', district: '마포구', sim: { wageMan: 300 } }), 300);
// 4. 한 달 돈 흐름에 들어감
assert.ok(monthOf({ uuid: 'w1', age: 42, occupation: '회사원', district: '마포구', household_type: '1인 가구' }, Date.UTC(2026, 4, 10, 3)).gross > monthOf({ uuid: 'w1', age: 42, occupation: '회사원', district: '제주시', household_type: '1인 가구' }, Date.UTC(2026, 4, 10, 3)).gross, 'gross');
// 5. 배우자 벌이도 같은 시도 비
const { spouseOf } = await import('../public/god/body.js');
const sp = d => spouseOf({ uuid: 'w2', age: 42, occupation: '주부', district: d, household_type: '부부' }, [{ k: 'sp' }]);
assert.ok(sp('마포구').net > sp('제주시').net, 'spouse pay by region ' + sp('마포구').net + ' ' + sp('제주시').net);
// 6. 산업별 임금 비(국가데이터처 2024 임금근로일자리 소득): ko-personas 직업 '산업 직업' 꼴
const { indPayK, IND_PAY } = await import('../public/god/body.js');
const wi = o => payOf({ age: 42, occupation: o, district: '마포구' });
assert.ok(wi('금융 사무') > wi('제조 사무') && wi('제조 사무') > wi('음식숙박 서비스'), 'industry order ' + wi('금융 사무') + ' ' + wi('제조 사무') + ' ' + wi('음식숙박 서비스'));
assert.equal(indPayK({ occupation: '회사원' }), 1, '산업 모르면 1');
assert.ok(Math.abs(indPayK({ occupation: '금융 전문가' }) - 777 / 375) < 1e-9);
assert.equal(Object.keys(IND_PAY).length, 16, 'KSIC-16 모두');
assert.equal(payOf({ age: 42, occupation: '금융 사무', district: '마포구', sim: { wageMan: 300 } }), 300, '모형 임금이 있으면 그대로');
// 7. 성별, 연령대별 평균(같은 자료 PAY_SX): 40대 남자 544, 여자 363. 배우자는 다른 성별 값
const { payBand } = await import('../public/god/body.js');
assert.equal(payBand(45, false), 544); assert.equal(payBand(45, true), 363); assert.equal(payBand(45), 469, '성별 모르면 PAY');
const ws = sx => payOf({ age: 45, occupation: '회사원', district: '마포구', sex: sx });
assert.ok(ws('남자') > ws('여자') && ws('여자') > 0, 'sex gap ' + ws('남자') + ' ' + ws('여자'));
const spx = sx => spouseOf({ uuid: 'w2', age: 45, occupation: '회사원', district: '마포구', sex: sx, household_type: '부부' }, [{ k: 'sp' }]);
assert.ok(spx('여자').work === spx('남자').work);
if (spx('여자').work) assert.ok(spx('여자').net > spx('남자').net, '남편 벌이가 더 큼');
console.log('[PASS] regional-wages');
// 19세 아래 학생은 용돈(KID_ALLOW): 초등 저학년 2만, 고등학생 8.5만, 주거비 몫 0
{ const { KID_ALLOW, monthOf: mo } = await import('../public/god/body.js');
  const k = a => ({ uuid: 'k' + a, age: a, occupation: '학생', district: '마포구', family_type: '부모와 자녀' });
  assert.equal(payOf({ ...k(8), district: '' }), 2); assert.equal(payOf({ ...k(17), district: '' }), 8.5); assert.equal(payOf({ ...k(20), district: '' }), 51, '대학생 용돈(알바몬 2024)');
  // 시도 가계소득 비(dispK): 마포 1.16배, 경북 .89배
  assert.equal(payOf(k(17)), 9.8); assert.equal(payOf(k(20)), 59); assert.equal(payOf({ ...k(17), district: '경상북도 안동시' }), 7.6); assert.equal(payOf({ uuid: 'u1', age: 40, occupation: '무직', family_type: '부부', district: '마포구' }), 69); assert.equal(KID_ALLOW.length, 4);
  assert.equal(mo(k(12), Date.UTC(2026, 11, 10, 3)).housingShare, 0); assert.ok(mo(k(30), Date.UTC(2026, 11, 10, 3)).housingShare > 0);
  const T = Date.UTC(2026, 11, 10, 3), solo = { ...k(21), uuid: 's21', family_type: '혼자 거주', housing_type: '월세' };
  assert.equal(mo(k(21), T).housingShare, 0, '부모와 사는 대학생은 집세 없음'); assert.ok(mo(solo, T).housingShare > 0, '혼자 사는 대학생은 주거비');
  console.log('[PASS] kid allowance'); }
