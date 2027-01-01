// 자동차보험: 차가 있는 집은 한 해에 한 번, 저마다 다른 달에 보험을 새로 들고 한 해 치 보험료를 낸다.
//   2025년 개인용 자동차보험 가입현황(보험개발원, 2026-04-21 보도):
//     평균 보험료 68만 원. 자기차량손해 가입 85.8 %(전기차 96.1 %). 온라인 가입 51.4 %(30대 69.1, 60세 이상 36.3 %), 대면보다 19 % 싸다.
//     주행거리 특약 가입 88.4 %, 그 가운데 66 %가 평균 13.3만 원을 돌려받아 전체 보험료의 10.2 %.
//   GROSS: 13.3만 x .884 x .66 / .102 = 돌려받기 전 76만 원. 돌려받은 몫을 빼면 68만 원이라, 발표한 평균은 뺀 뒤의 값으로 읽었다(추정).
//   RISE: 2026년 2월 중순부터 큰 손해보험사가 1.3 ~ 1.4 % 올렸다. 다달이 세므로 3월에 드는 보험부터 올린다. 2027년 값은 아직 모르므로 그대로 둔다.
//   추정: 발표에 없는 나이와 차에 따른 차이(AGE, KIND, BODY), 사고 경력 등 나머지 퍼짐(SD), 20대와 40, 50대의 온라인 몫,
//     오래된 차일수록 자기차량손해를 덜 드는 정도. NORM은 서울 거리 시민의 차로 잰 평균이 GROSS가 되게 나누는 값이다.
//   단순화: 드는 달은 해마다 같고 월급날에 저축에서 한 번에 낸다(나눠 내기 없음). 차를 바꿔도 이어서 들고, 돌려받는 몫은 새 보험료를 낼 때 함께 받는다.
//     한 집에 한 대(lib/car-tax.js)이며, 거리에서 낸 사고(traffic-ext/accident.js)로 오르는 몫은 거기서 따로 낸다.
//   평균 가구의 소비지출에는 보험료가 이미 들어 있다. INS_IN_SPEND: 살림을 맡은 사람의 생활비 가운데 그 몫, 서울 거리 시민으로 잰 값(추정).
import { carOf } from './car-tax.js';
import { propRank } from './kr-paycheck.js';

export const GROSS = 76, RISE = { y: 2026, m: 3, k: 1.0135 };
export const MILEAGE = { join: .884, back: .66, man: 13.3 };
export const ONLINE = { off: .19, share: [[30, .65], [40, .691], [50, .57], [60, .46], [Infinity, .363]] };
export const OWN = { ev: .961, fresh: .985, yearly: .017 };
export const AGE = [[26, 1.7], [30, 1.35], [40, 1.05], [50, .95], [65, .97], [75, 1.05], [Infinity, 1.2]];
// [배기량 상한(cc), 비]. 전기차(0)는 차값과 수리비가 커서 따로 둔다
export const KIND = [[0, 1.3], [1000, .75], [1600, .92], [2000, 1.05], [Infinity, 1.25]];
export const BODY = { none: .68, old: .74, fresh: 1.2 }, SD = .22, NORM = .951, INS_IN_SPEND = .013;

const upTo = (rows, v) => rows.find(r => v <= r[0])[1], under = (rows, v) => rows.find(r => v < r[0])[1];
/** 이 집이 보험을 새로 드는 달(1 ~ 12) */
export const renewalMonth = seed => 1 + Math.floor(propRank('insM' + seed) * 12);
/** 자기차량손해를 드는지. 한 번 뺀 차는 새 차로 바꿀 때까지 다시 들지 않는다 */
export const ownDamage = (car, seed) => propRank('insO' + seed) < (car.cc ? OWN.fresh - OWN.yearly * (car.age - 1) : OWN.ev);
export const isOnline = (age, seed) => propRank('insC' + seed) < under(ONLINE.share, age);
/** 가운데가 1인 퍼짐. 사고 경력, 특약, 회사에 따른 차이를 한데 묶었다 */
const spread = seed => {
  const z = Math.sqrt(-2 * Math.log(1 - propRank('insZ' + seed))) * Math.cos(2 * Math.PI * propRank('insY' + seed));
  return Math.exp(SD * Math.max(-2.5, Math.min(2.5, z)));
};
/** 한 해 보험료(원). car: lib/car-tax.js carOf, age: 드는 사람의 나이 */
export function premium(car, age, seed, y, m) {
  const body = ownDamage(car, seed) ? BODY.old + (BODY.fresh - BODY.old) * Math.max(0, 1 - (car.age - 1) / 15) : BODY.none;
  const rise = y > RISE.y || y === RISE.y && m >= RISE.m ? RISE.k : 1;
  const man = GROSS / NORM * under(AGE, age) * upTo(KIND, car.cc) * body * (isOnline(age, seed) ? 1 - ONLINE.off : 1) * spread(seed) * rise;
  return Math.round(man * 100) * 100;
}
/** 지난해에 적게 달려 돌려받는 돈(원). won: 지난해 보험료. 해마다 달린 거리가 달라 해마다 다시 정한다 */
export function mileageBack(won, seed, y) {
  if (propRank('insJ' + seed) >= MILEAGE.join || propRank('insB' + seed + ':' + y) >= MILEAGE.back) return 0;
  return Math.round(won * MILEAGE.man / GROSS * (.4 + 1.2 * propRank('insR' + seed + ':' + y)) / 100) * 100;
}
/** 그 달에 보험을 새로 들면 { fee: 보험료, back: 돌려받는 돈, pay: 저축에서 나가는 돈 }(원). 차가 없거나 다른 달이면 null */
export function renewIn(regionId, age, seed, y, m) {
  if (m !== renewalMonth(seed)) return null;
  const car = carOf(regionId, seed, y);
  if (!car) return null;
  const fee = premium(car, age, seed, y, m), back = mileageBack(premium(carOf(regionId, seed, y - 1), age - 1, seed, y - 1, m), seed, y - 1);
  return { fee, back, pay: fee - back };
}
