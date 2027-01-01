// 월급 실수령(원, 근로자 몫, 단순화): 세전 월급에서 4대 보험과 근로소득세(지방소득세 10% 포함)를 뺀다.
// 보험 요율(근로자 몫): 국민연금 2026 4.75%, 2027 5% (국민연금법 부칙, 2026 개정 연금개혁), 건강보험 3.595% (7.19%의 절반, 2027 동결),
//   장기요양 2026 소득 대비 0.4724%, 2027 0.4997% (장기요양위원회 2026-10-30 의결), 고용보험 0.9% (2027 인상안은 시행령 미확정이라 그대로).
//   국민연금 기준소득월액은 해마다 7월 고시 상하한 안에서 (2025-07~2026-06 40만~637만, 2026-07~2027-06 41만~659만 원; 다음 고시는 아직 반영 안 함).
// 근로소득세: 국세청 근로소득 간이세액표(부양가족 1명) 예시 값을 이어 씀(200만 19,520, 300만 61,110, 400만 132,250, 500만 224,580원).
//   500만 원 위는 누진 기울기를 늘려 어림(추정). 부양가족, 비과세 수당, 연말정산은 따지지 않음
import { LUNAR, payDay, benefitDay } from './kr-holidays.js';
const RATES = [
  { from: '2026-01-01', np: .0475, hi: .03595, ltc: .004724, ei: .009 },
  { from: '2027-01-01', np: .05, hi: .03595, ltc: .004997, ei: .009 },
];
// [적용 시작, 하한, 상한] (보건복지부 고시)
export const NP_BASE = [['2025-07-01', 400000, 6370000], ['2026-07-01', 410000, 6590000]];
export const npBaseAt = (t = Date.now()) => { const d = kstDate(t); let r = NP_BASE[0]; for (const x of NP_BASE) if (x[0] <= d) r = x; return r; };
export const NP_CAP = NP_BASE[NP_BASE.length - 1][2];
// [세전 월급, 소득세] 사이는 곧게 잇는다. 700만, 1000만은 어림(추정)
export const ITAX = [[0, 0], [1060000, 0], [2000000, 19520], [3000000, 61110], [4000000, 132250], [5000000, 224580], [7000000, 620000], [10000000, 1500000]];
const kstDate = t => new Date(t + 9 * 36e5).toISOString().slice(0, 10);
export const ratesAt = (t = Date.now()) => { const d = kstDate(t); let r = RATES[0]; for (const x of RATES) if (x.from <= d) r = x; return r; };
export function incomeTax(g) {
  if (!(g > 0)) return 0;
  for (let i = 1; i < ITAX.length; i++) if (g <= ITAX[i][0]) { const [a, ta] = ITAX[i - 1], [b, tb] = ITAX[i]; return ta + (tb - ta) * (g - a) / (b - a); }
  const [a, ta] = ITAX[ITAX.length - 2], [b, tb] = ITAX[ITAX.length - 1]; return tb + (tb - ta) / (b - a) * (g - b);
}
/** 세전 월급(원) -> { net, ins, tax } 원. 자영업자는 ins 가운데 국민연금 np도. net은 10원 단위 버림 */
// 국민연금은 18세 이상 60세 미만만 가입(국민연금법 8조). age를 주지 않으면 낸다고 봄
export const npPays = age => age == null || !Number.isFinite(+age) || (+age >= 18 && +age < 60);
// self: 자영업자(지역가입자). 국민연금(지역가입자는 9.5 % 모두 본인), 건강보험과 장기요양(지역 소득월액 보험료도 같은 요율을 혼자)은
//   근로자 몫의 두 배, 고용보험은 임의가입이라 0(가입률이 낮아 뺌). 65세 이상은 새로 고용되면 실업급여 적용 제외(고용보험법 10조)라
//   고용보험료 0(65세 전부터 일한 사람도 있지만 구분 못 해 단순화, economy/job-rules.js EI_MAX_AGE와 같은 기준). 소득세는 다달이 떼지 않고 5월과 11월에 따로 낸다(self-tax.js)
export function takeHome(gross, t = Date.now(), age, self = false) {
  const g = Math.max(0, +gross || 0), r = ratesAt(t), k = self ? 2 : 1;
  const [, lo, cap] = npBaseAt(t), np = (g > 0 && npPays(age) ? Math.min(Math.max(g, lo), cap) : 0) * r.np * k, ins = np + g * ((r.hi + r.ltc) * k + (self || +age >= 65 ? 0 : r.ei)), tax = self ? 0 : incomeTax(g) * 1.1;
  return { net: Math.floor(Math.max(0, g - ins - tax) / 10) * 10, ins: Math.round(ins), tax: Math.round(tax), ...(self && { np: Math.round(np) }) };
}
export const netPay = (gross, t, age) => takeHome(gross, t, age).net;
// 연말정산(2월 월급에 함께): 국세청 2024년 귀속 결과(2026-10 국정감사 제출 자료 보도): 근로자 2,108만 명 가운데 70.5 %가 평균 84만 7천 원 환급,
// 17.9 %가 평균 117만 1천 원 추가 납부, 나머지는 0. 사람마다 고정된 운(seed)으로 갈래를 고르고, 금액은 월급이 평균(월 361만 원,
// 2024 평균 총급여 어림)의 몇 배인지로 0.3 ~ 3배 늘이고 줄임 (추정)
const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 15) >>> 0; };
export const YEAR_END = { m: 2, refund: [.705, 847000], pay: [.179, 1171000], avgGross: 3610000 };
export function yearEnd(gross, seed = '') {
  if (!(gross > 0)) return 0;
  const r = (fnv('ye' + seed) % 10000) / 10000, k = Math.min(3, Math.max(.3, gross / YEAR_END.avgGross));
  return r < YEAR_END.refund[0] ? Math.round(YEAR_END.refund[1] * k / 1000) * 1000 : r < YEAR_END.refund[0] + YEAR_END.pay[0] ? -Math.round(YEAR_END.pay[1] * k / 1000) * 1000 : 0;
}
// 건강보험료 연말정산(4월분 보험료, 국민건강보험공단 2026-04-22: 직장인 1,671만 명 중 1,035만 명(62 %)이 평균 21만 9천 원 추가 납부,
//   355만 명(21 %)이 평균 11만 5천 원 환급, 나머지는 그대로). 추가 납부는 따로 신청하지 않으면 4월부터 10번 나눠 냄(단순화: 모두 10번),
//   환급은 4월 월급에 한 번에. 사람마다 해마다 다른 운, 금액은 세전 월급 / YEAR_END.avgGross 비(0.3~3)로 어림(추정)
export const HI_SETTLE = { m: 4, extra: [.62, 219000], refund: [.21, 115000], split: 10 };
export function hiSettle(gross, seed = '', y = 2026, m = 4) {
  if (!(gross > 0)) return 0;
  const S = HI_SETTLE, y0 = m >= S.m ? y : y - 1, i = (m - S.m + 12) % 12; if (i >= S.split) return 0;
  const r = (fnv('hi' + seed + ':' + y0) % 10000) / 10000, k = Math.min(3, Math.max(.3, gross / YEAR_END.avgGross));
  return r < S.extra[0] ? -Math.round(S.extra[1] * k / S.split / 100) * 100 : i === 0 && r < S.extra[0] + S.refund[0] ? Math.round(S.refund[1] * k / 1000) * 1000 : 0;
}
// 명절 상여금(설날, 추석 앞 월급날에 함께): 경총 2026 추석 휴무 실태조사(5인 이상 601곳, 2026-09-17)로 61 %의 회사가 지급,
// 중소기업중앙회 2026 추석자금 수요조사(2026-09-17)로 정액이면 1인 평균 66만 5천 원, 정률이면 기본급의 37.7 %.
// 회사(사람마다 고정된 운)가 줄지, 정액인지 정률인지를 정하고(반반, 추정), 정률은 세전 월급에 곱함(기본급과 수당 구분 안 함, 단순화).
// 세금과 보험을 떼고 90 %가 들어온다고 어림(추정). 명절 날짜보다 늦지 않은 마지막 월급날에 준다
// 공무원은 명절휴가비: 설날, 추석날 재직이면 모두 월봉급액의 60 %(공무원수당 등에 관한 규정 18조의3, 지방공무원도 같은 조). 월봉급액은 수당을 뺀 봉급표 값이라
//   세전 월 보수의 0.65로 어림(추정)해 0.6 x 0.65 = 0.39. 명절 앞 마지막 보수 지급일(20일, benefitDay)에 줌(기관장이 앞뒤 15일 안에서 정하는 것은 단순화)
export const HOL_BONUS = { share: .61, fixed: 665000, rate: .377, fixedShare: .5, netK: .9, civil: .6 * .65 };
const holMonth = (y, i, pd = payDay) => { const md = LUNAR[y]?.[i]; if (!md) return null; let hm = +md.slice(0, 2), hy = y; const hd = +md.slice(2); if (pd(hy, hm) > hd) { hm--; if (!hm) { hm = 12; hy--; } } return hy * 100 + hm; };
/** 이 달(y, m 1 ~ 12) 월급날에 받는 명절 상여(원, 실수령 어림)와 명절 이름. 없으면 { won: 0, kind: '' } */
export function holBonus(gross, seed = '', y, m, civil = false) {
  const no = { won: 0, kind: '' };
  if (!(gross > 0)) return no;
  let kind = '';
  for (const yy of [y, y + 1]) for (const [i, nm] of [[0, '설날'], [1, '추석']]) if (holMonth(yy, i, civil ? benefitDay : payDay) === y * 100 + m) kind = nm;
  if (!kind) return no;
  if (civil) return { won: Math.round(gross * HOL_BONUS.civil * HOL_BONUS.netK / 1000) * 1000, kind };
  const r = fnv('hb' + seed) % 10000 / 10000;
  if (r >= HOL_BONUS.share) return no;
  const fixed = fnv('hbk' + seed) % 2 === 0;
  const g = fixed ? HOL_BONUS.fixed : gross * HOL_BONUS.rate;
  return { won: Math.round(g * HOL_BONUS.netK / 1000) * 1000, kind };
}
// 근로장려금(정기분, 8월 말 지급; 국세청 2026-08-27 204만 가구, 가구당 약 110만 원): 가구 유형별 연 총급여 구간 [점증 끝, 평탄 끝, 상한, 최대(만 원)].
// 국세청 기준 단독 2,200만 원 미만 최대 165만, 홑벌이 3,200만 미만 285만, 맞벌이 4,400만 미만 330만. 재산 요건과 지난해 소득 기준은 따지지 않음(단순화)
export const EITC = { m: 8, single: [400, 900, 2200, 165], one: [700, 1400, 3200, 285], dual: [800, 1700, 4400, 330] };
/** 연 총급여(만 원)와 가구 유형(single, one, dual)으로 근로장려금(원) */
export function eitc(yearMan, kind = 'single') {
  const E = EITC[kind]; if (!E || !(yearMan > 0) || yearMan >= E[2]) return 0;
  const [a, b, c, mx] = E, v = yearMan < a ? yearMan * mx / a : yearMan < b ? mx : mx - (yearMan - b) * mx / (c - b);
  return Math.round(v * 1e4 / 1000) * 1000;
}
// 자녀장려금(조세특례제한법 100조의27 ~ 29, 근로장려금과 같은 날): 부부 합산 총급여 7,000만 원 미만이고 18세 미만 자녀가 있는 가구, 자녀 한 명에 최대 100만 원.
//   홑벌이(한부모 포함)는 2,100만, 맞벌이는 2,500만 원부터 곧게 줄어 7,000만 원 바로 아래에서 50만 원. 재산은 빚을 빼지 않고 2.4억 원 미만, 1.7억 원부터는 절반만.
//   나이는 지난해에 18세 미만인 날이 있었는지로 보므로 받는 8월에는 18세까지로 둔다. 소득은 지난해가 아니라 올해 값, 자녀세액공제와 겹치는 몫은 빼지 않음(단순화).
export const CTC = { from: { one: 2100, dual: 2500 }, end: 7000, max: 100, min: 50, under: 19 };
/** 연 총급여(만 원), 가구 유형(one, dual), 자녀 나이(없으면 -1)로 자녀 한 명 몫(원) */
export function childCredit(yearMan, kind, childAge) {
  const C = CTC, a = C.from[kind]; if (!a || !(yearMan > 0) || yearMan >= C.end || !(childAge >= 0 && childAge < C.under)) return 0;
  return Math.round((C.max - (C.max - C.min) * Math.max(0, yearMan - a) / (C.end - a)) * 10) * 1000;
}
// 자녀가 있는 가구의 재산 요건: [전액, 절반까지 더한 몫]. 점유 형태별 재산 분포를 찾지 못해, 요건에 든 가구가 자녀장려금을 받은 가구 수와 맞게 고른 추정이다.
//   2026년 8월 66만 가구와 6월 반기 13만 가구(lib/credit-paydays.js) / 18세 미만 자녀가 있는 부부 378만 5천 가구(2025년 하반기 지역별고용조사) = 21 %. 이 모형에서 7,000만 원 미만은 약 30 %.
//   절반만 받는 몫은 가구당 평균 약 99만 원(8월 6,190억과 6월 1,612억 / 79만)에서 자녀 1.6명으로 어림했다.
export const CREDIT_ASSET = { own: [.41, .59], rent: [.88, .96] };
/** 재산 요건으로 받는 몫: 1, .5, 0 (가구마다 고정). tenure: lib/tenure.js 점유 형태 */
export function creditAsset(tenure, seed = '') {
  const [full, half] = CREDIT_ASSET[tenure === '자가' ? 'own' : 'rent'], u = fnv('ctcast' + seed) % 10000 / 10000;
  return u < full ? 1 : u < half ? .5 : 0;
}
// 국민연금 노령연금 받기 시작하는 나이 (국민연금법 부칙, 출생 연도별): 1952년 이전 60, 1953~56 61, 1957~60 62, 1961~64 63, 1965~68 64, 1969년 뒤 65.
// 2026-01 노령연금 평균 월 70만 원(국민연금공단 공표통계, 세계일보 2026-05-06): 65세 전에는 기초연금 없이 이 값(추정)
export const NP_START = [[1952, 60], [1956, 61], [1960, 62], [1964, 63], [1968, 64], [9999, 65]];
export const NP_AVG_MAN = 70;
// 일하면서 받는 연금: [나이부터, 받는 비율, 받는 사람의 월평균(원)]. 2024년 연금통계(국가데이터처, 2026-08-25 발표, 기초연금 포함): 60 ~ 64세 등록 취업자
//   47.0%, 101만 8천 원. 65세 이상 등록 취업자는 82만 7천 원이고, 비율은 취업자 값이 없어 65세 이상 전체 91.2% 를 씀(추정). 149회차
export const WORK_PEN = [[65, .912, 827000], [60, .47, 1018000]];
/** 일하는 사람이 월급과 따로 받는 연금(원/월), 없으면 0. u: 사람마다 고정된 0 ~ 1 수 */
export const workPension = (age, u) => { const r = WORK_PEN.find(p => +age >= p[0]); return !r || u >= r[1] ? 0 : r[0] < 65 ? r[2] : oldPension(u / r[1], r[2]); };
// 65세 이상이 받는 연금은 고르지 않다: 2024년 연금통계 금액 구간 [누적 비율, 아래, 위(만 원)]. 25만 원 미만 3.6, 25 ~ 50 46.7, 50 ~ 100 33.8, 100 ~ 200 9.5,
//   200만 원 이상 6.3%. 평균 73.7만, 중앙값 49.7만 원. 구간 안은 고르게, 맨 위 구간의 끝은 평균이 맞는 312만 원으로 둠(추정). 150회차
export const OLD_PEN = [[.036, 5, 25], [.503, 25, 50], [.841, 50, 100], [.936, 100, 200], [1, 200, 312]];
export const OLD_PEN_MEAN = 737000, OLD_PEN_IDLE = 694000, OLD_PEN_NONE = .088; // 전체 평균, 일하지 않는 사람의 평균(원), 받지 않는 비율
/** 받는 사람 가운데 u(0 ~ 1) 자리의 연금(원/월). mean: 이 집단의 평균에 맞춰 모든 금액을 같은 비로 늘이고 줄임 (추정) */
export const oldPension = (u, mean = OLD_PEN_MEAN) => {
  const i = Math.max(0, OLD_PEN.findIndex(r => u < r[0])), [hi, a, b] = OLD_PEN[i], lo = i ? OLD_PEN[i - 1][0] : 0;
  return Math.round((a + (b - a) * Math.min(1, Math.max(0, (u - lo) / (hi - lo)))) * mean / OLD_PEN_MEAN * 10) * 1000;
};
// 시도별 임금(고용노동부 2026년 4월 시도별 임금, 근로시간 조사, 2026-09-30 발표: 상용근로자 1인당 월 임금총액, 천 원, 특별급여 포함).
//   연령대 평균 임금(god/body.js PAY, 전국)에 이 시도 값 / 전국 값을 곱한다. 연령과 지역 차이가 서로 겹치지 않는다고 본 단순화(추정).
//   키는 lib/kr-life-economy.js REGIONS id(강남권은 서울 값). 광주, 전남은 2026-07 통합 전 4월 값을 따로 씀
export const WAGE_SIDO = { national: 4294, seoul: 4852, gangnam: 4852, busan: 3741, daegu: 3583, incheon: 3899, gwangju: 3567, daejeon: 3850, ulsan: 4545, sejong: 4224, gyeonggi: 4309, gangwon: 3561, chungbuk: 4043, chungnam: 4422, jeonbuk: 3521, jeonnam: 3898, gyeongbuk: 4000, gyeongnam: 4050, jeju: 3408 };
export const wageK = id => (WAGE_SIDO[id] || WAGE_SIDO.national) / WAGE_SIDO.national;
// 65세 이상 일 안 하는 시민의 시도 차이: 2023 노인실태조사 노인 가구소득 가운데 공적이전 25.9, 사적이전 8, 재산 6.7 %. 연금과 기초연금(공적이전)은
//   전국이 같은 제도라 그대로 두고, 사적이전과 재산소득 몫(14.7 / 40.6)만 시도 1인당 가계총처분가능소득 비(2024 지역소득 잠정, 통계표 9, 만원)로
//   움직인다(서울 1.06배, 제주 .96배; 몫을 나눈 방식은 추정)
export const DISP_SIDO = { national: 2782, seoul: 3222, gangnam: 3222, busan: 2616, daegu: 2578, incheon: 2687, gwangju: 2778, daejeon: 2875, ulsan: 3112, sejong: 2838, gyeonggi: 2791, gangwon: 2524, chungbuk: 2655, chungnam: 2561, jeonbuk: 2613, jeonnam: 2680, gyeongbuk: 2486, gyeongnam: 2506, jeju: 2461 };
export const OLD_PRIV = 14.7 / 40.6;
// 가족이 주는 용돈, 생활비(19세 아래 KID_ALLOW, 대학생 STUDENT_ALLOW, 가족과 사는 무직 60만, god/body.js payOf)는 전국 조사 값에 같은 시도 비를
//   그대로 곱한다(부모 살림 비, 추정)
export const dispK = id => (DISP_SIDO[id] || DISP_SIDO.national) / DISP_SIDO.national;
export const oldIncK = id => 1 - OLD_PRIV + OLD_PRIV * (DISP_SIDO[id] || DISP_SIDO.national) / DISP_SIDO.national;
export const npStartAge = by => NP_START.find(([y]) => by <= y)[1];
/** 이 나이(올해 기준)면 국민연금을 받는가 */
export const npOn = (age, t = Date.now()) => Number.isFinite(+age) && +age >= npStartAge(+kstDate(t).slice(0, 4) - +age);
// 주택 재산세(자가만): 7월과 9월에 주택분 절반씩. 서울시 2026-07 주택분 1조 9,545억 원 / 393만 건 = 건당 약 49.7만 원(세계일보 2026-07-16).
// 지역은 생활 경제 모형의 집값 비(rentIdx, 서울 1)로 늘이고 줄임, 집마다 0.5 ~ 1.5배(추정). 월급날에 빠지는 것으로 단순화(실제 기한 7/31, 9/30)
// 주민세 개인분(8월, 세대주, 지방교육세 25% 포함): 서울 6,000원(서울시 2025 고지, 384만 건 221억),
//   다른 곳은 대개 1만 원 + 교육세 2,500원(부산 2025 130만 건 155억으로 건당 약 1.2만, 시군마다 달라 추정)
export const RES_TAX = { m: 8, seoul: 6000, other: 12500 };
export function resTax(regionId, m, head = true) {
  if (m !== RES_TAX.m || !head) return 0;
  return -(regionId === 'seoul' || regionId === 'gangnam' ? RES_TAX.seoul : RES_TAX.other);
}
// 아동수당(아동수당법, 보건복지부): 아이 한 명 월 10만 원, 매달 25일. 나이 상한(미만): 2018-09 6세, 2019-09 7세, 2022-04 8세,
//   2026 9세(4월에 1~3월 소급), 그 뒤 해마다 1세씩 2030 13세 미만(뉴시스 2026-04-23, 2027년부터는 예정). 지역 차등(2026 아동수당법 개정,
//   2026-01분부터): 비수도권 +5,000원, 인구감소지역 우대 49곳 +1만 원, 특별 40곳 +2만 원(수도권 강화, 옹진, 가평, 연천도 우대, 보건복지부
//   정책브리핑 명단). 지역사랑상품권으로 받을 때 더 주는 지자체 몫은 뺌(단순화). 부모급여(2024~): 0세 월 100만, 1세 50만 원(아동수당과 함께)
export const CHILD_ALLOW = { won: 100000, under: [['2018-09', 6], ['2019-09', 7], ['2022-04', 8], ['2026-01', 9], ['2027-01', 10], ['2028-01', 11], ['2029-01', 12], ['2030-01', 13]], nonCap: 5000, cap: ['seoul', 'gangnam', 'gyeonggi', 'incheon'], parent: [1000000, 500000],
  regFrom: '2026-01', pref: 10000, special: 20000,
  // 인구감소지역(행정안전부 지정 89곳) 가운데 아동수당 우대, 특별 지역: '시도 줄임 시군구'
  prefList: '부산 동구,부산 서구,부산 영도구,대구 군위군,대구 남구,대구 서구,인천 강화군,인천 옹진군,경기 가평군,경기 연천군,강원 고성군,강원 삼척시,강원 양양군,강원 영월군,강원 정선군,강원 철원군,강원 태백시,강원 평창군,강원 홍천군,강원 횡성군,충북 옥천군,충북 제천시,충남 공주시,충남 금산군,충남 논산시,충남 보령시,충남 예산군,충남 태안군,전북 김제시,전북 남원시,전북 정읍시,전남 담양군,전남 영광군,전남 영암군,전남 진도군,전남 화순군,경북 고령군,경북 문경시,경북 성주군,경북 안동시,경북 영주시,경북 영천시,경북 울릉군,경북 울진군,경남 거창군,경남 밀양시,경남 산청군,경남 창녕군,경남 함안군',
  specialList: '강원 양구군,강원 화천군,충북 보은군,충북 영동군,충북 괴산군,충북 단양군,충남 부여군,충남 서천군,충남 청양군,전북 고창군,전북 무주군,전북 부안군,전북 순창군,전북 임실군,전북 장수군,전북 진안군,전남 강진군,전남 고흥군,전남 곡성군,전남 구례군,전남 보성군,전남 신안군,전남 완도군,전남 장성군,전남 장흥군,전남 함평군,전남 해남군,경북 봉화군,경북 상주시,경북 영덕군,경북 영양군,경북 의성군,경북 청도군,경북 청송군,경남 고성군,경남 남해군,경남 의령군,경남 하동군,경남 함양군,경남 합천군' };
const CA_PROV = [[/부산/, '부산'], [/대구/, '대구'], [/인천/, '인천'], [/경기/, '경기'], [/강원/, '강원'], [/충청북|충북/, '충북'], [/충청남|충남/, '충남'], [/전라북|전북/, '전북'], [/전라남|전남/, '전남'], [/경상북|경북/, '경북'], [/경상남|경남/, '경남']];
let caSets = null;
/** 사는 곳 글('경상남도 고성군', '전남광주통합특별시 신안군 압해읍' 등)이 인구감소지역 아동수당 어느 쪽인가: 'special' | 'pref' | '' */
export function caDecline(district) {
  const s = String(district || ''), pv = CA_PROV.find(r => r[0].test(s))?.[1];
  if (!pv) return '';
  caSets ??= { special: new Set(CHILD_ALLOW.specialList.split(',')), pref: new Set(CHILD_ALLOW.prefList.split(',')) };
  for (const w of s.split(/\s+/)) if (/[시군구]$/.test(w)) { const k = pv + ' ' + w; if (caSets.special.has(k)) return 'special'; if (caSets.pref.has(k)) return 'pref'; }
  return '';
}
/** 아이 나이 childAge(만), 사는 곳 regionId, 그 달 키 'YYYY-MM', 사는 시군구 글(선택)일 때 한 달 아동수당 + 부모급여(원) */
export function childAllow(childAge, regionId, ym, district = '') {
  if (!(childAge >= 0)) return 0;
  const C = CHILD_ALLOW, u = [...C.under].reverse().find(r => ym >= r[0])?.[1] ?? 0, dk = ym >= C.regFrom ? caDecline(district) : '';
  const a = childAge < u ? C.won + (dk ? C[dk] : ym < C.regFrom || C.cap.includes(regionId) ? 0 : C.nonCap) : 0;
  return a + (C.parent[childAge] || 0);
}
// 재산세가 많은 순위(0 ~ 1): 종합부동산세(holding-tax.js)도 이 순위의 위쪽 집이 낸다. 천 칸 안의 차례는 다른 해시로 채운다
export const propRank = seed => (fnv('pt' + seed) % 1000 + (fnv('ptx' + seed) % 1000) / 1000) / 1000;
export const PROP_TAX = { months: [7, 9], seoulHalf: 497000 };
export function propTax(housingType, rentIdx = 1, seed = '', m) {
  if (!PROP_TAX.months.includes(m) || !/자가/.test(String(housingType || ''))) return 0;
  const k = .5 + (fnv('pt' + seed) % 1000) / 1000;
  return -Math.round(PROP_TAX.seoulHalf * (rentIdx || 1) * k / 1000) * 1000;
}
