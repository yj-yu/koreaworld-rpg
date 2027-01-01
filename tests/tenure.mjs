// 시민 집 점유 형태 (public/lib/tenure.js tenureOf): 시민 자료 housing_type은 거처 종류라 자가, 전세, 월세가 없었다.
//   2025 인구주택총조사 표본 표 44(시도), 표 43(거처 종류)으로 시민마다 고정해 고르고, god/body.js 주거비 몫, 재산세, 주거급여가 쓴다 (추정)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tenureOf, tenureMix, TENURE_SIDO, TENURE_NAT, TENURE_KINDS, PUBLIC_SIDO, publicRent } from '../public/lib/tenure.js';
import { REGIONS, housingShareOf, RIR, rirK } from '../public/lib/kr-life-economy.js';
const sum = a => a.reduce((x, y) => x + y, 0);
for (const id of Object.keys(TENURE_SIDO)) { assert.ok(REGIONS[id], id + ' 지역 id'); assert.ok(Math.abs(sum(TENURE_SIDO[id]) - 100) < .25, id + ' 합 100'); }
assert.equal(Object.keys(TENURE_SIDO).length, 17);
assert.ok(Math.abs(sum(TENURE_NAT) - 100) < .01);
for (const ht of ['', '아파트', '주택 이외의 거처', '비주거용 건물 내 주택']) assert.ok(Math.abs(sum(tenureMix('jeonnam', ht)) - 1) < 1e-9);
// 큰 표본으로 고르면 시도 비율에 가깝다 (거처 종류 모름)
const draw = (id, ht, N = 20000) => { const c = { 자가: 0, 전세: 0, 월세: 0, 무상: 0 }; for (let i = 0; i < N; i++) c[tenureOf({ uuid: 'u' + i, housing_type: ht }, id)]++; return Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v / N])); };
const se = draw('seoul', ''), jn = draw('jeonnam', '');
console.log('[info] 서울', se, '전남', jn);
assert.ok(Math.abs(se.자가 - .42) < .015 && Math.abs(se.월세 - .337) < .015 && Math.abs(se.전세 - .217) < .015, '서울 42, 22, 34 %');
assert.ok(Math.abs(jn.자가 - .709) < .015 && Math.abs(jn.월세 - .15) < .015, '전남 자가 71 %, 월세 15 %');
assert.deepEqual(draw('gangnam', '', 2000), draw('seoul', '', 2000), '강남은 서울 값');
// 나이와 가구원 수에 따라 다르다: 혼자 사는 20대는 대부분 월세, 나이 든 부부는 대부분 자가 (2025 주택소유통계, 2026년 3분기 가계동향조사)
{
  const of = (age, family_type, N = 8000) => { const c = { 자가: 0, 전세: 0, 월세: 0, 무상: 0 }; for (let i = 0; i < N; i++) c[tenureOf({ uuid: 'g' + i, age, family_type }, 'seoul')]++; return Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v / N])); };
  const young = of(25, '1인 가구'), thirty = of(35, '1인 가구'), mid = of(45, '4인 가구'), old = of(67, '부부 가구'), child = of(25, '4인 가구');
  console.log('[info] 20대 혼자', young, '60대 부부', old);
  assert.ok(young.자가 < .05 && young.월세 > .7 && thirty.자가 < .16 && thirty.월세 < young.월세, '혼자 사는 청년');
  assert.ok(old.자가 > .6 && mid.자가 > .45 && mid.자가 < old.자가, '가족과 사는 중년, 노년');
  assert.ok(child.자가 > .5, '부모와 사는 20대의 집은 부모 집');
  assert.deepEqual(of(25, '혼자 거주', 500), of(25, '1인 가구', 500), '이름 있는 시민과 거리 시민의 말이 같은 뜻');
}
// 아파트는 자가가 많고, 주택 이외의 거처(오피스텔, 고시원)는 월세가 많다
const apt = tenureMix('seoul', '아파트'), etc = tenureMix('seoul', '주택 이외의 거처');
assert.ok(apt[0] > .5 && etc[2] > .5 && apt[0] > etc[0], '서울 아파트 자가 > 절반, 주택 이외 월세 > 절반');
// 같은 시민은 늘 같은 값, 자료에 적힌 점유 형태는 그대로
const n = { uuid: 'abc', housing_type: '다세대주택' };
assert.equal(tenureOf(n, 'busan'), tenureOf({ ...n }, 'busan'));
assert.equal(tenureOf({ housing_type: '아파트 (전세)' }, 'seoul'), '전세');
assert.equal(tenureOf({ housing_type: '사글세 방' }, 'seoul'), '월세');
assert.equal(tenureOf({ tenure: '무상' }, 'seoul'), '무상');
assert.ok(TENURE_KINDS.includes(tenureOf({}, 'national')));
// 주거비 몫: 월세 > 기본 > 전세 > 자가 > 무상
const R = REGIONS.seoul, sh = k => housingShareOf(R, k);
assert.ok(sh('월세') > sh('전세') && sh('전세') > sh('자가') && sh('자가') > sh('무상'));
// body.js가 점유 형태를 쓴다
const src = fs.readFileSync('public/god/body.js', 'utf8');
assert.match(src, /import \{ tenureOf, publicRent \} from '\.\.\/lib\/tenure\.js';/);
assert.match(src, /housingShareOf\(reg, tn, publicRent\(n, reg\.id, tn\)\)/);
assert.match(src, /propTax\(tn, /);
assert.match(src, /tenureOf\(n, rid\) === '월세'/);
const BD = await import('../public/god/body.js');
if (BD.monthOf) {
  const jul = Date.UTC(2027, 6, 26, 3), base = { age: 45, occupation: '사무직', family_type: '배우자와 거주', district: '종로구', districtShort: '종로', province: '서울' };
  let own = 0, paid = 0;
  for (let i = 0; i < 200; i++) { const c = { ...base, uuid: 'p' + i, housing_type: '아파트' }, mo = BD.monthOf(c, jul); if (mo.tenure === '자가' && mo.head) { own++; if (mo.pt < 0) paid++; } else assert.equal(mo.pt, 0, '자가가 아니거나 배우자가 더 벌면 재산세 없음'); }
  console.log('[info] 7월 서울 아파트 부부 200명 중 자가', own, '재산세', paid);
  assert.ok(own > 60 && paid === own, '자가 시민은 7월에 재산세');
}
// 공공임대(표 45 시도 임대주체): 세입자 가운데 시도 몫만큼, 자가와 무상은 없음. 주거비 몫은 시세 세입자보다 작다
{
  assert.equal(Object.keys(PUBLIC_SIDO).length, 17);
  const pubShare = id => { let r = 0, p = 0; for (let i = 0; i < 20000; i++) { const c = { uuid: 'q' + i }, tn = tenureOf(c, id); if (tn === '전세' || tn === '월세') { r++; if (publicRent(c, id, tn)) p++; } else assert.ok(!publicRent(c, id, tn)); } return p / r; };
  const gj = pubShare('gwangju'), us = pubShare('ulsan');
  assert.ok(Math.abs(gj - .198) < .015 && Math.abs(us - .097) < .015 && gj > us, '광주 19.8 %, 울산 9.7 % ' + [gj, us]);
  const R2 = REGIONS.gwangju;
  assert.ok(housingShareOf(R2, '월세', true) < housingShareOf(R2, '월세') && housingShareOf(R2, '전세', true) < housingShareOf(R2, '전세') && housingShareOf(R2, '자가', true) === housingShareOf(R2, '자가'), '공공임대 주거비');
}
// 월세 더 내는 몫은 시도 RIR 비(2025 주거실태조사): 서울 21.5 > 도지역 13.3
for (const id of Object.keys(REGIONS)) assert.ok(RIR[id] > 10, 'RIR ' + id);
assert.equal(rirK('national'), 1); assert.equal(rirK(undefined), 1);
{ const prem = id => housingShareOf(REGIONS[id], '월세') - REGIONS[id].housingShare;
  assert.ok(Math.abs(prem('seoul') - .05 * 21.5 / 17) < 1e-9 && Math.abs(prem('jeonnam') - .05 * 13.3 / 17) < 1e-9 && prem('busan') > prem('daegu'), 'RIR premium'); }
console.log('[PASS] tenure');
