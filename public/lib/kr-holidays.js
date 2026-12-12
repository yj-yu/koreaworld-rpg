// 대한민국 공휴일 달력 (전국 공통, 번들 밖, 의존 없음). 시민 일과, 거리 인파, 등하교, 학원, 밤거리, 뉴스가 같은 달력을 본다.
// 근거: 공휴일에 관한 법률과 관공서의 공휴일에 관한 규정(2026년 개정으로 노동절 5/1, 제헌절 7/17이 공휴일, 둘 다 대체공휴일 적용).
// 대체공휴일 규칙: 설날, 추석 연휴는 일요일이나 다른 공휴일과 겹칠 때, 어린이날, 삼일절, 노동절, 제헌절, 광복절, 개천절, 한글날,
//   부처님오신날, 성탄절은 토요일, 일요일이나 다른 공휴일과 겹칠 때 그다음 첫 평일이 쉬는 날. 신정, 현충일은 대체하지 않는다.
// 음력 날짜(설날, 추석, 부처님오신날)는 한국천문연구원 월력요항 기준 표. 표 밖의 해는 양력 공휴일만 안다.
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
};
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
export function kstDate(t = Date.now()) {
  const d = new Date(t + KST);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), wd: d.getUTCDay(), key: keyOf(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()) };
}
// 그날 공휴일 { name, sub } 또는 null
export function holidayOf(t = Date.now()) { const k = kstDate(t); return yearHolidays(k.y).get(k.key) || null; }
// 쉬는 날: 토, 일, 공휴일
export function isRestDay(t = Date.now()) { const k = kstDate(t); return k.wd === 0 || k.wd === 6 || yearHolidays(k.y).has(k.key); }
// 생활 곡선용 요일 (0 일 .. 6 토). 평일 공휴일은 다음 날도 쉬면 토요일처럼, 아니면 일요일처럼.
//   쉬는 날 앞의 평일은 금요일처럼 (밤거리, 귀가가 늦는 날). 주말은 그대로.
// 설날, 추석 연휴의 날: 2 명절 당일, 1 앞뒤 연휴와 그 대체공휴일, 0 그 밖 (__game.weekday로 요일을 고정한 시험에서는 0)
export function lunarPhase(t = Date.now()) {
  if (Number.isInteger(globalThis.__game?.weekday)) return 0;
  const n = holidayOf(t)?.name || '';
  return /^(설날|추석)$/.test(n) ? 2 : /설날|추석/.test(n) ? 1 : 0;
}
export function lifeWeekday(t = Date.now()) {
  const k = kstDate(t), rest = isRestDay(t), next = isRestDay(t + DAY);
  if (k.wd === 0 || k.wd === 6) return k.wd;
  if (rest) return next ? 6 : 0;
  return next ? 5 : k.wd;
}
// 앞으로 n일 안의 공휴일 [{ key, name, sub, days }]
export function upcoming(t = Date.now(), n = 30) {
  const out = [];
  for (let i = 0; i <= n; i++) { const tt = t + i * DAY, h = holidayOf(tt); if (h) out.push({ key: kstDate(tt).key, ...h, days: i }); }
  return out;
}

// 학교 방학 (전국 공통 추정, 학교마다 며칠씩 다르다): 초중고 여름 7/22 ~ 8/16 (약 25일, 2026 학부모 조사 평균 3.6주),
//   겨울 1/5 ~ 3/1 (요즘은 1월 초 종업식과 졸업식을 함께 하고 봄방학 없이 3월 개학). 대학 여름 6/21 ~ 8/31, 겨울 12/21 ~ 3/1.
export const BREAKS = { school: [['0722', '0816'], ['0105', '0301']], uni: [['0621', '0831'], ['1221', '1231'], ['0101', '0301']] };
const inBreak = (md, L) => L.some(([a, b]) => md >= a && md <= b);
// 그날 방학인가 (uni: 대학, 아니면 초중고)
export function isSchoolBreak(t = Date.now(), uni = false) {
  const k = kstDate(t); return inBreak(pad(k.m) + pad(k.d), uni ? BREAKS.uni : BREAKS.school);
}
// 수업이 있는 날: 쉬는 날이 아니고 방학도 아님
export const isSchoolDay = (t = Date.now(), uni = false) => !isRestDay(t) && !isSchoolBreak(t, uni);
// 그해 day-of-year(0 = 1월 1일, 게임 시민 시뮬레이션의 day) -> 그날 정오 KST ms
export const dayOfYearMs = (doy, y = kstDate().y) => Date.UTC(y, 0, 1 + doy, 3);
// 지금 방학인가: __game.schoolBreak(true/false)가 있으면 그것, __game.weekday로 요일을 정해 둔 점검에서는 방학 아님
export function breakNow(uni = false) {
  const g = globalThis.__game;
  if (typeof g?.schoolBreak === 'boolean') return g.schoolBreak;
  if (Number.isInteger(g?.weekday)) return false;
  return isSchoolBreak(Date.now(), uni);
}
