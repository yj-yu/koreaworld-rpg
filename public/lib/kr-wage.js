// 임금 표와 사람마다 다른 월급 (public/god/body.js, public/npc/npc-sim.js)
// 2024 임금근로 일자리 월평균 소득(만원, 국가데이터처 2026-02 발표): 19세 이하 95, 20대 271, 30대 397, 40대 469, 50대 445, 60대 293, 70대 이상 165
export const PAY = [[20, 95], [30, 271], [40, 397], [50, 469], [60, 445], [70, 293], [999, 165]];
// 같은 자료의 성별, 연령대별 평균(만원): [나이 상한, 남자, 여자]. 성별을 아는 시민은 이 표로(남 442, 여 289; 산업 비와 따로 곱하는 단순화, 추정)
export const PAY_SX = [[20, 103, 88], [30, 286, 255], [40, 428, 354], [50, 544, 363], [60, 548, 306], [70, 362, 200], [999, 234, 95]];
/** 연령대 평균 임금(만원): 성별을 알면 PAY_SX, 모르면 PAY. fem: true 여자, false 남자, null 모름 */
export const payBand = (age, fem = null) => { const r = PAY_SX.find(p => age < p[0]); return fem == null ? PAY.find(p => age < p[0])[1] : r[fem ? 2 : 1]; };

// 거리 직장인의 월급: 업종과 구의 평균에 나이와 성별의 비를 곱하고(PAY_STREET 로 나누어 전체 평균은 그대로), 사람마다 퍼뜨린다. 151회차.
//   하루를 다 일하므로 최저임금(2026년 10,320원 x 209시간) 아래는 없고, 그 위의 몫이 평균 1인 로그정규를 따른다. 퍼진 정도 WAGE_SD 는 같은 자료의
//   소득 구간(월 250만 원 이상에서 250 ~ 350 34.4%, 350 ~ 450 20.0, 450 ~ 550 13.3, 550 ~ 650 9.1, 650 ~ 800 9.6, 800 ~ 1000 6.3, 1000 이상 7.4)에 맞춘 추정.
export const PAY_STREET = 386, WAGE_FLOOR = 216, WAGE_SD = .7;
/** mean: 업종 평균(만원), z: 사람마다 고정된 표준정규 수 -> 월급(만원, 10만 원 단위) */
export const streetWage = (mean, age, fem, z) => {
  const m = mean * payBand(age, fem) / PAY_STREET, s = Math.exp(WAGE_SD * Math.min(3, Math.max(-3, z)) - WAGE_SD * WAGE_SD / 2);
  return Math.round((WAGE_FLOOR + Math.max(0, m - WAGE_FLOOR) * s) / 10) * 10;
};

// 가게 사장의 한 달 소득: 업종과 구의 평균에 사람마다의 차이를 곱한다. 160회차.
//   소상공인연합회 2026년 1월 조사(1,073명, 2025년 월평균 영업이익): 100만 원 미만 17.9%, 200만 원 미만 38.4%, 300만 원 미만 58.2%.
//   로그정규로 맞추면 평균이 약 400만 원이고, 중소벤처기업부 임차 소상공인 조사의 연 4,800만 원과 같다. SHOP_K 는 임금 기준인 업종 평균을 이 평균으로 올리는 비,
//   SHOP_SD 는 업종 안의 퍼진 정도, SHOP_MIN 은 적자인 달을 세지 않는 단순화 (셋 다 추정)
export const SHOP_K = 1.2, SHOP_SD = .92, SHOP_MIN = 30;
/** mean: 업종 평균(만원), z: 사람마다 고정된 표준정규 수 -> 사장의 월 소득(만원, 10만 원 단위) */
export const shopIncome = (mean, z) => Math.max(SHOP_MIN, Math.round(mean * SHOP_K * Math.exp(SHOP_SD * Math.min(3, Math.max(-3, z)) - SHOP_SD * SHOP_SD / 2) / 10) * 10);
