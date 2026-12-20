// 직장인 하루를 사람마다 다르게 (11차 비평: 모든 직장인이 9:30 출근, 18:30 퇴근, 퇴근 뒤 직장에서 저녁).
// 구운 일과(routines.json, scripts/bake-npc-routines.mjs)는 그대로 두고, 불러올 때 직업 종류와 시민 id로 출근 시각만 옮긴다.
// 단순화(추정): 통계청 생활시간조사(2019, 2024)의 취업자 출근 시각 분포를 크게 본 것이다.
//   생산, 기능, 운전직은 7:30 ~ 8:30 출근, 그중 약 12 %는 밤 근무(22:00 ~ 6:00), 판매, 음식, 서비스는 10:00 ~ 13:00에 시작하는
//   교대(21:00 무렵까지), 사무직은 8:30 ~ 9:30에 사람마다 20분 안팎을 더한다. 일하는 길이(점심 포함)는 구운 일과의 길이를 지킨다.
//   퇴근해 집에 온 뒤의 저녁은 집에서, 60세 이상은 일하는 날 밤 카페에 들르지 않는다.
import { NO_WORKPLACE } from '../lib/kr-occupation.js';
import { FARM_MONTH } from '../traffic-ext/farm-vehicles.js';
import { lunarPhase } from '../lib/kr-holidays.js';
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const u01 = (s, k) => (hash(s + ':' + k) % 10007) / 10007;
const r5 = h => Math.round(h * 12) / 12; // 5분 단위
export const PROD = /생산|조작원|제조|조립|기계|정비|설치|건설|용접|가공|단순 종사|운전|배송|택배|경비|청소|공장|기능원|기사$/;
export const SERV = /판매|매장|음식|조리|주방|서빙|바리스타|바텐더|미용|이용사|계산|점원|가게|사장|숙박|서비스|요리|제빵|상인|소매/;
// 농림어업 직업(ko-personas '기반산업 농림어업'): 해 뜬 뒤 이른 아침 6:00 ~ 7:00에 밭, 논으로 나간다 (추정: 시각 분포 자료는 못 찾음.
//   농촌진흥청 최윤지 외 2006, 2005 농번기 남편 농업노동 하루 9시간 35분으로 긴 낮 일을 본 어림). 밤 근무는 없다
export const FARM_J = /농림어업/, FARM_START = [6, 7];
// 농번기(농기계 달 비율 FARM_MONTH가 FARM_BUSY 이상: 4~6월, 9~11월)에는 농부가 쉬는 날(주말, 공휴일)에도 평일처럼 일한다. 설, 추석 당일은 쉼
//   (추정: 농사일은 작물 일정을 따르고 주말이 따로 없다는 일반 관행, 요일별 농작업 자료는 못 찾음). __game.month(1~12)로 고정 가능
export const FARM_BUSY = .8;
export const farmBusy = (mon = globalThis.__game?.month ?? new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1) => (FARM_MONTH[mon - 1] ?? 0) >= FARM_BUSY && lunarPhase() !== 2;
/** 쉬는 날에도 평일 일과를 쓰는 사람(농번기 농부) */
export const restWorks = n => FARM_J.test(n?.occupation || '') && farmBusy();
export const jobKind = o => (FARM_J.test(o || '') ? 'farm' : PROD.test(o || '') ? 'prod' : SERV.test(o || '') ? 'serv' : 'office');
const MEAL = /^(?:lunch_local|dinner_local|breakfast_local)$/;

// 붙은 집 쉬기 행 합치기, 길이 0 행 빼기
const tidy = out => { const res = []; for (const r of out) { if (r[1] - r[0] < .01) continue; const p = res.at(-1); if (p && p[2] === r[2] && p[3] === r[3] && p[6] === r[6] && p[2] === 'home_rest') { p[1] = r[1]; continue; } res.push(r); } return res; };
// 출근 시각(시) 고르기. 밤 근무는 -1 (아래에서 따로 만든다)
export function startOf(n) {
  const id = String(n?.uuid || n?.displayName || ''), k = jobKind(n?.occupation), a = u01(id, 'a'), b = u01(id, 'b');
  if (k === 'farm') return r5(FARM_START[0] + b * (FARM_START[1] - FARM_START[0]));
  if (k === 'prod') return a < .12 ? -1 : r5(7.5 + b + (u01(id, 'c') - .5) / 3);
  if (k === 'serv') return r5(10 + b * 3);
  return r5(8.5 + b + (a - .5) * 2 / 3);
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
const mll = (a, b) => Math.hypot((a.lat - b.lat) * 111e3, (a.lon - b.lon) * 88.4e3);
export function roleDay(plan, n) {
  const A = n?.anchors;
  if (!Array.isArray(plan) || !A?.home) return plan;
  const near = A.shelter && mll(A.home, A.shelter) <= 1500 ? 'shelter' : 'home', idle = !n.sim?.wageMan && NO_WORKPLACE.test(n.occupation || '');
  if (idle) delete A.work;
  if (!idle && !plan.some(r => r[2] === 'errand_shop' && r[3] === 'home')) return plan;
  return plan.map(r => {
    if (idle && r[3] === 'work') return r[2] === 'work_focus' ? [r[0], r[1], 'home_rest', 'home', 1, 1, 'home_rest'] : [r[0], r[1], r[2], MEAL.test(r[2]) ? near : (A.leisure ? 'leisure' : 'home'), ...r.slice(4)];
    if (r[2] === 'errand_shop' && r[3] === 'home' && near !== 'home') return [r[0], r[1], r[2], near, ...r.slice(4)];
    return r;
  });
}

// plan: 구운 평일 일과 [시작, 끝, 활동, 앵커, 속도, 실내, 이유]. 일이 없으면 그대로 돌려준다
export function varyDay(plan, n) {
  if (!Array.isArray(plan) || !plan.length) return plan;
  plan = roleDay(plan, n);
  const iw = plan.findIndex(r => r[2] === 'work_focus');
  if (iw < 0) return plan;
  let jw = iw; for (let j = iw; j < plan.length; j++) if (plan[j][2] === 'work_focus') jw = j;
  const w0 = plan[iw][0], w1 = plan[jw][1];
  if (w0 >= 14 || iw === 0) return plan; // 이미 저녁, 밤 근무(바텐더 등)는 그대로
  const c0 = plan[iw - 1]?.[2] === 'commute_transit' ? iw - 1 : iw, c1 = plan[jw + 1]?.[2] === 'commute_transit' ? jw + 1 : jw;
  const age = +n?.age || 40, old = age >= 60;
  const late = r => r[2] === 'cafe_break' && old && r[0] >= 19; // 60세 이상은 일하는 날 밤 카페 대신 집
  const ev = plan.slice(c1 + 1).filter(r => !late(r));
  const s = startOf(n);
  if (s < 0) return night(n, ev);
  const d = s - w0, out = [];
  const mid = plan.slice(c0, c1 + 1).map(r => [r[0] + d, r[1] + d, ...r.slice(2)]);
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
  let t = me, ate = false;
  for (const r0 of ev) {
    const r = [...r0];
    if (r[1] <= t + .08) continue;
    if (r[0] > t + .01) { out.push([t, r[0], 'home_rest', 'home', 1, 1, 'home_rest']); }
    r[0] = Math.max(r[0], t);
    if (MEAL.test(r[2]) && r[3] === 'work') { r[3] = 'home'; r[5] = 1; r[6] = 'meal_home'; } // 집에 온 뒤 저녁은 집에서
    if (MEAL.test(r[2])) ate = true;
    out.push(r); t = r[1];
  }
  if (t < 24) out.push([t, 24, 'home_rest', 'home', 1, 1, 'home_rest']);
  // 저녁을 거른 하루(늦게 끝나 잘린 경우)는 퇴근 직후 집에서 30분
  if (!ate && me < 22) { const k = ci + 1, r = out[k]; if (r && r[1] - r[0] > .6) { out.splice(k, 0, [r[0], r[0] + .5, 'dinner_local', 'home', 1, 1, 'meal_home']); r[0] += .5; } }
  // 출근 시각을 옮기다 잘려 30분이 안 되게 남은 나들이(카페, 운동, 산책 등)는 집에 있는 것으로 한다 (오가는 시간보다 짧다, 단순화)
  for (const r of out) if (r[1] - r[0] < .45 && r[1] - r[0] >= .01 && !/^(?:home_rest|commute_transit|work_focus)$/.test(r[2]) && !MEAL.test(r[2])) Object.assign(r, { 2: 'home_rest', 3: 'home', 4: 1, 5: 1, 6: 'home_rest' });
  return tidy(out);
}
