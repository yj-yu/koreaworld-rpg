// 자녀의 대학 등록금: 대학에 다니는 자녀가 있는 집은 2월과 8월에 한 학기 등록금을 낸다. 국가장학금과 교내장학금을 뺀 값이다.
//   등록금(한 해, 만 원): 2026년 4월 대학정보공시(교육부, 대교협 2026-04-29). 국공립 425.0, 사립 823.15, 전문대 665.31. 일반, 교육대 전체 727.
//   계열: 의학 1,032.6, 예체능 833.8, 공학 767.7, 자연 732.3, 인문사회 643.4만 원. 계열별 학생 몫은 발표 자료에 없어 추정이며, 섞은 평균에 대한 비로만 쓴다.
//   장학금: 2026년 8월 공시(2025년 결산). 재학생 한 명에 일반, 교육대 403.0만(재학생 1,339,613명), 전문대 438.0만 원(359,190명), 둘을 합치면 410만 원.
//     그 가운데 국가장학금은 3조 5,232억 + 1조 1,735억 원이라 한 명에 277만, 교내와 나머지는 134만 원.
//   국가장학금 I유형(한국장학재단, 2026년): 월 소득인정액이 기준 중위소득의 70 % 이하 600만, 130 % 이하 440만, 200 % 이하 360만, 300 % 이하 100만 원.
//     등록금을 넘지 않는다. 2027년 1학기부터 구간 이름이 가 ~ 마로 바뀌지만 금액은 같다. 다자녀, II유형은 따로 세지 않는다.
//   ASSET: 소득인정액에는 재산을 바꾼 소득이 든다. 재산과 신청하지 않은 학생을 따로 모르므로, 소득에 곱해 국가장학금 평균 277만 원에 맞춘 값(추정).
//     맞출 때 쓴 소득은 2026년 가계금융복지조사의 50대 가구 평균 9,852만 원(연, 세전), 로그 표준편차 .6(추정).
//   REST: 국가장학금을 뺀 등록금 가운데 교내장학금 등으로 더 깎이는 몫(134만 / (714만 - 277만)). 모두 같은 비로 받는다고 본다(단순화).
//   대학에 가는 비율 JOIN: 고등교육기관 취학률 2025년 76.3 %(지표누리). 누가 전문대에 가는지는 재학생 수를 다니는 햇수로 나눈 비(추정).
//   단순화: 자녀는 한 명이고(god/body.js familyOf) 열아홉 살부터 쉬지 않고 다닌다(4년제 네 해, 전문대 두 해). 휴학과 군 복무, 의대 여섯 해, 입학금,
//     학자금 대출(재학생의 14 %)은 없다. 등록 기간 대신 월급날에 낸다. 부모와 떨어져 사는 자녀의 집세와 생활비는 세지 않는다.
//   지방 국립대 신입생 등록금 전액 지원(교육부, 약 6만 명. 2026-12-02 국회 본회의에서 확정된 지역균형발전장학금 4,885억 원에 들어 있고, 9월 정부안에서 이 몫은 2,130억 원): 2027학번부터 소득과 관계없이 0원.
//     의대, 치대, 약대, 수의대는 빠진다. 2030년에 전 학년이 된다는 계획(2026-08-28)을 따라 이 학번들이 졸업할 때까지 받는다고 본다.
//     다니는 대학의 이름이 없어, 국공립 신입생 가운데 REGIONAL.n 명 몫이 지방 국립대라고 본다. 사는 곳에 따른 차이는 자료가 없어 넣지 않는다(추정).
//     계열 '의학'에는 간호와 보건도 들어 있지만 나누지 못해 모두 뺀다. 성적 기준과 자퇴할 때 돌려주는 돈은 없다(단순화).
//   평균 가구의 소비지출에는 등록금이 이미 들어 있다. FEE_IN_SPEND: 자녀가 있는 집의 생활비 가운데 그 몫, 서울 거리 시민으로 잰 값(추정).
import { propRank } from './kr-paycheck.js';

export const START = 19, MONTHS = [2, 8], JOIN = .763;
// fee: 한 해 등록금(만 원), n: 재학생 수(두 학기 평균), years: 다니는 햇수
export const SCHOOLS = [{ id: 'public', fee: 425, n: 303918, years: 4 }, { id: 'private', fee: 823.15, n: 1035695, years: 4 }, { id: 'junior', fee: 665.31, n: 359190, years: 2 }];
export const FIELDS = [{ id: 'humanities', fee: 643.37, w: .42 }, { id: 'engineering', fee: 767.74, w: .27 }, { id: 'science', fee: 732.33, w: .13 }, { id: 'arts', fee: 833.81, w: .12 }, { id: 'medicine', fee: 1032.59, w: .06 }];
// 기준 중위소득(보건복지부 고시, 만 원, 1 ~ 6인 가구). 표에 없는 해는 가장 가까운 해의 값
export const MEDIANS = {
  2026: [256.4238, 419.9292, 535.9036, 649.4738, 755.6719, 855.5952],
  2027: [273.6042, 448.0645, 571.8091, 692.9885, 806.3019, 912.9201],
};
export const medianOf = year => MEDIANS[Math.max(2026, Math.min(2027, year))];
// 지방 국립대 전액 지원: 첫 학번, 한 해 신입생 수
export const REGIONAL = { from: 2027, n: 60000 };
// [기준 중위소득 대비 상한, 한 해 지원액(만 원)]
export const GRANT = [[.7, 600], [1.3, 440], [2, 360], [3, 100]];
export const ASSET = 1.45, REST = .306, FEE_IN_SPEND = .005;

const FIELD_MEAN = FIELDS.reduce((s, f) => s + f.fee * f.w, 0);
/** rows에서 weight에 비례해 하나 고른다. u: 0 이상 1 미만 */
function draw(rows, weight, u) {
  let left = u * rows.reduce((s, r) => s + weight(r), 0);
  return rows.find(r => (left -= weight(r)) < 0) ?? rows[rows.length - 1];
}
/** 자녀가 다니는 대학 { school, field }. 대학에 가지 않았거나 졸업했으면 null. 집마다 고정 */
export function collegeOf(kid, seed = '') {
  if (!(kid >= START) || propRank('col' + seed) >= JOIN) return null;
  const school = draw(SCHOOLS, s => s.n / s.years, propRank('colS' + seed)); /* 한 해에 들어가는 학생 수에 비례 */
  return kid < START + school.years ? { school, field: draw(FIELDS, f => f.w, propRank('colF' + seed)) } : null;
}
/** 한 해 등록금(만 원). 전문대는 계열별 값이 발표에 없어 평균 그대로 */
export const yearFee = ({ school, field }) => school.id === 'junior' ? school.fee : school.fee * field.fee / FIELD_MEAN;
/** 한 해 국가장학금(만 원). incomeMan: 가구의 한 달 세전 소득(만 원), size: 가구원 수 */
export function grantOf(incomeMan, size, fee, year = 2026) {
  const median = medianOf(year), rel = Math.max(0, incomeMan) * ASSET / median[Math.max(1, Math.min(median.length, size)) - 1];
  return Math.min(fee, GRANT.find(([to]) => rel <= to)?.[1] ?? 0);
}
// 전액 지원을 받는 몫: 의학 계열을 뺀 국공립 신입생 가운데 지방 국립대 신입생
const PUBLIC = SCHOOLS[0], REGIONAL_SHARE = REGIONAL.n / (PUBLIC.n / PUBLIC.years * (1 - FIELDS.find(f => f.id === 'medicine').w));
/** year년에 kid살인 자녀가 지방 국립대 전액 지원을 받는가. 학번은 열아홉 살이던 해 */
export const freeTuition = (kid, { school, field }, seed, year) =>
  school === PUBLIC && field.id !== 'medicine' && year - (kid - START) >= REGIONAL.from && propRank('colR' + seed) < REGIONAL_SHARE;
/** 한 학기 { fee: 등록금, aid: 장학금, pay: 내는 돈 }(원). 대학생 자녀가 없으면 null. income: 가구의 한 달 세전 소득(원), now: 연도 */
export function semester(kid, income, size, seed = '', now = 2026) {
  const college = collegeOf(kid, seed);
  if (!college) return null;
  const year = yearFee(college), grant = grantOf(income / 1e4, size, year, now), won = man => Math.round(man / 2 * 10) * 1000;
  const fee = won(year), pay = freeTuition(kid, college, seed, now) ? 0 : won((year - grant) * (1 - REST));
  return { fee, aid: fee - pay, pay };
}
/** 그 달에 내는 등록금. 등록하는 달이 아니면 null */
export const feeIn = (month, kid, income, size, seed, now) => MONTHS.includes(month) ? semester(kid, income, size, seed, now) : null;
