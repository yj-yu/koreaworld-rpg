// 일과 보상 (12차 비평: 모든 일과가 똑같이 +40 XP, +2,000원이라 6시간 근무와 이웃 수다가 같은 돈이었다).
// 모형 추정이며 실제 임금 명세가 아니다.
//   일: 일 칸 동안 실제로 직장 둘레(150 m)에 있던 게임 시간 x 시급. 출근해 도착만 하고 떠나면 그만큼만 받는다.
//   시급: 그 몸의 월 임금(god/body.js payOf: 연령대 평균 임금 x 시도 임금 비, 지갑과 같은 기준) / 209시간(주 40시간과 주휴, 월 소정근로시간)
//     x 직업 대분류 비(고용노동부 고용형태별근로실태조사의 직업별 시간당 임금을 크게 본 어림, 추정). 그 날 최저임금(MIN_WAGES, 2027년부터 10,700원) 아래로 내리지 않는다.
//   돈 흐름: 일한 몫은 근무가 끝날 때 지갑에 들어오고, 다음 월급날 실수령에서 먼저 받은 몫으로 빠진다
//     (god/body.js settleWallet adv, 저장 칸 seoulworld-rpg.wage.v1). 그래서 월급을 두 번 받지 않는다.
//   여가, 이웃 만남, 출퇴근, 집에서 쉬기: 경험치만, 돈 0원. 식사, 카페, 장보기: 가게에서 낸 값 그대로(결제 때 이미 지갑에서 나감).
import { payOf, IND_PAY, SELF, jobPayK } from '../god/body.js';
import { earns, SENIOR_JOB, SENIOR_JOB_PAY, SENIOR_JOB_H } from '../lib/kr-occupation.js';
export { NOJOB } from '../lib/kr-occupation.js';
import { holidayOf } from '../lib/kr-holidays.js';

export const MIN_WAGE = 10320, MONTH_H = 209, NEAR_WORK = 150;
// 최저임금 고시(한국 날짜부터): 2026 10,320원, 2027 10,700원(고용노동부 고시 2026-08-05, economy/econ-core.js LAW와 같은 값)
export const MIN_WAGES = [['2026-01-01', 10320], ['2027-01-01', 10700]];
export const minWageAt = (t = Date.now()) => { const d = new Date(t + 9 * 36e5).toISOString().slice(0, 10); return [...MIN_WAGES].reverse().find(([f]) => d >= f)?.[1] ?? MIN_WAGE; };
// 업종만 아는 사람의 직업 대분류별 시간당 임금 비(전체 평균 1, 추정). 앞에서부터 먼저 맞는 것
const OCC = [[/관리자|임원|대표이사/, 1.9], [/판매|영업|계산원|점원|모집인|설계사|텔레마케터/, .8], [/단순|경비|청소|포장|배달|운반|가사|돌봄|주차/, .6],
  [/음식|조리|서빙|바텐더|바리스타|미용|숙박|여행|서비스/, .65], [/변호사|의사|약사|회계사|교수|교사|연구원|개발|프로그래머|기술자|전문가|엔지니어|관제사|컨설턴트|보안/, 1.3],
  [/사무|비서|경리|총무|상담원|접수|행정|부사관|공무원/, 1.1], [/운전|조작원|장치조작|조립|기계|정비|설치/, .9], [/기능|기사|용접|건설/, .95]];
export function hourly(n, at) {
  const mw = minWageAt(at); if (!n) return mw;
  if (!earns(n)) return 0;
  /* 어르신 일자리(공익활동)는 임금이 아니라 활동비다: 월 활동비를 월 활동 시간으로 나눈 값이고, 최저임금이나 기존 노후소득과 묶지 않는다 (추정) */
  if (n.occupation === SENIOR_JOB) return Math.round(SENIOR_JOB_PAY * 1e4 / SENIOR_JOB_H / 10) * 10;
  /* '음식숙박 서비스'처럼 산업 이름이 앞에 오면 월급에 이미 산업 비가 있어서 직업 비는 뒤의 직업 대분류만 본다(산업 낱말로 두 번 깎지 않게) */
  const o = String(n.occupation || ''), w = o.split(' '), job = IND_PAY[w[0]] && w.length > 1 ? w.slice(1).join(' ') : o;
  const k = job === o && jobPayK(n) !== 1 ? 1 : OCC.find(([re]) => re.test(job))?.[1] ?? 1; /* 월급에 직업 비가 이미 있으면 두 번 곱하지 않는다 */
  const won = Math.round(payOf(n, at) * 1e4 / MONTH_H * k / 10) * 10;
  return SELF.test(o) ? won : Math.max(mw, won); /* 가게 사장에게는 최저임금이 없다: 적게 버는 가게는 시간당으로도 적다 */
}
// 예전 저장은 시각을 소수 셋째 자리까지 반올림했다. 경계를 가로지를 때만 최대 1.8초의 오차를 허용한다.
const EDGE = .000500001;
function periods(iv) {
  const out = [];
  for (const [x, y] of iv.slice().sort((a, b) => a[0] - b[0])) {
    const last = out.at(-1);
    if (last && x <= last[1]) last[1] = Math.max(last[1], y);
    else out.push([x, y]);
  }
  return out;
}
// 일 칸 동안 직장 둘레에 있던 시간 쌓기. 시계가 크게 뛴 것(택시, 지하철로 건너뛴 시간)은 넣지 않는다
//   13차 비평: 같은 몸으로 같은 근무에 다시 깃들면 같은 시간을 또 받았다. wk.pd(그날 이미 받은 [시작, 끝] 시각들) 안의 시간은 넣지 않고,
//   새로 넣은 시간은 wk.iv에 [시작, 끝]으로 모아 받을 때 몸의 임금 칸에 적는다
export function accrue(wk, h, maxH) {
  let a = wk.h;
  wk.h = h;
  if (!Number.isFinite(a)) return wk;
  const end = h < a ? h + 24 : h;
  if (!(end > a && end - a <= 2.5)) return wk;
  const paid = wk.pd || [], iv = wk.iv ||= [];
  const cap = maxH - paid.reduce((s, [x, y]) => s + (y - x), 0);
  // 같은 근무 안에서 시계를 돌렸다면 아직 정산하지 않은 시간도 뺀다.
  const rewind = iv.length && iv.at(-1)[1] > a;
  const skip = rewind ? periods([...paid, ...iv]) : paid;
  function credit(to) {
    const add = Math.min(to - a, cap - wk.hrs);
    if (!(add > 0)) return;
    wk.hrs += add;
    const last = iv.at(-1);
    if (last && Math.abs(last[1] - a) < 1e-6) last[1] = a + add;
    else iv.push([a, a + add]);
  }
  // 한 번 갱신할 때 이미 지급한 여러 구간을 지나칠 수 있다. 그 사이 빈 구간만 더한다.
  for (const [x, y] of skip) {
    if (y <= a) continue;
    if (x >= end) break;
    if (x - a > EDGE) credit(x);
    a = end - y <= EDGE ? end : y;
    if (a >= end) break;
  }
  credit(end);
  if (rewind) wk.iv = periods(iv);
  return wk;
}
export const XP = { work_focus: 10, commute_transit: 15, home_rest: 10, social_chat: 35, cafe_break: 20, lunch_local: 20, breakfast_local: 20, dinner_local: 20, errand_shop: 25 };
// 한 일과 칸을 마쳤을 때: { xp, won, t: 알림 틀(한국어, en.json에 영어), a: 채울 값 }
export function slotReward(act, { name = '', place = '', price = 0, manual = false } = {}) {
  const xp = XP[act] ?? 25, w = Math.max(0, Math.round(price) || 0);
  if (act === 'work_focus') return { xp, won: 0, t: '💼 {0} 출근 ✓ 직장에 머문 시간만큼 임금이 쌓여요 (모형 추정)', a: [place] };
  if (w) return { xp, won: 0, t: '{0} 완료, {1} (+{2} XP, {3}원 결제)', a: [name, place, xp, w.toLocaleString()] };
  return { xp, won: 0, t: manual ? '{0} 완료, {1} (+{2} XP)' : '{0} 완료, {1} 도착 (+{2} XP)', a: [name, place, xp] };
}
// 근무가 끝났을 때 받는 몫
// 야간근로 가산(근로기준법 56조 3항): 22시부터 다음 날 6시 사이 일한 시간은 통상임금의 50 %를 더 준다.
//   5인 미만 사업장은 적용 제외(11조)지만 시민의 사업장 규모를 몰라 모두 준다(단순화, 추정). iv: 일한 [시작, 끝] 게임 시각(24 넘으면 다음 날)
export const NIGHT_PAY = { from: 22, to: 30, add: .5 };
export const nightHours = (iv = []) => {
  let s = 0;
  for (const [x, y] of iv) for (const o of [-24, 0, 24]) s += Math.max(0, Math.min(y, NIGHT_PAY.to + o) - Math.max(x, NIGHT_PAY.from + o));
  return s;
};
// 휴일근로 가산(근로기준법 56조 2항): 공휴일(관공서 공휴일, 대체공휴일, 선거일; 5인 이상 사업장은 2022년부터 유급휴일)에 일하면
//   8시간까지 50 %, 넘는 시간은 100 % 더. 일요일은 시민마다 주휴일이 달라 넣지 않음(단순화). 야간 가산과 겹치면 둘 다
export const HOL_PAY = { upTo: 8, add: .5, over: 1 };
const holNow = () => !Number.isInteger(globalThis.__game?.weekday) && !!holidayOf(); /* 요일을 고정한 시험 판은 공휴일 아님 */
// 연장근로 가산(56조 1항): 하루 8시간을 넘긴 시간은 50 % 더. prevH는 이 게임 하루에 이미 받은 근무 시간(dayPaidH, 점심으로 나뉜 근무를 이어 셈).
//   공휴일에 8시간을 넘긴 몫은 휴일 가산 100 %가 이미 연장을 품어 따로 더하지 않음. 5인 미만 사업장 제외는 단순화로 뺌
export const OT_PAY = { day: 8, add: .5 };
// 명시적으로 지난 날을 재생할 때만 그 시점의 한국 날짜를 쓴다.
// 가게 사장(자영업자)은 근로기준법의 근로자가 아니라 야간, 휴일, 연장 가산이 없다(가게에서 번 몫을 시간으로 나눈 어림만)
export function workPay(n, hrs, iv, hol, prevH = 0, at) {
  if (hol === undefined) hol = at === undefined ? holNow() : !!holidayOf(at);
  /* 가게 사장과 어르신 일자리 활동비에는 야간, 휴일, 연장 가산이 없다 */
  const own = SELF.test(n?.occupation || '') || n?.occupation === SENIOR_JOB; if (own) { hol = false; iv = []; prevH = -1e9; }
  const r = hourly(n, at), h = Math.round(hrs * 4) / 4, nh = Math.min(h, Math.round(nightHours(iv) * 4) / 4), p0 = own ? -1e9 : Math.max(0, +prevH || 0);
  const hx = hol ? HOL_PAY.add * Math.min(h, Math.max(0, HOL_PAY.upTo - p0)) + HOL_PAY.over * Math.min(h, Math.max(0, p0 + h - HOL_PAY.upTo)) : 0;
  const ot = hol ? 0 : Math.min(h, Math.max(0, p0 + h - OT_PAY.day)), won = Math.round((h + NIGHT_PAY.add * nh + hx + OT_PAY.add * ot) * r / 10) * 10;
  const t = ot > 0 ? (nh > 0 ? '💼 근무 {0}시간 끝, {1}: +{2}원, +{3} XP (시급 {4}원, 하루 8시간 넘긴 {6}시간과 밤 10시~아침 6시 {5}시간 가산, 모형 추정)' : '💼 근무 {0}시간 끝, {1}: +{2}원, +{3} XP (시급 {4}원, 하루 8시간 넘긴 {6}시간은 50 % 더, 모형 추정)')
    : hol && nh > 0 ? '💼 근무 {0}시간 끝, {1}: +{2}원, +{3} XP (시급 {4}원, 공휴일 근무와 밤 10시~아침 6시 {5}시간 가산, 모형 추정)'
    : hol ? '💼 근무 {0}시간 끝, {1}: +{2}원, +{3} XP (시급 {4}원, 공휴일 근무라 50 % 더, 모형 추정)'
    : nh > 0 ? '💼 근무 {0}시간 끝, {1}: +{2}원, +{3} XP (시급 {4}원, 밤 10시~아침 6시 {5}시간은 50 % 더, 모형 추정)' : '💼 근무 {0}시간 끝, {1}: +{2}원, +{3} XP (시급 {4}원, 모형 추정)';
  return { won, xp: 10 + Math.round(h * 8), h, nh, ot, hol: !!hol, rate: r, t };
}
// 깃들어 번 임금을 몸의 저장 칸에 적는다 (다음 월급날 실수령에서 뺌)
export const WAGE_KEY = 'seoulworld-rpg.wage.v1';
const rdW = ls => { try { return JSON.parse(ls.getItem(WAGE_KEY) || '{}') || {}; } catch { return {}; } };
// paid: 이 몸이 이번 게임 하루에 일 칸(k)마다 이미 받은 [시작, 끝] 시각들. 게임 시계가 자정을 넘기면 newWageDay로 비운다
export function noteAdvance(won, ls = globalThis.localStorage, k, iv) {
  if (!(won > 0) || !ls) return;
  const o = rdW(ls); o.adv = (o.adv || 0) + won;
  if (k != null && iv?.length) { const p = o.paid ||= {}; p[k] = periods([...(p[k] || []), ...iv]); }
  try { ls.setItem(WAGE_KEY, JSON.stringify(o)); } catch {}
}
export const paidIv = (k, ls = globalThis.localStorage) => periods((ls && rdW(ls).paid?.[k]) || []);
/** 이 게임 하루에 이미 임금을 받은 근무 시간(모든 일 칸 합) */
export const dayPaidH = (ls = globalThis.localStorage) => { const p = (ls && rdW(ls).paid) || {}; let s = 0; for (const k in p) for (const [x, y] of periods(p[k] || [])) s += y - x; return s; };
export function newWageDay(ls = globalThis.localStorage) {
  const o = ls && rdW(ls); if (!o?.paid) return;
  delete o.paid; try { ls.setItem(WAGE_KEY, JSON.stringify(o)); } catch {}
}
