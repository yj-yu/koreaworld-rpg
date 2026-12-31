import { termDay } from './sun-times.js';
import { gameNow } from './game-day.js'; // 31차: 날짜 기본값은 게임 날짜 (깃든 몸의 시계가 자정을 넘으면 하루가 지난다, 없으면 실제 날짜)
// 대한민국 공휴일 달력 (전국 공통, 번들 밖, lib/sun-times.js 절기만 씀). 시민 일과, 거리 인파, 등하교, 학원, 밤거리, 뉴스가 같은 달력을 본다.
// 근거: 공휴일에 관한 법률과 관공서의 공휴일에 관한 규정(2026년 개정으로 노동절 5/1, 제헌절 7/17이 공휴일, 둘 다 대체공휴일 적용).
// 대체공휴일 규칙: 설날, 추석 연휴는 일요일이나 다른 공휴일과 겹칠 때, 어린이날, 삼일절, 노동절, 제헌절, 광복절, 개천절, 한글날,
//   부처님오신날, 성탄절은 토요일, 일요일이나 다른 공휴일과 겹칠 때 그다음 첫 평일이 쉬는 날. 신정, 현충일은 대체하지 않는다.
// 음력 날짜(설날, 추석, 부처님오신날)는 한국천문연구원 음양력변환계산 기준. 표 밖의 해는 양력 공휴일만 안다.
// https://astro.kasi.re.kr/kor/life/pageView/8 (평달 1/1, 8/15, 4/8). 장래 휴일은 현행 규칙에 따른 모의 결과.
// 선거일은 정해진 것만 넣는다 (2026 지방선거, 2028 국회의원 총선거). 임시공휴일은 지정될 때 표에 더한다.
// 날짜는 모두 KST. 쉬는 날은 시뮬레이션에서 주말처럼 다룬다 (주말 생활 곡선, 등교 없음). 이것은 단순화이며, 실제로는
//   공휴일에도 일하는 업종이 있다 (citizen-sim.js의 주말 근무 비율이 그대로 적용된다).
const KST = 9 * 36e5, DAY = 864e5;

// [설날, 추석, 부처님오신날] MMDD (음력 1/1, 8/15, 4/8의 양력 날짜, KST)
export const LUNAR = {
  2025: ['0129', '1006', '0505'],
  2026: ['0217', '0925', '0524'],
  2027: ['0207', '0915', '0513'],
  2028: ['0127', '1003', '0502'],
  2029: ['0213', '0922', '0520'],
  2030: ['0203', '0912', '0509'],
  2031: ['0123', '1001', '0528'],
  2032: ['0211', '0919', '0516'],
  2033: ['0131', '0908', '0506'],
  2034: ['0219', '0927', '0525'],
  2035: ['0208', '0916', '0515'],
  2036: ['0128', '1004', '0503'],
  2037: ['0215', '0924', '0522'],
  2038: ['0204', '0913', '0511'],
  2039: ['0124', '1002', '0430'],
  2040: ['0212', '0921', '0518'],
  2041: ['0201', '0910', '0507'],
  2042: ['0122', '0928', '0526'],
  2043: ['0210', '0917', '0516'],
  2044: ['0130', '1005', '0505'],
  2045: ['0217', '0925', '0524'],
  2046: ['0206', '0915', '0513'],
};
// Two observances can share a date, such as Chuseok and National Foundation
// Day on 2028-10-03. Shops, traffic and last trains use the same KST days.
const kDay = t => Math.floor((t + KST) / DAY);
const festivals = new Set();
for (const [year, dates] of Object.entries(LUNAR)) {
  for (const md of dates.slice(0, 2)) festivals.add(Date.UTC(+year, +md.slice(0, 2) - 1, +md.slice(2)) / DAY);
}

export const ELECTIONS = { '2026-06-03': '지방선거일', '2028-04-12': '총선일' };
// [MMDD, 이름, 대체 여부]
const SOLAR = [
  ['0101', '신정', 0], ['0301', '삼일절', 1], ['0501', '노동절', 1], ['0505', '어린이날', 1], ['0606', '현충일', 0],
  ['0717', '제헌절', 1], ['0815', '광복절', 1], ['1003', '개천절', 1], ['1009', '한글날', 1], ['1225', '성탄절', 1],
];
const SINCE = { '0501': 2026, '0717': 2026 }; // 이 해부터 공휴일

const pad = n => String(n).padStart(2, '0');
const keyOf = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const dowOf = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();
const shift = (y, md, k) => { const t = new Date(Date.UTC(y, +md.slice(0, 2) - 1, +md.slice(2)) + k * DAY); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; };

const memo = new Map();
// 한 해의 공휴일 표: Map('YYYY-MM-DD' -> { name, sub: 대체공휴일이면 1 })
export function yearHolidays(y) {
  if (memo.has(y)) return memo.get(y);
  const H = new Map(), list = []; // list: [y, m, d, name, 대체 조건 'we' 토일 | 'sun' 일요일만 | '' 없음]
  for (const [md, nm, s] of SOLAR) if (!SINCE[md] || y >= SINCE[md]) list.push([y, +md.slice(0, 2), +md.slice(2), nm, s ? 'we' : '']);
  const L = LUNAR[y];
  if (L) {
    for (const [i, nm] of [[0, '설날'], [1, '추석']]) for (const k of [-1, 0, 1]) { const [a, b, c] = shift(y, L[i], k); list.push([a, b, c, k ? nm + ' 연휴' : nm, 'sun']); }
    { const [a, b, c] = shift(y, L[2], 0); list.push([a, b, c, '부처님오신날', 'we']); }
  }
  for (const k in ELECTIONS) if (+k.slice(0, 4) === y) list.push([y, +k.slice(5, 7), +k.slice(8), ELECTIONS[k], '']);
  // 먼저 모든 날을 넣고 (같은 날 두 공휴일이면 이름을 잇는다), 겹침과 주말을 본다
  const cnt = new Map();
  for (const [a, b, c, nm] of list) { const k = keyOf(a, b, c); cnt.set(k, (cnt.get(k) || 0) + 1); const h = H.get(k); H.set(k, { name: h ? h.name + ', ' + nm : nm, sub: 0 }); }
  // 한 날에 대체일은 하나 (2028 추석과 개천절이 겹친 10/3은 10/5 하루)
  const subs = [], took = new Set();
  for (const [a, b, c, nm, rule] of list) {
    if (!rule) continue;
    const w = dowOf(a, b, c), k = keyOf(a, b, c), clash = cnt.get(k) > 1;
    if (!(clash || w === 0 || (rule === 'we' && w === 6)) || took.has(k)) continue;
    took.add(k); subs.push([a, b, c, clash ? list.filter(q => keyOf(q[0], q[1], q[2]) === k && q[4] === 'we').map(q => q[3])[0] || nm : nm]);
  }
  // 대체일: 그날 뒤 첫 평일이면서 공휴일이 아닌 날 (설날, 추석 연휴는 연휴가 끝난 다음 날부터 찾는다)
  for (const [a, b, c, nm] of subs) {
    let t = Date.UTC(a, b - 1, c);
    for (let n = 0; n < 10; n++) {
      t += DAY; const d = new Date(t), Y = d.getUTCFullYear(), M = d.getUTCMonth() + 1, Dd = d.getUTCDate(), w = d.getUTCDay(), k = keyOf(Y, M, Dd);
      if (w === 0 || w === 6 || H.has(k)) continue;
      H.set(k, { name: '대체공휴일(' + nm.replace(' 연휴', '') + ')', sub: 1 }); break;
    }
  }
  memo.set(y, H);
  return H;
}

// KST 날짜 (t: ms) -> { y, m, d, wd, key }
export function kstDate(t = gameNow()) {
  const d = new Date(t + KST);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), wd: d.getUTCDay(), key: keyOf(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()) };
}
// 그날 공휴일 { name, sub } 또는 null
export function holidayOf(t = gameNow()) { const k = kstDate(t); return yearHolidays(k.y).get(k.key) || null; }
// 쉬는 날: 토, 일, 공휴일
// 부처님오신날 당일 (같은 날 다른 공휴일과 겹쳐도; 대체공휴일은 아님)
export function isBuddhaDay(t = gameNow()) { return (holidayOf(t)?.name || '').split(', ').includes('부처님오신날'); }
// 종교 명절: 성탄 전야(12/24 19~24시, 성당 밤미사와 교회 전야 예배), 성탄절(9.5~14시 미사, 예배)엔 교회와 성당(k 0), 부처님오신날(9~21시, 봉축 법요식부터 저녁 연등까지)엔 절(k 1). 대체공휴일은 아님
export function holyDay(t = gameNow()) {
  const k = kstDate(t), md = k.m * 100 + k.d;
  return md === 1224 ? { k: 0, w: [19, 24] } : md === 1225 ? { k: 0, w: [9.5, 14] } : isBuddhaDay(t) ? { k: 1, w: [9, 21] } : null;
}
// A check that pins the day with __game.weekday (0 Sunday .. 6 Saturday) gets that day when no time is given.
export function isRestDay(t) { const w = globalThis.__game?.weekday; if (t == null && Number.isInteger(w)) return w % 6 === 0; const k = kstDate(t ?? gameNow()); return k.wd === 0 || k.wd === 6 || yearHolidays(k.y).has(k.key); }
// 월급날: 매달 PAY_DOM일(가장 흔한 날, 추정). 그날이 토, 일, 공휴일이면 앞당겨 그 전 평일에 준다 (많은 회사의 관행, 추정)
export const PAY_DOM = 25;
const payMemo = new Map();
export function payDay(y, m) { // m 1 ~ 12 -> 그달 월급날(일)
  const q = y * 100 + m; let d = payMemo.get(q);
  if (d === undefined) { for (d = PAY_DOM; d > 1 && isRestDay(Date.UTC(y, m - 1, d, 3)); d--); payMemo.set(q, d); }
  return d;
}
export const isPayDay = (t = gameNow()) => { const k = kstDate(t); return k.d === payDay(k.y, k.m); };
// 기초생활보장 급여(생계, 주거) 지급일: 매달 BEN_DOM일, 쉬는 날이면 그 전 평일(국민기초생활 보장법 시행규칙 37조, 금융기관 휴무면 전날)
export const BEN_DOM = 20;
const benMemo = new Map();
export function benefitDay(y, m) { const q = y * 100 + m; let d = benMemo.get(q); if (d === undefined) { for (d = BEN_DOM; d > 1 && isRestDay(Date.UTC(y, m - 1, d, 3)); d--); benMemo.set(q, d); } return d; }
export const isBenefitDay = (t = gameNow()) => { const k = kstDate(t); return k.d === benefitDay(k.y, k.m); };
/** 지난 급여일(20일)부터 지난 날 (당일 0) */
export function daysSinceBenefit(t = gameNow()) { const k = kstDate(t), bd = benefitDay(k.y, k.m); if (k.d >= bd) return k.d - bd; const y = k.m === 1 ? k.y - 1 : k.y, m = k.m === 1 ? 12 : k.m - 1; return dayNo(k.y, k.m, k.d) - dayNo(y, m, benefitDay(y, m)); }
const dayNo = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / DAY);
// 오늘(KST) 다음 월급날까지 남은 날 (월급날 당일은 다음 달 월급날까지, 1 이상)
export function daysToPay(t = gameNow()) {
  const k = kstDate(t), pd = payDay(k.y, k.m);
  if (k.d < pd) return pd - k.d;
  const y = k.m === 12 ? k.y + 1 : k.y, m = k.m === 12 ? 1 : k.m + 1;
  return dayNo(y, m, payDay(y, m)) - dayNo(k.y, k.m, k.d);
}
// 지난 월급날부터 지난 날 (월급날 당일 0)
export function daysSincePay(t = gameNow()) {
  const k = kstDate(t), pd = payDay(k.y, k.m);
  if (k.d >= pd) return k.d - pd;
  const y = k.m === 1 ? k.y - 1 : k.y, m = k.m === 1 ? 12 : k.m - 1;
  return dayNo(k.y, k.m, k.d) - dayNo(y, m, payDay(y, m));
}
// 생활 곡선용 요일 (0 일 .. 6 토). 평일 공휴일은 다음 날도 쉬면 토요일처럼, 아니면 일요일처럼.
//   쉬는 날 앞의 평일은 금요일처럼 (밤거리, 귀가가 늦는 날). 주말은 그대로.
// 설날, 추석 연휴의 날: 2 명절 당일, 1 앞뒤 연휴와 그 대체공휴일, 0 그 밖 (__game.weekday로 요일을 고정한 시험에서는 0)
export function lunarPhase(t = gameNow()) {
  if (Number.isInteger(globalThis.__game?.weekday)) return 0;
  if (festivals.has(kDay(t))) return 2;
  return /설날|추석/.test(holidayOf(t)?.name || '') ? 1 : 0;
}
// 설날, 추석 당일과 다음날 밤: 서울 도시철도 막차 연장(city-interact J.subwayLunar), 수도권 광역전철 심야 연장(props-ext/trains.js). 날짜는 KST 6시에 바뀌게(UTC+3시 날짜, subwayNye와 같은 셈), 요일을 고정한 점검은 false
export function lunarLate(t = gameNow()) {
  if (Number.isInteger(globalThis.__game?.weekday)) return false;
  const serviceDay = kDay(t - 6 * 36e5);
  return festivals.has(serviceDay) || festivals.has(serviceDay - 1);
}
// 설날, 추석 당일 앞 1~3일인가: 장보기 철 (요일을 고정한 점검에서는 false)
export function lunarEve(t = gameNow(), g = globalThis.__game?.weekday) {
  if (Number.isInteger(g)) return false;
  const day = kDay(t);
  for (let n = 1; n <= 3; n++) if (festivals.has(day + n)) return true;
  return false;
}
export function lifeWeekday(t = gameNow()) {
  const k = kstDate(t), rest = isRestDay(t), next = isRestDay(t + DAY);
  if (k.wd === 0 || k.wd === 6) return k.wd;
  if (rest) return next ? 6 : 0;
  return next ? 5 : k.wd;
}
// 시간표와 근무표가 보는 요일: 공휴일은 토요일과 겹쳐도 일요일과 같은 휴일(0), 쉬는 날 앞 평일은 제 요일 그대로.
// The weekday a timetable goes by. lifeWeekday() is about how people spend the day, so a holiday before another day off counts as a Saturday there.
export function tableWeekday(t = gameNow()) { return holidayOf(t) ? 0 : kstDate(t).wd; }

// Urban rail after midnight uses the previous service date until 04:00.
// Noon KST lets the existing night extensions use that date even when the
// device's hour differs from the game. Daily life still rolls over at 00:00.
let metroDate, metroPin, metroInfo;
export function metroService(h, t = gameNow()) {
  const late = h < 4, day = kDay(t) - (late ? 1 : 0);
  const w = globalThis.__game?.weekday;
  const pin = Number.isInteger(w) ? (w + (late ? 6 : 0)) % 7 : null;
  if (day !== metroDate || pin !== metroPin) {
    const noon = day * DAY + 3 * 36e5, wd = pin ?? tableWeekday(noon);
    metroInfo = Object.freeze({ noon, type: wd === 0 ? 'rest' : wd === 6 ? 'sat' : 'wd', lunar: lunarLate(noon) });
    metroDate = day; metroPin = pin;
  }
  return metroInfo;
}

// 앞으로 n일 안의 공휴일 [{ key, name, sub, days }]
export function upcoming(t = gameNow(), n = 30) {
  const out = [];
  for (let i = 0; i <= n; i++) { const tt = t + i * DAY, h = holidayOf(tt); if (h) out.push({ key: kstDate(tt).key, ...h, days: i }); }
  return out;
}

// 학교 방학 (전국 공통 추정, 학교마다 며칠씩 다르다): 초중고 여름 7/22 ~ 8/16 (약 25일, 2026 학부모 조사 평균 3.6주),
//   겨울 1/5 ~ 3/1 (요즘은 1월 초 종업식과 졸업식을 함께 하고 봄방학 없이 3월 개학). 대학 여름 6/21 ~ 8/31, 겨울 12/21 ~ 3/1.
export const BREAKS = { school: [['0722', '0816'], ['0105', '0301']], uni: [['0621', '0831'], ['1221', '1231'], ['0101', '0301']] };
const inBreak = (md, L) => L.some(([a, b]) => md >= a && md <= b);
// 그날 방학인가 (uni: 대학, 아니면 초중고)
export function isSchoolBreak(t = gameNow(), uni = false) {
  const k = kstDate(t); return inBreak(pad(k.m) + pad(k.d), uni ? BREAKS.uni : BREAKS.school);
}
// 여름 휴가철 특별교통대책 기간 (국토교통부, 2026은 7/25 ~ 8/10, 해마다 며칠씩 다름: 다른 해도 같은 날짜로 추정)
export const SUMMER_PEAK = ['0725', '0810'];
export function summerPeak(t = gameNow()) { const k = kstDate(t), md = pad(k.m) + pad(k.d); return md >= SUMMER_PEAK[0] && md <= SUMMER_PEAK[1]; }
// 정월대보름(음력 1월 15일): 설날(LUNAR[y][0]) 14일 뒤. 부럼 깨기, 오곡밥, 달집태우기
export function daeboreum(y) { const s = LUNAR[y]?.[0]; if (!s) return null; const t = new Date(Date.UTC(y, +s.slice(0, 2) - 1, +s.slice(2) + 14)); return pad(t.getUTCMonth() + 1) + pad(t.getUTCDate()); }
export const isDaeboreum = (t = gameNow()) => { const k = kstDate(t); return daeboreum(k.y) === pad(k.m) + pad(k.d); };
// 삼복: 초복은 하지 뒤 셋째 경일(庚日), 중복은 넷째 경일, 말복은 입추 뒤 첫 경일. 경일은 열흘마다 (2026-07-15 경일 기준).
//   하지, 입추 날짜는 lib/sun-times.js termDay(태양 황경). 2026~2028은 한국천문연구원 달력과 같음(시험), 그 밖의 해는 같은 셈(추정)
const GYEONG0 = Date.UTC(2026, 6, 15) / DAY, isGyeong = (y, m, d) => (((Date.UTC(y, m - 1, d) / DAY - GYEONG0) % 10) + 10) % 10 === 0, BOK = new Map();
export function boknal(y) {
  if (BOK.has(y)) return BOK.get(y);
  const hj = +(termDay(y, '하지') || '0621').slice(2), ic = +(termDay(y, '입추') || '0807').slice(2);
  const g = [], out = {}; for (let d = hj; g.length < 4; d++) if (isGyeong(y, 6, d)) g.push(d);
  const day = n => { const t = new Date(Date.UTC(y, 5, n)); return pad(t.getUTCMonth() + 1) + pad(t.getUTCDate()); };
  out.cho = day(g[2]); out.jung = day(g[3]); for (let d = ic; ; d++) if (isGyeong(y, 8, d)) { out.mal = '08' + pad(d); break; }
  BOK.set(y, out); return out;
}
// 오늘(KST)이 복날이면 'cho' | 'jung' | 'mal', 아니면 null
export function bokOf(t = gameNow()) { const k = kstDate(t), md = pad(k.m) + pad(k.d), b = boknal(k.y); return Object.keys(b).find(x => b[x] === md) || null; }
// 음력 날짜(일): 삭(新月) 시각은 Meeus, Astronomical Algorithms 49장 식(주요 보정항, 오차 1분 안팎), 한국 음력은 KST 날짜 기준이라
//   삭이 든 KST 날이 초하루. 2025~2046 설(1일), 부처님오신날(8일), 추석(15일)과 같음(시험). 윤달 여부는 셈하지 않는다
const DR = Math.PI / 180, NM = new Map();
export function newMoon(k) {
  if (NM.has(k)) return NM.get(k);
  const T = k / 1236.85, s = Math.sin, E = 1 - 0.002516 * T - 0.0000074 * T * T, M = (2.5534 + 29.1053567 * k) * DR, Mp = (201.5643 + 385.81693528 * k + 0.0107582 * T * T) * DR, F = (160.7108 + 390.67050284 * k - 0.0016118 * T * T) * DR, O = (124.7746 - 1.56375588 * k) * DR;
  const J = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T - 0.4072 * s(Mp) + 0.17241 * E * s(M) + 0.01608 * s(2 * Mp) + 0.01039 * s(2 * F) + 0.00739 * E * s(Mp - M) - 0.00514 * E * s(Mp + M) + 0.00208 * E * E * s(2 * M) - 0.00111 * s(Mp - 2 * F) - 0.00057 * s(Mp + 2 * F) + 0.00056 * E * s(2 * Mp + M) - 0.00042 * s(3 * Mp) + 0.00042 * E * s(M + 2 * F) + 0.00038 * E * s(M - 2 * F) - 0.00024 * E * s(2 * Mp - M) - 0.00017 * s(O) - 0.00007 * s(Mp + 2 * M) + 0.00004 * s(2 * Mp - 2 * F) + 0.00004 * s(3 * M) + 0.00003 * s(Mp + M - 2 * F) + 0.00003 * s(2 * Mp + 2 * F) - 0.00003 * s(Mp + M + 2 * F) + 0.00003 * s(Mp - M + 2 * F) - 0.00002 * s(Mp - M - 2 * F) - 0.00002 * s(3 * Mp + M) + 0.00002 * s(4 * Mp);
  const t = (J - 2440587.5) * 864e5 - 69e3; NM.set(k, t); return t; // TT에서 UT로(델타T 약 69초)
}
const nmK = t => { const d = kDay(t); let k = Math.floor((t / 864e5 / 365.2425 - 30) * 12.3685) + 1; while (kDay(newMoon(k)) > d) k--; return k; };
export function lunarDay(t = gameNow()) { return kDay(t) - kDay(newMoon(nmK(t))) + 1; }
// 한국천문연구원 '특정 음력일 찾기'의 윤달 초하루 기준. 2033년처럼 중기가 없는
// 달이 여럿일 때도 같은 달 번호를 두 번 쓰는 위치는 한 해에 한 곳뿐이다.
const LEAP_MONTH = { 2025: 6, 2028: 5, 2031: 3, 2033: 11, 2036: 6, 2039: 5, 2042: 2, 2044: 7 };
export function lunarDate(t = gameNow()) {
  const k = nmK(t), d = kDay(t) - kDay(newMoon(k)) + 1;
  const civilYear = new Date(t + KST).getUTCFullYear();
  // The last supported lunar year continues into the next January.
  const y = LUNAR[civilYear] ? civilYear : civilYear - 1;
  const seol = LUNAR[y]?.[0];
  if (!seol) return { m: null, d, leap: false };
  // Count new moons from Seollal. In January or February before Seollal,
  // count back into the previous lunar year, which may have 13 months.
  const first = Date.UTC(y, +seol.slice(0, 2) - 1, +seol.slice(2), 3);
  let offset = k - nmK(first);
  const extra = LEAP_MONTH[offset < 0 ? y - 1 : y];
  const months = extra ? 13 : 12;
  if (offset < 0) offset += months;
  if (offset >= months) return { m: null, d, leap: false };
  return { m: extra && offset >= extra ? offset : offset + 1, d, leap: offset === extra };
}
// 물때: 음력 날짜로 세는 조석 단계(바다타임 물때 안내). 서해는 7물때식, 동해 남해는 8물때식. 'J' 조금(조차 가장 작음), 'M' 무시(서해, 조금 다음 날).
//   음력 1~15일과 16~30일이 같은 차례. 사리(조차 가장 큼)는 대개 서해 7~8물, 남해 동해 7~8물 무렵
export const TIDE_8 = [8, 9, 10, 11, 12, 13, 14, 'J', 1, 2, 3, 4, 5, 6, 7], TIDE_7 = [7, 8, 9, 10, 11, 12, 13, 'J', 'M', 1, 2, 3, 4, 5, 6];
// 서해 쪽(경기, 인천, 충남, 전북, 전남 서쪽 바다): 위도 34.5도 위, 경도 126.95도 서쪽으로 어림(추정)
export const tideWest = (lat, lon) => Number.isFinite(lat) && Number.isFinite(lon) && lat >= 34.5 && lon < 126.95;
export function mulTtae(t = gameNow(), west = false) { return (west ? TIDE_7 : TIDE_8)[(lunarDay(t) - 1) % 15]; }
// 손 없는 날: 음력 끝자리 9, 0인 날(9, 10, 19, 20, 29, 30일). 이사, 혼례 날로 많이 고른다(이사 업체 예약과 요금이 몰림)
export const sonEomneun = (t = gameNow()) => { const l = lunarDay(t); return l % 10 === 9 || l % 10 === 0; };
// 장마 평년(1991~2020 기상청 평년값): 제주 6/19~7/20, 남부 6/23~7/24, 중부 6/25~7/26. 해마다 실제 시작, 끝은 열흘 넘게
//   달라서 이것은 평년 기준 추정. 남부는 부산, 대구, 광주, 울산, 전북, 전남, 경북, 경남. 위도로 물으면 34도 아래 제주, 36.1도 아래 남부(추정)
export const MONSOON = { jeju: ['0619', '0720'], south: ['0623', '0724'], central: ['0625', '0726'] };
const MON_SOUTH = /^(부산|대구|광주|울산|전북|전남|경북|경남)/;
export const monsoonZone = s => typeof s === 'number' ? (Number.isFinite(s) ? (s < 34 ? 'jeju' : s < 36.1 ? 'south' : 'central') : null) : !s ? null : s === '제주' ? 'jeju' : MON_SOUTH.test(s) ? 'south' : 'central';
// 그날(KST)이 그 지역 평년 장마의 시작날 'start', 끝날 'end', 그 사이 'on', 아니면 null
export function monsoonOf(t = gameNow(), s) { const z = monsoonZone(s); if (!z) return null; const k = kstDate(t), md = pad(k.m) + pad(k.d), [a, b] = MONSOON[z]; return md === a ? 'start' : md === b ? 'end' : md > a && md < b ? 'on' : null; }
// 대학수학능력시험일 (교육부 시행 계획 발표: 2026학년도 2025-11-13, 2027학년도 2026-11-19, 2028학년도 2027-11-18). 그날은 관공서와
// 많은 기업이 10시 출근(교육부, 인사혁신처 협조 요청)이라 아침 출근 흐름이 늦어진다
export const SUNEUNG = ['2025-11-13', '2026-11-19', '2027-11-18'];
export function isSuneung(t = gameNow()) { const k = kstDate(t); return SUNEUNG.includes(k.y + '-' + pad(k.m) + '-' + pad(k.d)); }
// 지금 수능일인가: __game.suneung(true/false)가 있으면 그것, __game.weekday로 요일을 정해 둔 점검에서는 아님
export function suneungNow(t = gameNow()) {
  const g = globalThis.__game;
  if (typeof g?.suneung === 'boolean') return g.suneung;
  if (Number.isInteger(g?.weekday)) return false;
  return isSuneung(t);
}
// 수업이 있는 날: 쉬는 날이 아니고 방학도 아님
export const isSchoolDay = (t = gameNow(), uni = false) => !isRestDay(t) && !isSchoolBreak(t, uni);
// 초중고 졸업식, 입학식 날 (추정): 졸업식은 겨울방학(BREAKS.school 둘째 칸) 시작 앞 마지막 이틀 수업일(요즘 많은 학교가 1월 초 학년말에 졸업식),
//   입학식은 3월 2일부터 첫 수업일. 'grad' | 'entr' | null. __game.ceremony('grad'/'entr'/null)가 있으면 그것, 요일을 정해 둔 점검에서는 null
const schoolDay = t => { const w = kstDate(t).wd; return w > 0 && w < 6 && !holidayOf(t); };
export function schoolCeremony(t = gameNow(), g = globalThis.__game) {
  if (g && 'ceremony' in g) return g.ceremony; if (Number.isInteger(g?.weekday)) return null;
  const k = kstDate(t), d0 = Date.UTC(k.y, k.m - 1, k.d, 3), bs = BREAKS.school[1][0], ws = Date.UTC(k.y, +bs.slice(0, 2) - 1, +bs.slice(2), 3);
  let n = 0; for (let x = ws - DAY; n < 2 && x > ws - 10 * DAY; x -= DAY) if (schoolDay(x)) { n++; if (x === d0) return 'grad'; }
  for (let x = Date.UTC(k.y, 2, 2, 3); x < Date.UTC(k.y, 2, 10, 3); x += DAY) if (schoolDay(x)) return x === d0 ? 'entr' : null;
  return null;
}
// 그해 day-of-year(0 = 1월 1일, 게임 시민 시뮬레이션의 day) -> 그날 정오 KST ms
export const dayOfYearMs = (doy, y = kstDate().y) => Date.UTC(y, 0, 1 + doy, 3);
// 지금 방학인가: __game.schoolBreak(true/false)가 있으면 그것, __game.weekday로 요일을 정해 둔 점검에서는 방학 아님
export function breakNow(uni = false) {
  const g = globalThis.__game;
  if (typeof g?.schoolBreak === 'boolean') return g.schoolBreak;
  if (Number.isInteger(g?.weekday)) return false;
  return isSchoolBreak(gameNow(), uni);
}
