// 주택분 종합부동산세 (종합부동산세법): 값비싼 집을 가진 시민이 12월에 한 번 내는 세금. 재산세(kr-paycheck.js propTax)와 따로 낸다.
//   2026년 고지(재정경제부, 국세청 2026-11-26): 주택분 726,454명, 개인 1인당 평균 199.4만 원. 1세대 1주택 23.1만 명 3,660억 원,
//     다주택 43.8만 명 9,670억 원, 법인 5.8만. 서울 459,263명, 경기 15.5만 명, 인천까지 수도권 86.3 %(인천은 뺀 값). 납부 기한 12월 15일.
//   내는 집의 비율(HOLD_TAX.share)은 개인 과세인원 / 주택 소유 가구로 어림한 추정:
//     시도별 인원에서 법인 몫은 전국 비율(8 %)로 뺀다. 소유 가구는 2025년 주택소유통계(전국 1,296.5만, 서울 48.3 %)이고, 서울 밖은 일반가구 수
//     (npc/regional-citizen.js HH_SIDO)에 자가 비율(tenure.js)을 곱해 나눈다. 수도권 밖 시도별 인원은 구하지 못해 한 값으로 둔다.
//   강남권(강남, 서초, 송파, 용산구)은 2026년 공동주택 가운데 공시가격 12억 원 초과 비율(강남 56.1, 서초 54.9, 용산 40.1, 송파 35.8 %)을 집 수로 묶은 값.
//     서울의 나머지는 서울 인원에서 강남권을 뺀 값이다. 다주택자 기준(9억 원)과 부부 공동명의를 가르지 않는다(단순화).
//   세액 평균(HOLD_TAX.mean)은 전국 평균을 쓰되 서울만 2025년 구별 결정세액 비(강남권 5,049억 / 서울 7,411억 원)로 둘로 나눈다(추정).
//   세액의 퍼짐(CURVE)은 2023년분 1주택자 분위별 평균(하위 10 % 1.8만, 하위 50 % 10.8만, 중위 26.8만, 하위 90 % 36.7만, 상위 10 % 490만,
//     상위 1 % 1,848만, 전체 82만 원)을 평균에 대한 비로 옮긴 것. 다주택자도 같은 모양으로 본다(추정).
//   누가 내는지는 재산세가 많은 집부터: 같은 집의 재산세와 어긋나지 않는다.
//   단순화: 월급날에 내고, 300만 원 넘을 때의 분납(다음 해 6월까지)과 고령자 납부유예는 넣지 않는다. 세 들어 살며 다른 집을 가진 사람은 빠진다.
//     통계에 농어촌특별세(20 %)가 들었는지 확인하지 못해 따로 더하지 않는다. 다른 해도 2026년 값을 쓴다(2027년부터 1주택 기준이 14억 원으로 오르는 것은 아직 없음).
import { propRank } from './kr-paycheck.js';

export const HOLD_TAX = {
  m: 12,
  share: { gangnam: .469, seoul: .144, gyeonggi: .045, incheon: .015, other: .013, national: .052 },
  mean: { gangnam: 3020000, seoul: 1150000, other: 1994000 },
};
// [여기까지의 순위, 구간 시작, 구간 끝] (평균을 1로 본 세액, 구간 안은 직선)
export const CURVE = [[.1, 0, .044], [.5, .044, .275], [.9, .327, 1.357], [.99, 1.357, 6.92], [1, 6.92, 38]];

/** 내는 사람 가운데 순위 r(0 가장 적음 ~ 1)의 세액, 평균에 대한 비 */
export function curveAt(r) {
  let from = 0;
  for (const [to, a, b] of CURVE) {
    if (r <= to) return a + (b - a) * (r - from) / (to - from);
    from = to;
  }
  return CURVE[CURVE.length - 1][2];
}
export const holdShare = regionId => HOLD_TAX.share[regionId] ?? HOLD_TAX.share.other;
/** 한 해 종합부동산세(원). 내지 않는 집은 0 */
export function holdBill(tenure, regionId, seed = '') {
  if (!/자가/.test(String(tenure || ''))) return 0;
  const p = holdShare(regionId), r = (propRank(seed) - (1 - p)) / p;
  if (r <= 0) return 0;
  return Math.floor((HOLD_TAX.mean[regionId] ?? HOLD_TAX.mean.other) * curveAt(r) / 10) * 10;
}
/** 저축에서 빠지는 몫(원, 0 이하), 12월만. 살림을 맡은 사람만 부른다 */
export const holdTax = (tenure, regionId, seed, m) => m === HOLD_TAX.m ? -holdBill(tenure, regionId, seed) || 0 : 0;
