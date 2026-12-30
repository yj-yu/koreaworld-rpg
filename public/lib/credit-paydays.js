// 근로장려금과 자녀장려금이 들어오는 달. 일해서 받은 월급만 있는 가구는 반기 신청을 하면 12월에 먼저, 이듬해 6월에 나머지를 받는다.
//   그 밖의 가구(사업소득이 있거나 5월에 신청한 가구)는 8월 말에 한 번에 받는다.
//   반기(국세청): 12월에 한 해 치 근로장려금의 35 %, 6월에 정산해 나머지. 12월 몫이 15만 원보다 적으면 6월에 함께. 자녀장려금은 나누지 않고 6월에.
//     2026년 상반기분은 12월 17일에 110만 가구, 5,382억 원(평균 49만 원). 2025년 하반기분은 6월 25일에 근로장려금 179만, 자녀장려금 13만 가구.
//   HALF.share: 월급만 있는 가구 가운데 반기로 받는 몫. 2025년 소득분에서 반기 204만 건(국세청 연간 474만 건 - 8월 270만 건), 8월에 받은 근로소득 가구 59만 건이라
//     204 / (204 + 59) = .776. 두 장려금을 합친 비라 근로장려금만 보면 더 높고 자녀장려금만 보면 더 낮을 수 있다(추정).
//   단순화: 12월과 6월 모두 올해 소득으로 셈하므로 정산에서 돌려주는 일이 없다. 3월에만 신청한 가구, 기한 뒤 신청(5 % 깎임), 체납 충당은 없다.
//     지급일 대신 그 달 월급날에 들어온다. 배우자는 모두 직장인으로 본다(자료에 직업이 없음).
import { EITC, propRank } from './kr-paycheck.js';

export const HALF = { share: .776, advance: .35, least: 150000, pre: 12, rest: 6 }, REGULAR = EITC.m;
/** 이 가구가 반기로 받는지. wageOnly: 자영업 소득이 없는지. 가구마다 고정 */
export const halfYearly = (wageOnly, seed = '') => wageOnly && propRank('eicHalf' + seed) < HALF.share;
/** 12월에 먼저 받는 근로장려금(원). year: 한 해 치 */
export function advanceOf(year) {
  const won = Math.round(year * HALF.advance / 1000) * 1000;
  return won >= HALF.least ? won : 0;
}
/** 한 해 치 { ei, cc } 가운데 그 달(1 ~ 12)에 들어오는 몫 */
export function creditsIn(month, { ei, cc }, half) {
  if (!half) return month === REGULAR ? { ei, cc } : { ei: 0, cc: 0 };
  if (month === HALF.pre) return { ei: advanceOf(ei), cc: 0 };
  return month === HALF.rest ? { ei: ei - advanceOf(ei), cc } : { ei: 0, cc: 0 };
}
/** 장려금이 들어올 수 있는 달인지 */
export const creditMonth = month => month === REGULAR || month === HALF.pre || month === HALF.rest;
/** 화면 문구 이름의 끝(life-ui.json bodyEi, bodyEiPre, bodyEiRest) */
export const creditNote = month => month === HALF.pre ? 'Pre' : month === HALF.rest ? 'Rest' : '';
