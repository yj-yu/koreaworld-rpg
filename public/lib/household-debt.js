// 가구 금융부채와 이자: 집이나 전세를 구하려고, 또는 신용으로 돈을 빌린 가구가 달마다 내는 이자. 생활비(소비지출)가 아니라 저축에서 나간다.
//   크기: 2026년 가계금융복지조사(국가데이터처, 한국은행; 2026년 3월 말 기준). 금융부채 보유 가구 50.8 %, 보유 가구 평균 1억 3,809만 원, 전체 평균 7,009만 원.
//   짜임: 같은 조사의 2022년 통계표(보유 비율과 평균을 나이, 점유 형태, 시도, 소득 5분위로 나눈 표). 2026년 세부 표는 구하지 못해 2022년의 상대 크기를
//     2026년 전체 값에 맞춘 추정이다. 60세 이상만 2026년 값(전체 평균 4,138만 / 보유 가구 평균 1억 2,305만 원 = 보유 33.6 %)이다. 요인은 서로 곱한다(겹침은 따지지 않는 단순화).
//   소득 탄력성 EL: 보유 가구 평균을 5분위 소득과 견준 기울기. 퍼짐 SD: 평균 / 중앙값 1.70배(1억 1,873만 / 6,990만 원)에서 위 요인 몫을 뺀 어림(추정).
//   금리: 예금은행 총대출금리(잔액) 2026년 10월 말 연 4.56 %(한국은행 2026-11-25). 가계대출만의 잔액 금리를 구하지 못해 대신 쓰고, 다른 달도 이 값을 쓴다.
//     가계동향조사의 이자비용(2026년 3분기 가구당 월 14만 7천 원)은 이보다 작다. 여기서는 잔액 x 금리로 셈한다: 2021년 이자비용 209만 원 / 금융부채 6,803만 원 = 3.1 %.
//   단순화: 원금 상환은 빚이 줄어 재산이 되는 돈이라 넣지 않고, 고정, 변동 금리와 빌린 시기를 가르지 않는다. 이자는 소득의 40 %를 넘지 않게 둔다(은행권 DSR 한도를 이자에만 댄 값).
export const DEBT = {
  hold: .508, mean: 13809, rate: .0456, dsr: .4, el: .66, sd: .85,
  base: { hold: .573, mean: 11873 }, // 2022년 전체: 보유 비율, 보유 가구 평균(만 원)
  // [보유 비율, 전체 가구 평균(만 원)] 2022년. 나이: 29세 이하, 30대, 40대, 50대, 60세 이상
  age: [[.6, 4577], [.747, 9520], [.73, 9701], [.669, 8018], [.365, 3704]], old26: [.336, 4138], // 60세 이상 2026년
  tenure: { 자가: [.592, 8250], 전세: [.631, 7942], 기타: [.495, 2838] },
  // 시도별 전체 가구 평균(만 원). 보유 비율은 시도로 나뉘지 않아 금액에만 곱한다
  sido: { national: 6803, seoul: 7472, busan: 6698, daegu: 6586, incheon: 8081, gwangju: 5658, daejeon: 5860, ulsan: 5841, sejong: 9565, gyeonggi: 8692,
    gangwon: 4455, chungbuk: 4924, chungnam: 5052, jeonbuk: 4712, jeonnam: 4515, gyeongbuk: 4586, gyeongnam: 5578, jeju: 6028 },
};
const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 15) >>> 0; };
const u = s => (fnv(s) % 100000 + .5) / 100000;
const ageRow = age => Math.max(0, Math.min(4, Math.floor((+age || 35) / 10) - 2));
const tenRow = tenure => DEBT.tenure[tenure] || DEBT.tenure.기타;
/** 금융부채가 있을 확률 */
export function debtShare(age, tenure) {
  const i = ageRow(age), D = DEBT, a = i === 4 ? D.old26[0] : D.hold * D.age[i][0] / D.base.hold;
  return Math.min(.95, a * tenRow(tenure)[0] / D.base.hold);
}
/** 빚이 있는 가구의 평균 금융부채(만 원). rel: 같은 나이 평균 소득에 대한 비 */
export function debtMean(age, tenure, regionId, rel = 1) {
  const D = DEBT, i = ageRow(age), [ah, am] = D.age[i], [th, tm] = tenRow(tenure), b = D.base.mean;
  const byAge = i === 4 ? D.old26[1] / D.old26[0] : D.mean * am / ah / b;
  const region = (D.sido[regionId === 'gangnam' ? 'seoul' : regionId] ?? D.sido.national) / D.sido.national;
  return byAge * (tm / th / b) * region * Math.max(.05, rel) ** D.el;
}
/** 이 가구의 금융부채(원, 만 원 단위). 없으면 0. 시민마다 고정 */
export function debtOf({ age, tenure, regionId, rel = 1, seed = '' }) {
  if (u('debt' + seed) >= debtShare(age, tenure)) return 0;
  const { sd } = DEBT, z = Math.sqrt(-2 * Math.log(u('debta' + seed))) * Math.cos(2 * Math.PI * u('debtb' + seed));
  return Math.round(debtMean(age, tenure, regionId, rel) * Math.exp(sd * Math.max(-2.5, Math.min(2.5, z)) - sd * sd / 2)) * 1e4;
}
/** 한 달 이자(원, 10원 아래 버림). income: 가구의 한 달 소득(원) */
export const monthInterest = (debt, income) => Math.floor(Math.max(0, Math.min(debt * DEBT.rate / 12, income * DEBT.dsr)) / 10) * 10;
