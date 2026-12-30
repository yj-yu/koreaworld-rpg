// 차와 집을 갖고 있으면 드는 돈: 자동차보험, 자동차세, 정비비, 관리비와 공과금. DOM 없음, node로 시험한다 (tests/own-life.mjs).
//   하루에 나눠 내는 셈은 own-rules.js, 연료와 충전은 달린 만큼 주유소에서 따로 낸다 (app-ext/fleet.js). 값은 모두 추정이라고 화면에 밝힌다.
//   집은 모두 세 들어 사는 것이라 재산세는 집주인 몫이다. 주차비, 휴대폰과 인터넷 요금은 아직 없다.
import { carYear, CAR_TAX } from '../lib/car-tax.js';

// 배기량(cc)과 갈래. 배기량은 같은 급 국산차에서 고른 추정. 0은 전기차. 1톤 탑차는 비영업용 화물로 한 해 28,500원(서울시 세금 안내, 교육세 없음),
//   125cc 이하 이륜차에는 자동차세가 없다(지방세법 시행령 123조: 125cc를 넘는 이륜차부터)
export const SPEC = { scooter_125: ['moto', 125], kcar_box: ['car', 998], sedan_c: ['car', 1598], suv_c: ['car', 1598], suv_mid: ['car', 2497], sedan_l: ['car', 2497],
  truck_1t: ['truck', 2497], suv_ev: ['car', 0], pickup_ev: ['car', 0], roadster_open: ['car', 0], roadster: ['car', 0] };
export const TRUCK_TAX = 28500;
// 보험: lib/car-insurance.js 와 같은 값(시험이 맞대어 본다). 평균 76만 원에서 온라인 할인과 주행거리 환급의 평균 몫을 뺀다. 나이와 사고 경력은 평균으로 본다.
//   그 파일을 바로 쓰면 첫 화면에 월급 셈까지 딸려 와서 쓰는 값만 옮겼다.
//   이륜차 18만 원: 가정용 이륜차 평균(2025년 10월, 보험 안내 보도). 6천만 원이 넘는 차는 넘는 값의 1 %를 자기차량손해로 더한다(추정)
export const INS = { gross: 76, norm: .951, rise: 1.0135, kind: [[0, 1.3], [1000, .75], [1600, .92], [2000, 1.05], [Infinity, 1.25]], old: .74, fresh: 1.2, online: .514 * .19, back: .102, moto: 18e4, dear: 6e7, dearRate: .01 };
// 정비: 달린 만큼 드는 소모품 [1 km에 원]은 엔진오일 1만 km마다 10만, 타이어 4만 5천 km마다 60만, 브레이크 4만 km마다 20만 원(유지비 계산 안내의 값)에서 약 28원.
//   전기차는 오일이 없어 18원, 이륜차는 추정. 달리지 않아도 드는 돈(배터리, 와이퍼, 냉각수, 고장)은 한 해 base + 차령마다 more, 12년까지 (추정).
//   검사비: 종합검사 소형 54,000, 경형 48,000, 전기차(무부하) 39,000원(교통안전공단 2026). 승용은 4년째부터 2년마다, 화물은 해마다로 나눈다. 125cc 이륜차는 정기검사 대상이 아님
export const FIX = { car: { km: 28, base: 1e5, more: 2e4 }, ev: { km: 18, base: 7e4, more: 12e3 }, moto: { km: 15, base: 4e4, more: 5e3 }, years: 12, check: { small: 48000, car: 54000, ev: 39000 } };
export const YEAR_KM = Math.round(30.8 * 365); // 비사업용 차 한 대의 한 해 주행거리(하루 30.8 km, 교통안전공단 2025). 화면의 한 해 정비비를 어림할 때만 쓴다
const near = (v, u) => Math.round(v / u) * u;

/** 한 해에 드는 돈(원): { ins 보험료, tax 자동차세(교육세 포함), fix 달리지 않아도 드는 정비와 검사, km 1 km에 드는 소모품 }. age 차령(년), worth 지금 차값 */
export function carCost(id, age, worth = 0) {
  const [type, cc] = SPEC[id], n = Math.floor(age + 1e-6) + 1, F = FIX[type === 'moto' ? 'moto' : cc ? 'car' : 'ev'], I = INS;
  const body = I.old + (I.fresh - I.old) * Math.max(0, 1 - (n - 1) / 15);
  const ins = type === 'moto' ? I.moto : I.gross * 1e4 / I.norm * I.rise * (1 - I.online) * (1 - I.back) * I.kind.find(r => cc <= r[0])[1] * body + Math.max(0, worth - I.dear) * I.dearRate;
  const tax = type === 'moto' ? 0 : type === 'truck' ? TRUCK_TAX : carYear({ cc, age: n }) * (1 + CAR_TAX.edu);
  const check = type === 'moto' ? 0 : type === 'truck' ? FIX.check.car : n < 4 ? 0 : (cc === 0 ? FIX.check.ev : cc <= 1000 ? FIX.check.small : FIX.check.car) / 2;
  return { ins: near(ins, 1000), tax: near(tax, 10), fix: near(F.base + F.more * Math.min(FIX.years, n) + check, 100), km: F.km };
}

// 집: 한 달 [관리비, 전기, 가스, 수도], 난방과 냉방을 뺀 값. hh 는 계절 요금(lib/kr-life-economy.js seasonalUtility)을 셈할 식구 수(집 넓이로 어림).
//   원룸 관리비 8.4만 원: 서울 대학가 33㎡ 이하 평균(다방 2026년 7월). 전기 170 kWh 2.67만 원, 230 kWh 3.97만 원(주택용 저압 2026년 12월 요금 계산), 가스와 수도는 추정. 투룸 관리비는 추정.
//   아파트: 서울 ㎡당 3,800원(2026년 1월분, 공동주택관리정보시스템)에서 1월 난방 몫을 뺀 약 2,870원. 관리비와 개별 사용료는 55 대 45로 나눴다(추정)
export const HOME = { studio: { fee: 84000, util: 43000, hh: 1 }, villa: { fee: 50000, util: 62000, hh: 1.7 }, apt59: { fee: 93000, util: 76000, hh: 1.9 }, apt84: { fee: 133000, util: 108000, hh: 2.3 } };
export const OUTSIDE = 3300 / 3800; // 서울 밖의 관리비: 전국 평균 / 서울 (같은 자료)
/** 한 달에 드는 돈(원): { fee 관리비, util 공과금 }. seoul: 서울인가, extra: 계절 난방, 냉방비, life: 공과금을 이미 생활비로 내는 시민의 몸 */
export function homeCost(type, { seoul = true, extra = 0, life = false } = {}) {
  const h = HOME[type] || HOME.studio;
  return { fee: near(h.fee * (seoul ? 1 : OUTSIDE), 1000), util: life ? 0 : h.util + extra };
}
