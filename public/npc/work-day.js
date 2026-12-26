// 직장인 하루를 사람마다 다르게 (11차 비평: 모든 직장인이 9:30 출근, 18:30 퇴근, 퇴근 뒤 직장에서 저녁).
// 구운 일과(routines.json, scripts/bake-npc-routines.mjs)는 그대로 두고, 불러올 때 직업 종류와 시민 id로 출근 시각만 옮긴다.
// 단순화(추정): 통계청 생활시간조사(2019, 2024)의 취업자 출근 시각 분포를 크게 본 것이다.
//   생산, 기능, 운전직은 7:30 ~ 8:30 출근, 그중 약 12 %는 밤 근무(22:00 ~ 6:00), 판매, 음식, 서비스는 10:00 ~ 13:00에 시작하는
//   교대(21:00 무렵까지), 사무직은 8:30 ~ 9:30에 사람마다 20분 안팎을 더한다. 일하는 길이(점심 포함)는 구운 일과의 길이를 지킨다.
//   퇴근해 집에 온 뒤의 저녁은 집에서, 60세 이상은 일하는 날 밤 카페에 들르지 않는다.
import { NO_WORKPLACE, SENIOR_JOB } from '../lib/kr-occupation.js';
import { FARM_MONTH } from '../traffic-ext/farm-vehicles.js';
import { lunarPhase, suneungNow } from '../lib/kr-holidays.js';
import { gameNow } from '../lib/game-day.js';
import { hashString } from './core.js';
import { commuteMode, modeCommute } from './commute-time.js';
import { commuteKm, walkCommute, carEvening } from './commute-time.js';
import { suneungPlan } from './suneung-plan.js';
const u01 = (s, k) => (hashString(s + ':' + k) % 10007) / 10007;
const r5 = h => Math.round(h * 12) / 12; // 5분 단위
export const PROD = /생산|조작원|제조|조립|기계|정비|설치|건설|용접|가공|단순 종사|운전|배송|택배|경비|청소|공장|기능원|기사$/;
export const SERV = /판매|매장|음식|조리|주방|서빙|바리스타|바텐더|미용|이용사|계산|점원|가게|사장|숙박|서비스|요리|제빵|상인|소매/;
// 농림어업 직업(ko-personas '기반산업 농림어업'): 해 뜬 뒤 이른 아침 6:00 ~ 7:00에 밭, 논으로 나간다 (추정: 시각 분포 자료는 못 찾음.
//   농촌진흥청 최윤지 외 2006, 2005 농번기 남편 농업노동 하루 9시간 35분으로 긴 낮 일을 본 어림). 밤 근무는 없다
export const FARM_J = /농림어업/, FARM_START = [6, 7];
// 농번기(농기계 달 비율 FARM_MONTH가 FARM_BUSY 이상: 4~6월, 9~11월)에는 농부가 쉬는 날(주말, 공휴일)에도 평일처럼 일한다. 설, 추석 당일은 쉼
//   (추정: 농사일은 작물 일정을 따르고 주말이 따로 없다는 일반 관행, 요일별 농작업 자료는 못 찾음). __game.month(1~12)로 고정 가능
export const FARM_BUSY = .8;
export const farmBusy = (mon, t) => {
  mon ??= t === undefined ? globalThis.__game?.month : undefined;
  mon ??= new Date((t ?? Date.now()) + 9 * 36e5).getUTCMonth() + 1;
  return (FARM_MONTH[mon - 1] ?? 0) >= FARM_BUSY && lunarPhase(t) !== 2;
};
/** 쉬는 날에도 평일 일과를 쓰는 사람(농번기 농부) */
export const restWorks = (n, t) => FARM_J.test(n?.occupation || '') && farmBusy(undefined,t);
export const jobKind = o => (FARM_J.test(o || '') ? 'farm' : PROD.test(o || '') ? 'prod' : SERV.test(o || '') ? 'serv' : 'office');
const MEAL = /^(?:lunch_local|dinner_local|breakfast_local)$/;
export const isMealActivity = activity => MEAL.test(activity);
const DINNER = [18, 22]; // 집 저녁 행을 넣는 시간대: 18시부터, 22시 뒤에 집에 오는 사람에게는 넣지 않는다 (추정)

// Both the live roster and a resumed local resident need the same base
// schedule and home before applying the resident's individual time shift.
export function attachRoutine(c,rt) {
  // 서울도 출퇴근 수단(2025 센서스 표 27)을 고른다. 차와 걷기는 정류장에 서지 않는다.
  // 걷기는 집과 일터 사이 거리로 정한다(가까운 사람만 걷는다, commute-time.js WALK_MAX).
  // 어르신 일자리로 구운 사람은 직업 칸을 바꾼다 (bake-npc-routines.mjs SENIOR_JOB). 일터 앵커와 근무 판정이 같은 값을 읽게 맨 먼저.
  if (rt.jobs?.[c.uuid]) c.occupation = rt.jobs[c.uuid];
  c.commute = commuteMode('서울', ((hashString('cm' + c.uuid) >>> 0) % 997) / 997, commuteKm(rt.homes?.[c.uuid] || c.anchors?.home, c.anchors?.work));
  c.planW = c.plan = modeCommute(varyDay(rt.plans?.[c.uuid], c), c.commute);
  c.planR = modeCommute(rt.plansRest?.[c.uuid], c.commute);
  // 걷는 사람은 걷는 시간만큼 일찍 나서고 늦게 닿는다 (commute-time.js walkCommute).
  if (c.commute === 'walk') { const km = commuteKm(rt.homes?.[c.uuid] || c.anchors?.home, c.anchors?.work); c.planW = c.plan = walkCommute(c.planW, km); c.planR = walkCommute(c.planR, km); }
  // 차로 다니는 사람의 저녁 퇴근길은 아침보다 느린 통행속도만큼 길다 (commute-time.js carEvening).
  if (c.commute === 'car') { c.planW = c.plan = carEvening(c.planW); c.planR = carEvening(c.planR); }
  if (rt.homes?.[c.uuid]) Object.assign(c.anchors.home,rt.homes[c.uuid]);
  // 산행은 이 시민에게 배정한 실제 봉우리를 향한다 (bake-npc-routines.mjs).
  if (rt.hikes?.[c.uuid]) c.anchors.hike = rt.hikes[c.uuid];
  if (rt.hikesRest?.[c.uuid]) c.anchors.hikeR = rt.hikesRest[c.uuid];
  c.rel = rt.rel?.[c.uuid];
  return c;
}

// 붙은 집 쉬기 행 합치기, 길이 0 행 빼기
const tidy = out => { const res = []; for (const r of out) { if (r[1] - r[0] < .01) continue; const p = res.at(-1); if (p && p[2] === r[2] && p[3] === r[3] && p[6] === r[6] && p[2] === 'home_rest') { p[1] = r[1]; continue; } res.push(r); } return res; };
// 날마다 달라지는 일과의 첫걸음: 쉬는 날 산행은 그날의 일부만 간다.
//   구운 일과는 사람마다 평일, 쉬는 날 두 장뿐이라 쉬는 날 산행이 있는 사람은 쉬는 날마다 산에 갔다 (한 달에 8 ~ 9번).
//   산림청 2021년 등산 등 숲길 체험 국민의식 실태조사(보도 수치)에서 가장 흔한 빈도는 한 달에 한두 번(19.5%)이다.
//   HIKE_DAY: 쉬는 날 하루에 산에 가는 몫. 한 달 쉬는 날 약 9일 가운데 2일 (추정).
export const HIKE_DAY = .22;
/** 날짜 키: 한국 날짜. 요일을 고정한 점검(__game.weekday)에서는 null이라 날짜로 가르지 않는다 */
export const dayKey = t => t === undefined && Number.isInteger(globalThis.__game?.weekday) ? null : new Date((t ?? gameNow()) + 9 * 36e5).toISOString().slice(0, 10); // 31차: 게임 날짜
const mll = (a, b) => Math.hypot((a.lat - b.lat) * 111e3, (a.lon - b.lon) * 88.4e3);
const nearStop = (A, limit = 1500) => A?.home && A.shelter && mll(A.home, A.shelter) <= limit ? 'shelter' : 'home';
const homeShop = r => r[2] === 'errand_shop' && r[3] === 'home';
const stationShop = r => homeShop(r) ? [r[0], r[1], r[2], 'shelter', ...r.slice(4)] : r;
/** 쉬는 날 일과를 그날 것으로 (실행 쪽이 쉬는 날 일과를 고르는 자리들이 함께 쓴다) */
export function restPlan(c, key = dayKey(), t) {
  if (restWorks(c, t)) return c.planW;
  let plan = dayPlan(c.planR || c.planW, c, key);
  // 일요일은 주말 근무자의 일부만 일한다 (SUN_WORK). 날짜가 없으면(요일을 고정한 점검) 구운 일과 그대로
  //   평일에 든 공휴일도 일요일처럼 본다 (125회차, 추정: 공휴일 근무 비율 자료는 찾지 못함). 토요일은 주말 근무자 모두 일한다
  if (key != null && weekdayOf(key) !== 6 && sunRests(c)) plan = offFrom(c, plan);
  // 평일처럼 집 가까운 역 주변에서 장을 본다. 실제 역이 없는 지역의 임시 정류장으로 보내지 않는다.
  // 깃든 몸의 장보기 거리(life-spawn.js nearLeisure)도 지킨다. 연 가게는 life-goal.js에서 고른다.
  if (!Array.isArray(c.planR) || !c.anchors?.shelter?.stationId || !plan.some(homeShop)) return plan;
  const limit = c.age >= 65 && !c.anchors.work ? 1000 : 1500;
  return nearStop(c.anchors, limit) === 'shelter' ? plan.map(stationShop) : plan;
}
/** 그날의 일과. dayKey(한국 날짜 문자열)가 없으면(요일을 고정한 점검 등) 그대로 돌려준다. 바뀌지 않는 날은 같은 배열을 돌려준다 */
export function dayPlan(plan, n, dayKey) {
  if (!Array.isArray(plan) || dayKey == null || !plan.some(r => r[2] === 'hike')) return plan;
  if (u01(String(n?.uuid ?? n?.name ?? ''), 'hikeday:' + dayKey) < HIKE_DAY) return plan;
  return tidy(plan.map(r => r[2] === 'hike' ? [r[0], r[1], 'home_rest', 'home', 1, 1, 'home_rest'] : [...r])); // 산에 가지 않는 날은 그 시간에 집에 있다
}
// 쉬는 날(주말, 공휴일)에도 일하는 사람의 평일 휴무. 구운 일과는 평일과 쉬는 날 두 장인데 둘 다 근무가 있는 사람(이름 있는 시민 125명 가운데 13명:
//   운전, 경비, 청소, 판매, 음식점)은 한 주 7일을 일했다 (하루 8시간이면 주 56시간).
//   OFF_DAYS: 그런 사람은 평일 가운데 시민마다 정해진 이틀을 쉰다 (추정: 주 5일 근무로 본 단순화, 교대 주기나 요일별 휴무 자료는 찾지 못함).
//   쉬는 평일의 일과는 평일 일과에서 근무, 출퇴근, 일터 끼니를 집에 있는 것으로 바꾼 것이다 (그날 낮의 나들이는 넣지 않음, 단순화).
export const OFF_DAYS = 2;
// SENIOR_DAYS: 어르신 일자리(공익활동)는 한 달 30시간, 하루 3시간이면 열흘이다. 한 주에 이틀로 둔다 (추정)
export const SENIOR_DAYS = 2;
export const OFF_ERRAND = 1; // 쉬는 평일 장보기 길이(시간, 추정)
// OFF_ONE: 그 가운데 한 주에 하루만 쉬는 사람의 몫. 중소기업중앙회 2024년 소상공인 일과 생활의 균형 실태조사(1,000명, 보도 수치)에서
//   월 휴무일이 7일 이하인 소상공인이 37.1%였다. 소상공인 사업주의 값을 주말 근무자 모두(직원 포함)에게 빌려 쓴 추정이다.
export const OFF_ONE = .371;
// SUN_WORK: 주말에 일하는 사람 가운데 일요일에도 일하는 몫. 2023년 근로환경조사(한국노동연구원 노동리뷰 2025년 3월호 표 4)에서
//   토요일 근무 26.9%, 일요일 근무 10.7%였다. 두 값의 비 0.40을 쓴다 (추정: 일요일에 일하는 사람은 토요일에도 일한다고 본 단순화).
//   일요일을 쉬는 사람은 평일 휴무가 하루 적다 (한 주에 일하는 날 수는 그대로 5일이나 6일).
export const SUN_WORK = .4;
const restWork = c => !!c?.planR?.some(r => r[2] === 'work_focus');
/** 주말에 일하지만 일요일은 쉬는 시민인가 */
export const sunRests = c => restWork(c) && u01(String(c.uuid ?? c.name ?? ''), 'sun') >= SUN_WORK;
/** 이 시민이 한 주에 쉬는 평일 수 (주말에 일하지 않으면 0) */
export const offCount = c => !restWork(c) ? 0 : (u01(String(c.uuid ?? c.name ?? ''), 'off1') < OFF_ONE ? 1 : OFF_DAYS) - sunRests(c);
const weekdayOf = key => new Date(key + 'T00:00:00Z').getUTCDay();
/** 그 날짜가 이 시민의 평일 휴무이면 쉬는 일과, 아니면 null. dayKey가 없으면(요일을 고정한 점검) null */
export function offDay(c, dayKey) {
  const senior = c?.occupation === SENIOR_JOB; // 어르신 일자리: 평일 가운데 SENIOR_DAYS 일만 일한다
  if (dayKey == null || !Array.isArray(c?.planW) || !(senior || c.planR?.some(r => r[2] === 'work_focus'))) return null;
  const wd = weekdayOf(dayKey); if (wd < 1 || wd > 5) return null;
  const id = String(c.uuid ?? c.name ?? ''), a = hashString(id + ':off') % 5, off = senior || offCount(c) ? [a] : []; // 월(0) ~ 금(4). 일요일을 쉬고 엿새 일하는 사람은 평일 휴무가 없다
  for (let i = 1, k = offCount(c); i < k; i++) off.push((a + 1 + hashString(id + ':off' + i) % 4) % 5);
  if (senior ? [a, (a + 1 + hashString(id + ':off1') % 4) % 5].slice(0, SENIOR_DAYS).includes(wd - 1) : !off.includes(wd - 1)) return null;
  return offFrom(c, c.planW);
}
/** 일하는 날 일과에서 근무, 출퇴근, 일터 끼니를 집에 있는 것으로 바꾼 쉬는 날 일과 */
function offFrom(c, src) {
  const out = tidy(src.map(r => r[2] === 'work_focus' || r[2] === 'commute_transit' ? [r[0], r[1], 'home_rest', 'home', 1, 1, 'home_rest']
    : MEAL.test(r[2]) && r[3] === 'work' ? [r[0], r[1], r[6] === 'work_dinner' ? 'dinner_local' : r[2], 'home', 1, 1, 'meal_home'] : [...r]));
  // 쉬는 평일의 장보기: 이 13명은 평일에도 쉬는 날에도 일해 구운 일과에 장보기가 한 번도 없었다 (한 명 빼고). 일하던 시간대 한가운데(11 ~ 15시로 당김)에
  //   OFF_ERRAND 시간 장을 본다. 자리는 roleDay의 장보기와 같다 (집 1.5 km 안 정류장 둘레, 없으면 집 둘레). 그 시간이 통째로 깬 채 집에 있는 칸일 때만 넣는다 (추정)
  const w = src.filter(r => r[2] === 'work_focus');
  if (w.length && !out.some(r => r[2] === 'errand_shop')) {
    const mid = Math.round(Math.min(15, Math.max(11, (w[0][0] + w.at(-1)[1]) / 2 - OFF_ERRAND / 2)) * 4) / 4;
    let t0 = 0, t1 = 0, i = -1;
    // 그 시간에 끼니나 다른 일이 있으면 15분씩 앞뒤로 옮겨 가까운 빈 시간을 찾는다 (10 ~ 19시 안)
    for (let k = 0; k <= 32 && i < 0; k++) {
      t0 = mid + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .25; t1 = t0 + OFF_ERRAND;
      if (t0 >= 10 && t1 <= 19) i = out.findIndex(r => r[0] <= t0 + 1e-6 && r[1] >= t1 - 1e-6 && r[2] === 'home_rest' && r[6] === 'home_rest');
    }
    if (i >= 0) {
      const r = out[i], at = nearStop(c.anchors);
      out.splice(i, 1, [r[0], t0, ...r.slice(2)], [t0, t1, 'errand_shop', at, 1, 0, 'errand_shop'], [t1, r[1], ...r.slice(2)]);
    }
  }
  // 늦게까지 일하던 날도 평일 휴무로 바뀌면 집에서 저녁을 먹을 시간이 생긴다.
  if (!out.some(r => MEAL.test(r[2]) && r[0] >= 16)) addDinner(out, -1);
  return tidy(out);
}
// 식구와 거리 시민이 같은 날짜의 일과를 쓴다. 평일 휴무이면 수능일에도 출근하지 않는다.
export function weekPlan(c, key = dayKey(), exam = key == null ? globalThis.__game?.suneung === true : suneungNow(Date.parse(key))) {
  return offDay(c, key) || (exam && c.planW ? (c.planS ||= suneungPlan(c.planW)) : c.planW || c.plan);
}
// Supply the simulated instant when replaying a different season or lunar holiday.
export function planForDay(c, rest, key = dayKey(), exam, t) {
  return rest ? restPlan(c, key, t) : weekPlan(c, key, exam);
}

// 연이틀 같은 시각에 다른 장소로 갈 수 있다. 전날의 실내 도착 기록은 넘기지 않는다.
export function startDay(residents, arrivals, rest, key, exam) {
  arrivals.clear();
  for (const c of residents) if (c.planW) c.plan = planForDay(c, rest, key, exam);
}

// 사무직 등의 출근 시각 [누적 몫, 시]. 전에는 8시 10분에서 9시 50분 사이 고른 값이라 절반 넘게(54%) 8시대에 집을 나섰다.
//   통계청 통근 근로자 이동 특성 2024(보도 수치)의 출근 6시대 15.7%, 7시대 31.5%, 8시대 28.7%에 맞춘 추정이다 (185회차).
const OFFICE_START = [[0, 7], [.2, 8], [.5, 8.8], [.8, 9.4], [1, 10.5]];
// 출근 시각에 따라 근무 시간을 늘이고 줄이는 정도 (추정: 퇴근 시 분포에 맞춘 값. 주 근무는 평균 0.5시간 는다). STAY_MIN: 줄여도 주 36시간 밑으로 가지 않는 하루
const STAY_MID = 9.2, STAY_TILT = .5, STAY_MAX = .75, STAY_MIN = 8.25;
const LUNCH_TILT = .4, LUNCH_AFTER = 1.5;
// 출근 시각(시) 고르기. 밤 근무는 -1 (아래에서 따로 만든다)
export function startOf(n) {
  const id = String(n?.uuid || n?.displayName || ''), k = jobKind(n?.occupation), a = u01(id, 'a'), b = u01(id, 'b');
  if (k === 'farm') return r5(FARM_START[0] + b * (FARM_START[1] - FARM_START[0]));
  if (k === 'prod') return a < .12 ? -1 : r5(7.5 + b + (u01(id, 'c') - .5) / 3);
  if (k === 'serv') return r5(10 + b * 3);
  let i = 1; while (b > OFFICE_START[i][0]) i++;
  const [p, h] = OFFICE_START[i - 1], [q, g] = OFFICE_START[i];
  return r5(h + (g - h) * (b - p) / (q - p) + (a - .5) / 3);
}

// 밤 근무 하루: 22시 출근, 6시 퇴근, 낮잠 7 ~ 15시 (daily-life sleepPeriod 가 첫 행이 work_focus 이면 낮잠으로 본다)
function night(n, ev) {
  const id = String(n?.uuid || ''), s = 21.5 + Math.round(u01(id, 'n') * 2) / 2; // 21:30 ~ 22:30
  const e = s - 16; // 8시간 + 쉬는 시간
  const rows = [[0, e, 'work_focus', 'work', 1.2, 1, 'work'], [e, e + .75, 'commute_transit', 'home', 1.3, 0, 'commute'],
    [e + .75, e + 1.25, 'breakfast_local', 'home', 1, 1, 'meal_home'], [e + 1.25, 15, 'home_rest', 'home', 1, 1, 'sleep']];
  const mid = (ev || []).filter(r => r[0] >= 15 && r[1] <= s - 1.5 && !MEAL.test(r[2]) && r[2] !== 'cafe_break');
  let t = 15;
  for (const r of mid) { if (r[0] > t) rows.push([t, r[0], 'home_rest', 'home', 1, 1, 'home_rest']); rows.push([...r]); t = r[1]; }
  if (t < s - 1.5) rows.push([t, s - 1.5, 'home_rest', 'home', 1, 1, 'home_rest']);
  rows.push([s - 1.5, s - .75, 'dinner_local', 'home', 1, 1, 'meal_home'], [s - .75, s, 'commute_transit', 'work', 1.3, 0, 'commute'], [s, 24, 'work_focus', 'work', 1.2, 1, 'work']);
  return tidy(rows);
}

// 12차 비평: 일이 없는 사람(무직, 은퇴, 구직 중)에게도 직장 앵커와 '직장에서 점심'이 있었고(택시 앱이 '직장'을 꽂음),
//   장보기 43칸이 모두 자기 집을 가리켰다. 직장 앵커를 지우고 그 칸은 집 가까운 역 둘레(1.5 km 안, 역 앞 상가, 단순화)나 집으로,
//   장보기는 집 가까운 역 둘레 상가로 옮긴다 (실제 가게 하나를 고른 것은 아님, 추정)
export function roleDay(plan, n) {
  const A = n?.anchors;
  if (!Array.isArray(plan) || !A?.home) return plan;
  const near = nearStop(A), idle = !n.sim?.wageMan && NO_WORKPLACE.test(n.occupation || '');
  if (idle) delete A.work;
  if (!idle && !plan.some(homeShop)) return plan;
  return plan.map(r => {
    if (idle && r[3] === 'work') return r[2] === 'work_focus' ? [r[0], r[1], 'home_rest', 'home', 1, 1, 'home_rest'] : [r[0], r[1], r[2], MEAL.test(r[2]) ? near : (A.leisure ? 'leisure' : 'home'), ...r.slice(4)];
    return near === 'shelter' ? stationShop(r) : r;
  });
}

// 일과를 옮긴 뒤 깨어서 집에 있는 첫 30분에 저녁을 넣는다. 양쪽의 빈 행은 호출한 곳의 tidy가 지운다.
function addDinner(out, after) {
  const k = out.findIndex((r, i) => i > after && r[2] === 'home_rest' && r[3] === 'home' &&
    r[6] !== 'sleep' && r[6] !== 'nap' && Math.max(r[0], DINNER[0]) + .5 <= Math.min(r[1], DINNER[1] + .5));
  if (k < 0) return;
  const r = out[k], a = Math.max(r[0], DINNER[0]);
  out.splice(k, 1, [r[0], a, ...r.slice(2)], [a, a + .5, 'dinner_local', 'home', 1, 1, 'meal_home'], [a + .5, r[1], ...r.slice(2)]);
}

// 23차 비평: 일하지 않는 사람은 모두 9:00 수다, 10:30 장보기로 같은 시각에 나갔다(시민 셋이 모두 '10시 반쯤 볼일 보러').
//   낮(8 ~ 21시)의 바깥 일과를 사람마다 -1 ~ +1.5시간(15분 단위) 옮기고 빈 시간은 집에서 쉬기로 채운다 (단순화, 추정: 순서와 길이는 구운 일과 그대로)
export function idleShift(plan, n) {
  const id = String(n?.uuid || n?.displayName || ''), d = Math.round((u01(id, 'i') * 2.5 - 1) * 4) / 4;
  const mv = r => r[2] !== 'home_rest' && r[0] >= 8 && r[1] <= 21;
  if (!d || !plan.some(mv)) return plan;
  const moved = plan.filter(mv).map(r => [r[0] + d, r[1] + d, ...r.slice(2)]), rest = plan.filter(r => !mv(r));
  if (rest.some(r => r[2] !== 'home_rest' && moved.some(m => m[0] < r[1] && r[0] < m[1]))) return plan;
  const out = [];
  for (const r of rest) {
    if (r[2] !== 'home_rest') { out.push([...r]); continue; }
    let cut = [[r[0], r[1]]];
    for (const m of moved) cut = cut.flatMap(([a, b]) => (m[1] <= a || m[0] >= b ? [[a, b]] : [[a, m[0]], [m[1], b]].filter(([x, y]) => y - x > .01)));
    for (const [a, b] of cut) out.push([a, b, ...r.slice(2)]);
  }
  const all = [...out, ...moved].sort((a, b) => a[0] - b[0]), res = [];
  for (const r of all) { const t = res.at(-1)?.[1] ?? 0; if (r[0] > t + .01) res.push([t, r[0], 'home_rest', 'home', 1, 1, 'home_rest']); res.push(r); }
  return tidy(res);
}
// plan: 구운 평일 일과 [시작, 끝, 활동, 앵커, 속도, 실내, 이유]. 일이 없으면 낮 외출 시각만 사람마다 옮긴다
export function varyDay(plan, n) {
  if (!Array.isArray(plan) || !plan.length) return plan;
  plan = roleDay(plan, n);
  const iw = plan.findIndex(r => r[2] === 'work_focus');
  if (iw < 0) return idleShift(plan, n);
  let jw = iw; for (let j = iw; j < plan.length; j++) if (plan[j][2] === 'work_focus') jw = j;
  const w0 = plan[iw][0], w1 = plan[jw][1];
  if (w0 >= 14 || iw === 0) return plan; // 이미 저녁, 밤 근무(바텐더 등)는 그대로
  const c0 = plan[iw - 1]?.[2] === 'commute_transit' ? iw - 1 : iw, c1 = plan[jw + 1]?.[2] === 'commute_transit' ? jw + 1 : jw;
  const age = +n?.age || 40, old = age >= 60;
  const late = r => r[2] === 'cafe_break' && old && r[0] >= 19; // 60세 이상은 일하는 날 밤 카페 대신 집
  // 구운 집 저녁은 퇴근이 늦어지면 5분만 남기도 한다. 집 휴식으로 합쳤다가 실제 귀가 시각에 맞춰 다시 배치한다.
  const ev = tidy(plan.slice(c1 + 1).filter(r => !late(r)).map(r =>
    r[2] === 'dinner_local' && r[3] === 'home' && r[6] === 'meal_home'
      ? [r[0], r[1], 'home_rest', 'home', 1, 1, 'home_rest'] : [...r]));
  const s = startOf(n);
  if (s < 0) return night(n, ev);
  // 늦게까지 일하는 사람(굽기의 LONG_TIME)은 출근이 늦어져도 퇴근길이 23시 45분 전에 끝나는 만큼만 민다 (하루 표는 0시에서 24시까지)
  const d = Math.min(s - w0, Math.max(0, 23.75 - plan[c1][1])), out = [];
  const mid = plan.slice(c0, c1 + 1).map(r => [r[0] + d, r[1] + d, ...r.slice(2)]);
  // 하루 근무(8 ~ 10.5시간)는 출근이 이르면 조금 길고 늦으면 조금 짧다: 출근만 흩어 놓으면 퇴근도 똑같이 흩어져 18시대 퇴근이 16%뿐이었다 (통계 28.5%, 186회차).
  if (w1 - w0 >= 8 && w1 - w0 <= 10.5 && !/^(?:serv|farm|prod)$/.test(jobKind(n?.occupation))) {
    const e = r5(Math.max(-STAY_MAX, Math.min(0, STAY_MIN - w1 + w0), Math.min(STAY_MAX, (STAY_MID - s) * STAY_TILT))), k = jw - c0;
    mid[k][1] += e; for (const r of mid.slice(k + 1)) { r[0] += e; r[1] += e; }
  }
  // 점심은 출근 시각을 따라 옮기지 않는다: 전에는 통째로 밀려 7시 반에 나온 사람이 10시 반에, 11시 반에 나온 사람이 14시 반에 점심을 먹었다 (185회차).
  //   직장 점심은 정오 둘레에 모이고 출근이 이르면 조금 이르게, 늦으면 조금 늦게 먹는다 (LUNCH_TILT, 앞뒤 35분은 추정). 늦은 출근(점심 전에 LUNCH_AFTER시간을 못 채움)은 그대로 민다.
  { const i = mid.findIndex(r => r[6] === 'work_lunch'), a = mid[i - 1], r = mid[i], b = mid[i + 1];
    if (a?.[2] === 'work_focus' && b?.[2] === 'work_focus') {
      const len = r[1] - r[0], t = r5(r[0] - d + Math.max(-7 / 12, Math.min(7 / 12, d * LUNCH_TILT)));
      if (t - a[0] >= LUNCH_AFTER && b[1] - t - len >= .5) { a[1] = r[0] = t; r[1] = b[0] = t + len; }
    } }
  const ms = mid[0][0], me = mid[mid.length - 1][1];
  // 아침: 출근길 앞의 행은 새 출근 시각 앞에 들어가는 것만, 마지막은 출근길 시작까지 늘이거나 줄인다
  for (const r of plan.slice(0, c0)) { if (r[0] >= ms - .25) continue; out.push([r[0], Math.min(r[1], ms), ...r.slice(2)]); }
  if (!out.length) out.push([0, ms, 'home_rest', 'home', 1, 1, 'sleep']);
  out[out.length - 1][1] = ms;
  // 출근이 앞당겨져 잠 행이 출근길에 바로 붙으면 30분 일찍 일어나 챙긴다 (scripts/bake-npc-routines.mjs의 PREP와 같은 값, 추정)
  { const l = out[out.length - 1]; if (l[6] === 'sleep' && ms - .5 > 3) { l[1] = ms - .5; out.push([ms - .5, ms, 'home_rest', 'home', 1, 1, 'home_rest']); } }
  // 생산직, 농사짓는 사람은 출근 전 공원 산책을 하지 않는다 (6, 7시대 출근)
  if (/^(?:prod|farm)$/.test(jobKind(n?.occupation))) for (const r of out) if (r[2] === 'park_leisure') Object.assign(r, { 2: 'home_rest', 3: 'home', 5: 1, 6: r[0] === 0 ? 'sleep' : 'home_rest' });
  out.push(...mid);
  const ci = out.length - 1;
  if (out[ci][2] === 'commute_transit') out[ci][3] = 'home'; // 퇴근길은 집으로
  // 저녁: 퇴근 뒤에 오는 행. 앞당겨졌으면 빈 시간은 집에서, 늦어졌으면 겹친 만큼 자른다
  let t = me, ate = mid.some(r => r[6] === 'work_dinner');
  const A = n?.anchors, nearHome = A?.home ? nearStop(A) : '';
  for (const r of ev) {
    if (r[1] <= t + .08) continue;
    // 빈 시간 뒤가 집에서 쉬는 행이면 그 행을 앞으로 늘인다. 전에는 짧은 빈 행을 따로 넣어, 출근이 앞당겨진 사람은 아래의 "저녁을 거른 하루" 검사가 그 짧은 행을 보고 저녁을 넣지 않았다
    if (r[0] > t + .01) { if (r[2] === 'home_rest' && r[3] === 'home' && r[6] === 'home_rest') r[0] = t; else out.push([t, r[0], 'home_rest', 'home', 1, 1, 'home_rest']); }
    r[0] = Math.max(r[0], t);
    // 집에 온 뒤 끼니는 집에서. 굽기가 외식으로 고른 끼니(이유 lunch_local, scripts/bake-npc-routines.mjs의 MEAL_OUT)만 밖에서 먹되
    //   일터가 아니라 집 근처에서 먹는다 (roleDay와 같은 자리: 집 1.5 km 안의 정류장 둘레, 없으면 집. 깃든 시민은 그 둘레의 연 식당으로 간다. 추정 단순화)
    if (MEAL.test(r[2]) && r[3] === 'work') { if (r[6] === 'lunch_local' && nearHome) r[3] = nearHome; else { r[3] = 'home'; r[5] = 1; r[6] = 'meal_home'; } }
    if (MEAL.test(r[2])) ate = true;
    out.push(r); t = r[1];
  }
  if (t < 24) out.push([t, 24, 'home_rest', 'home', 1, 1, 'home_rest']);
  // 저녁을 거른 하루(늦게 끝나 잘린 경우)는 퇴근 직후 집에서 30분
  //   74회차: (1) 퇴근 직후가 아니라 카페, 운동 같은 나들이가 먼저 오는 사람은 여기서 빠졌다 (일하는 68명 가운데 22명의 저녁에 끼니 행이 없었음).
  //   (2) 일찍 끝나는 사람(단시간 근로)은 퇴근 직후가 13시 45분이어도 그때 "저녁"이 들어갔다 (17시 전 저녁이 7명).
  //   이제 퇴근 뒤 집에 머무는 행 가운데 DINNER[0]시와 DINNER[1]시 사이에 30분이 들어가는 첫 자리에 넣는다. 두 시각은 추정이다.
  if (!ate) addDinner(out, ci);
  // 출근 시각을 옮기다 잘려 30분이 안 되게 남은 나들이(카페, 운동, 산책 등)는 집에 있는 것으로 한다 (오가는 시간보다 짧다, 단순화)
  for (const r of out) if (r[1] - r[0] < .45 && r[1] - r[0] >= .01 && !/^(?:home_rest|commute_transit|work_focus)$/.test(r[2]) && !MEAL.test(r[2])) Object.assign(r, { 2: 'home_rest', 3: 'home', 4: 1, 5: 1, 6: 'home_rest' });
  return tidy(out);
}
