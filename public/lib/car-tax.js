// 자동차세 (지방세법 127, 128조; 지방교육세법 몫 30 % 포함): 살림을 맡은 시민의 가구에 차가 있으면 6월과 12월에 절반씩 낸다.
//   비영업용 승용차 연세액 = 배기량 x cc당 80원(1,000 cc 이하), 140원(1,600 cc 이하), 200원(그 위). 전기차('그 밖의 승용자동차')는 10만 원.
//   차령 3년째부터 해마다 5 %씩 깎여 12년째부터 절반. 전기차 정액은 깎지 않는다.
//   연세액(교육세 빼고)이 10만 원 이하인 경차와 전기차는 6월에 한 번에 낸다. 이때 하반기분의 5 %를 깎아 준다(서울시 세금 안내).
//   1월에 한 해 치를 미리 내면(연납) 2 ~ 12월분의 5 %를 깎아 준다: 2026년 서울 등록 차 약 320만 대 가운데 114만 건, 36 %.
//     다른 시도의 비율은 구하지 못해 서울 값을 모두에 쓴다(추정).
//   실제 기한은 1월 16일 ~ 2월 초, 6월 말, 12월 말이다. 재산세처럼 그 달 월급날에 빠지는 것으로 단순화.
// 차가 있는 가구 비율: 2025 인구주택총조사 표본 통계표 22(국가데이터처, 2026-11-24), 보유 가구 / 일반가구. 전국 67.8 %.
//   소득, 나이, 가구원 수에 따른 차이와 두 번째 차, 출퇴근 수단(npc/commute-time.js)과의 관계는 넣지 않음(단순화)
export const CAR_OWN = { national: .678, seoul: .519, gangnam: .519, busan: .582, daegu: .685, incheon: .681, gwangju: .702, daejeon: .676, ulsan: .775, sejong: .811,
  gyeonggi: .737, gangwon: .738, chungbuk: .747, chungnam: .744, jeonbuk: .705, jeonnam: .715, gyeongbuk: .731, gyeongnam: .737, jeju: .766 };
// [몫, 배기량(cc), 0은 전기차]. 경차 10 %는 경형 220만 / 승용 2,204만 대, 전기차 4 %는 90만 / 2,204만 대(국토교통부 2025년 말 등록 통계, 분모를 승용으로 어림).
//   나머지 배기량 몫과 차령(0 ~ 15년 고르게)은 추정: 12월 고지서 평균이 서울시 2026년 12월 값(1,913억 원 / 149만 건, 약 12.8만 원)과 같은 크기가 되게 골랐다: 모형은 교육세를 빼면 약 11.8만, 넣으면 15.3만 원(기사에 교육세 포함 여부가 없음)
export const CAR_MIX = [[.10, 998], [.04, 0], [.40, 1598], [.32, 1998], [.14, 2497]];
export const CAR_TAX = { edu: .3, ev: 100000, small: 100000, prepay: .36, off: .05, maxAge: 16 };
const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 15) >>> 0; };
const u = s => fnv(s) % 10000 / 10000;
/** 이 가구의 차 { cc(0은 전기차), age(차령, 그 해에 산 차가 1), prepay }, 없으면 null. 차는 maxAge년마다 새로 산다 */
export function carOf(regionId, seed = '', y = 2026) {
  if (u('car' + seed) >= (CAR_OWN[regionId] ?? CAR_OWN.national)) return null;
  let r = u('carcc' + seed), i = 0; while (i < CAR_MIX.length - 1 && r >= CAR_MIX[i][0]) r -= CAR_MIX[i++][0];
  const M = CAR_TAX.maxAge;
  return { cc: CAR_MIX[i][1], age: 1 + ((fnv('carage' + seed) % M + y - 2026) % M + M) % M, prepay: u('carpre' + seed) < CAR_TAX.prepay };
}
/** 연세액(원, 교육세 빼고) */
export function carYear({ cc, age }) {
  if (!cc) return CAR_TAX.ev;
  return cc * (cc <= 1000 ? 80 : cc <= 1600 ? 140 : 200) * (1 - .05 * Math.max(0, Math.min(12, age) - 2));
}
/** 이 차가 그 달(m 1 ~ 12)에 내는 자동차세(원, 교육세 포함, 10원 아래 버림) */
export function carBill(car, m) {
  if (!car) return 0;
  const T = CAR_TAX, a = carYear(car), once = a <= T.small;
  const due = car.prepay ? (m === 1 ? a * (1 - T.off * 334 / 365) : 0) : m === 6 ? (once ? a * (1 - T.off / 2) : a / 2) : m === 12 && !once ? a / 2 : 0;
  return Math.floor(due * (1 + T.edu) / 10 + 1e-6) * 10;
}
/** 지갑에서 빠지는 몫(원, 0 이하). 살림을 맡은 사람만 부른다 */
export const carTax = (regionId, seed, y, m) => -carBill(carOf(regionId, seed, y), m) || 0;
