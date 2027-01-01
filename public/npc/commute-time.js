// 지방 시민 출퇴근길 길이: 시민 일과는 서울 시민 묶음에서 구워져 출퇴근길이 30분~1시간(scripts/bake-npc-routines.mjs com, 평균 약 43분)이다.
// 2025 인구주택총조사 표본 표 28 시도별 통근, 통학 평균 소요시간(분)을 서울 값으로 나눈 비로 지방 시민의 출퇴근 행을 줄인다:
//   출근길은 늦게 나서고(집에 더 있음), 퇴근길은 일찍 닿는다(다음 행이 그만큼 앞당겨짐). 서울보다 긴 곳은 없어 늘리지 않음 (모형 추정)
export const COMMUTE_MIN = {
  서울: 40.7, 부산: 32.5, 대구: 30.1, 인천: 39.7, 광주: 28.3, 대전: 29.3, 울산: 25.2, 세종: 29.4, 경기: 38.9,
  강원: 21.6, 충북: 24.5, 충남: 24.4, 전북: 23.1, 전남: 21.3, 경북: 22.0, 경남: 24.3, 제주: 23.4,
};
export const COMMUTE_FLOOR = .2; // 가장 짧은 출퇴근 행(시간): 12분
const mn = h => Math.round(h * 60) / 60; // 분 단위
export const commuteK = sido => (COMMUTE_MIN[sido] ? Math.min(1, COMMUTE_MIN[sido] / COMMUTE_MIN.서울) : 1);
/** plan [시작, 끝, 활동, 앵커, ...] 의 commute_transit 행을 k배로 줄인 새 일과 (k >= 1이면 그대로) */
export function shortCommute(plan, k) {
  if (!Array.isArray(plan) || !(k < 1) || !plan.some(r => r[2] === 'commute_transit')) return plan;
  const out = plan.map(r => r.slice());
  for (let i = 0; i < out.length; i++) {
    const r = out[i]; if (r[2] !== 'commute_transit') continue;
    const L = r[1] - r[0], cut = L - Math.max(Math.min(L, COMMUTE_FLOOR), L * k);
    if (!(cut > 1e-6)) continue;
    const nx = out[i + 1], pv = out[i - 1], toWork = nx && nx[3] === 'work';
    if (toWork && pv && Math.abs(pv[1] - r[0]) < 1e-6) { r[0] = mn(r[0] + cut); pv[1] = r[0]; } // 출근길: 앞 행(집)이 길어짐
    else if (!toWork && nx && Math.abs(nx[0] - r[1]) < 1e-6) { r[1] = mn(r[1] - cut); nx[0] = r[1]; } // 퇴근길: 다음 행이 앞당겨짐
  }
  return out;
}
// 출퇴근 수단: 시민의 출퇴근 행은 앵커가 정류장(shelter)이라 서울처럼 모두 버스, 지하철을 기다린다. 지방은 차로 다니는 사람이 많다
//   (2025 인구주택총조사 표본 표 27 시도별 통근, 통학 이용 교통수단 %: 걸어서 + 자전거, 승용차 + 기타, 대중교통 = 시내버스 + 시외버스
//   + 통근통학차량 + 전철 + 복합수단). 시민마다 해시로 하나를 정해 걷는 사람은 곧장 일터(아침) 또는 집(저녁)으로, 차로 다니는 사람은
//   정류장에 서지 않고 집(아침, 차 타고 떠남) 또는 일터(저녁, 차 타러)에 둔다(실내). 대중교통은 그대로 정류장 (모형 추정)
export const COMMUTE_MODE = { // [걷기, 차, 대중교통]
  서울: [19.4, 24.8, 55.7], 부산: [19.6, 43.5, 36.9], 대구: [18.8, 55.7, 25.5], 인천: [17.8, 47.3, 34.7], 광주: [18.8, 59.5, 21.6],
  대전: [21.9, 55.7, 22.4], 울산: [20.2, 60.8, 18.9], 세종: [24.4, 60.5, 15.0], 경기: [17.5, 49.6, 32.9], 강원: [22.7, 65.8, 11.3],
  충북: [20.2, 65.7, 14.1], 충남: [19.8, 64.5, 15.7], 전북: [21.6, 64.5, 13.8], 전남: [20.1, 66.6, 13.4], 경북: [18.7, 68.3, 12.9],
  경남: [20.0, 62.5, 17.4], 제주: [16.6, 66.2, 17.2],
};
// 걷는 사람은 집과 일터가 가까운 사람이다: 직선 WALK_SURE km 안은 모두 걷고 WALK_MAX km 부터는 아무도 걷지 않는다(사이는 고르게 줄어듦).
//   두 값은 추정: 서울 시민 일과의 일하는 68명에 넣으면 걷는 몫이 20%로 센서스 19.4%와 같다. 거리별 수단 통계는 구하지 못함 (모형 추정)
export const WALK_SURE = 1, WALK_MAX = 2.5;
/** 집과 일터 사이 직선 거리(km). 하나라도 없으면 null */
export const commuteKm = (home, work) => (home?.lat != null && work?.lat != null ? Math.hypot((home.lat - work.lat) * 111, (home.lon - work.lon) * 88.4) : null);
/** 시도와 0..1 운(u)에서 'walk' | 'car' | 'transit' (시도 모르면 'transit': 예전 그대로). km 을 주면 걷기는 거리로, 나머지는 시도의 차와 대중교통 비로 고른다 */
export function commuteMode(sido, u, km) {
  const m = COMMUTE_MODE[sido]; if (!m) return 'transit';
  if (km != null) {
    const w = Math.min(1, Math.max(0, (WALK_MAX - km) / (WALK_MAX - WALK_SURE)));
    if (u < w) return 'walk';
    return (u - w) / (1 - w) * (m[1] + m[2]) < m[1] ? 'car' : 'transit';
  }
  const s = m[0] + m[1] + m[2], v = u * s;
  return v < m[0] ? 'walk' : v < m[0] + m[1] ? 'car' : 'transit';
}
/** 출퇴근 행(commute_transit)의 앵커를 수단에 맞춘 새 일과. transit이면 그대로 */
export function modeCommute(plan, mode) {
  if (!Array.isArray(plan) || mode === 'transit' || !plan.some(r => r[2] === 'commute_transit' && r[3] === 'shelter')) return plan;
  return plan.map((r, i) => {
    if (r[2] !== 'commute_transit' || r[3] !== 'shelter') return r;
    const toWork = plan[i + 1]?.[3] === 'work';
    return mode === 'walk' ? [r[0], r[1], r[2], toWork ? 'work' : 'home', ...r.slice(4)] : [r[0], r[1], r[2], toWork ? 'home' : 'work', r[4], 1, ...r.slice(6)];
  });
}
// 걷는 사람의 출퇴근길 길이: 굽기의 통근 시간은 대중교통 기준(15분 + 직선거리 / 시속 17 km)이라 직선 2 km를 15분에 걷게 된다.
//   걷는 시간 = 직선거리 x WALK_DETOUR / WALK_KMH (추정: 길은 직선의 1.3배, 걸음은 시속 4.5 km). 이보다 짧은 출퇴근 행은
//   출근길은 일찍 나서고(앞의 집 행이 짧아짐), 퇴근길은 늦게 닿게(다음 행이 짧아짐) 늘린다. 잠 행, 일어나서 나서기까지의 30분(굽기의 PREP), 다음 행의 마지막 15분은 건드리지 않는다 (모형 추정)
export const WALK_KMH = 4.5, WALK_DETOUR = 1.3, WALK_PREP = .5;
export const walkHours = km => km * WALK_DETOUR / WALK_KMH;
/** 걷는 사람의 출퇴근 행을 걷는 시간만큼 늘린 새 일과 (늘릴 것이 없으면 그대로) */
export function walkCommute(plan, km) {
  if (!Array.isArray(plan) || !(km > 0)) return plan;
  const need = walkHours(km); let out = plan;
  for (let i = 0; i < plan.length; i++) {
    if (plan[i][2] !== 'commute_transit' || need - (plan[i][1] - plan[i][0]) < 1 / 60) continue;
    if (out === plan) out = plan.map(r => r.slice());
    const r = out[i], nx = out[i + 1], pv = out[i - 1], toWork = nx && nx[3] === 'work', add = need - (r[1] - r[0]);
    if (toWork) { if (pv && pv[6] !== 'sleep' && Math.abs(pv[1] - r[0]) < 1e-6) { r[0] = Math.min(r[0], mn(Math.max(pv[0] + WALK_PREP, r[0] - add))); pv[1] = r[0]; } }
    else if (nx && Math.abs(nx[0] - r[1]) < 1e-6) { r[1] = Math.max(r[1], mn(Math.min(nx[1] - .25, r[1] + add))); nx[0] = r[1]; }
  }
  return out;
}
// 차로 퇴근하는 길은 아침보다 느리다: 2024년 서울 차량 통행속도는 평일 7시에서 9시 시속 22.8 km, 18시에서 20시 시속 19.9 km (서울시 발표).
//   굽기의 통근 시간(15분 + 직선거리 / 시속 17 km)은 아침 속도와 맞으므로(길이 직선의 1.3배일 때 도로 위 시속 22.1 km),
//   차로 다니는 사람이 CAR_EVE 시간대에 나서는 퇴근길은 고정 15분(추정)을 뺀 달리는 시간을 두 속도의 비만큼 늘린다. 다음 행의 마지막 15분은 남긴다 (모형 추정)
export const CAR_AM_KMH = 22.8, CAR_PM_KMH = 19.9, CAR_EVE = [17.5, 20], CAR_FIXED = .25;
/** 차로 다니는 사람의 저녁 퇴근길을 늘린 새 일과 (늘릴 것이 없으면 그대로) */
export function carEvening(plan) {
  if (!Array.isArray(plan)) return plan;
  let out = plan;
  for (let i = 0; i < plan.length; i++) {
    const p = plan[i], q = plan[i + 1];
    if (p[2] !== 'commute_transit' || !q || q[3] === 'work' || p[0] < CAR_EVE[0] || p[0] >= CAR_EVE[1] || Math.abs(q[0] - p[1]) > 1e-6) continue;
    const add = Math.max(0, p[1] - p[0] - CAR_FIXED) * (CAR_AM_KMH / CAR_PM_KMH - 1); if (add < 1 / 60) continue;
    const end = mn(Math.min(q[1] - .25, p[1] + add)); if (!(end > p[1])) continue;
    if (out === plan) out = plan.map(r => r.slice());
    out[i][1] = end; out[i + 1][0] = end;
  }
  return out;
}
