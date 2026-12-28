// 자영업자의 종합소득세: 직장인처럼 다달이 떼이지 않는다. 5월에 지난해 번 돈을 신고해 내고, 11월에 지난해 세금의 절반을 미리 낸다(중간예납).
//   세율(소득세법 55조, 2023년부터)과 기본공제 150만 원(50조), 국민연금 보험료 공제(51조의3). 사업자의 건강보험료는 필요경비라 번 돈에서 먼저 뺀다.
//     2027년에 구간이나 기본공제가 바뀐다는 발표는 찾지 못해 그대로 쓴다.
//   PUBLISHED: 2024년 귀속 종합소득세 신고(1,193만 명)의 소득금액 구간별 1인당 평균 [소득금액, 과세표준, 결정세액](백만 원, 국회예산정책처 2026년 3월).
//     평균 과세표준에 세율을 곱한 값보다 결정세액이 작다. 자녀, 중소기업 감면, 기장 등 세액공제와 감면이 있어서다. 누가 무엇을 받는지 모르므로
//     소득이 같으면 같은 비(KEEP)로 줄인다(추정). 이 표에는 사업소득 말고 근로, 금융소득이 함께 있는 사람도 들어 있다.
//     가족 한 명을 공제받는 신고자로 재면 발표 평균보다 5 ~ 14 % 많고, 혼자인 사람은 7 ~ 26 % 많다. 소득공제가 실제보다 적게 잡혀 있어서다.
//   중간예납(65조, 86조): 11월 30일까지. 절반이 50만 원 미만이면 고지하지 않고 이듬해 5월에 모두 낸다. 1천 원 미만은 버린다.
//   지방소득세는 소득세의 10 %이고, 중간예납이 없어 5월에 한 번에 낸다.
//   농사와 고기잡이는 0원: 벼 같은 식량작물은 과세 대상이 아니고, 다른 작물은 한 해 수입 10억 원까지, 어로어업은 소득 5천만 원까지 비과세다
//     (소득세법 12조, 19조). 축산과 양식은 한도가 다르지만 직업 이름으로 나눌 수 없어 함께 0원으로 둔다(단순화).
//   단순화: 지난해에도 올해만큼 벌었다고 보고, 기한(5월 31일, 11월 30일) 대신 그 달 월급날에 저축에서 낸다. 나눠 내기, 추계액 신고, 노란우산공제,
//     성실신고 대상의 6월 기한은 없다. 공제받는 가족은 배우자(벌이가 없을 때)와 자녀 한 명만 센다. 자영업을 하는 배우자는 자료에 없어 직장인으로 본다.
export const MONTHS = { report: 5, prepay: 11 }, BASIC = 1500000, PREPAY_MIN = 500000, LOCAL = .1;
// [과세표준 상한(만 원), 세율]
export const BRACKETS = [[1400, .06], [5000, .15], [8800, .24], [15000, .35], [30000, .38], [50000, .4], [100000, .42], [Infinity, .45]];
export const PUBLISHED = [[8.7, 5.3, .2], [28.2, 20.8, 1.1], [48.7, 38.6, 3.3], [69, 57.1, 6.3], [89.1, 76.2, 10.1], [135.5, 121.2, 22.3], [241.7, 226.1, 54.5], [378.1, 360.3, 98.9]];

/** 과세표준(원)에 세율을 곱한 산출세액(원) */
export function levy(base) {
  let tax = 0, from = 0;
  for (const [man, rate] of BRACKETS) {
    if (base <= from) break;
    tax += (Math.min(base, man * 1e4) - from) * rate;
    from = man * 1e4;
  }
  return tax;
}
const KEEP = PUBLISHED.map(([income, base, tax]) => [income * 1e6, tax / (levy(base * 1e6) / 1e6)]);
/** 산출세액 가운데 공제와 감면 뒤에 남는 몫. 구간 평균 사이는 곧게 잇는다 */
export function keep(income) {
  const i = KEEP.findIndex(r => income <= r[0]);
  if (i <= 0) return KEEP[i < 0 ? KEEP.length - 1 : 0][1];
  const [a, ka] = KEEP[i - 1], [b, kb] = KEEP[i];
  return ka + (kb - ka) * (income - a) / (b - a);
}
/** 한 해 소득세(원, 지방소득세 빼고). income: 건강보험료까지 뺀 한 해 소득금액, pension: 한 해 국민연금 보험료, people: 본인과 공제받는 가족 수 */
export const yearTax = (income, pension = 0, people = 1) => Math.floor(levy(Math.max(0, income - pension - BASIC * people)) * keep(income) / 10) * 10;
/** 한 해 소득세를 { prepay: 11월, report: 이듬해 5월(지방소득세 포함) }로 나눈다. 원 */
export function split(tax) {
  const half = Math.floor(tax / 2 / 1000) * 1000, prepay = half < PREPAY_MIN ? 0 : half;
  return { prepay, report: tax - prepay + Math.floor(tax * LOCAL / 10) * 10 };
}
const none = { set: 0, pay: 0 };
/**
 * 자영업자의 { set: 다달이 떼어 두는 몫, pay: 이 달에 저축에서 내는 돈 }(원).
 * gross: 한 달 번 돈, pension과 health: 한 달 보험료, month: 1 ~ 12 (0이면 내는 달을 따지지 않음)
 */
export function selfTax({ gross, pension, health, people, exempt, month }) {
  if (exempt || !(gross > 0)) return none;
  const { prepay, report } = split(yearTax((gross - health) * 12, pension * 12, people));
  return { set: Math.round((prepay + report) / 12), pay: month === MONTHS.report ? report : month === MONTHS.prepay ? prepay : 0 };
}
