// 33차 비평: 야간 근무 시민이 18:11에 시계를 한 번 누르면 이튿날 07:19로 넘어가 운동, 저녁, 출근, 22:30 ~ 06:30 근무가 알림 한 장으로 지나갔다.
//   시계 넘기기(npc-ui.js skipBand)는 다음 시간대 들머리까지 가되, 그 전에 '집을 나서야 하는' 칸(외출, 출근길)이나 근무가 시작되면
//   그 칸 시작 30분(LEAD) 앞에서 멈춘다. 근무 칸을 통째로 넘기려면(근무 중이거나 근무 30분 앞) 한 번 더 확인을 받는다.
//   일과는 [시작 h, 끝 h, 활동, 자리('home', 'work', ...), 붐빔, 실내, 까닭] 행이다. 오늘 일과 뒤에 내일 일과(next, 없으면 오늘 것)를 24시간 밀어 붙여
//   자정 너머의 근무(월요일 0시부터의 야간 근무 끝 부분)도 본다. 오늘 첫 행 앞(어제)은 오늘 마지막 행으로 어림한다 (단순화).
export const LEAD = .5, STEP = .25;
/** 일터에 있는 칸: 근무, 일터에서 먹는 끼니 (출근길은 아님) */
export const atWork = r => !!r && (r[2] === 'work_focus' || r[3] === 'work' && r[2] !== 'commute_transit');
/** 집 밖에 있어야 하는 칸 (집에서 쉬기, 집밥, 집으로 오는 길이 아닌 칸) */
export function leavesHome(r) {
  if (!r) return false;
  if (atWork(r)) return true;
  if (r[2] === 'commute_transit') return r[3] !== 'home';
  return !(r[3] === 'home' && (r[2] === 'home_rest' || r[6] === 'meal_home' || r[6] === 'sleep' || r[6] === 'nap'));
}
const rows = plan => (Array.isArray(plan) ? plan.filter(r => Array.isArray(r) && Number.isFinite(r[0]) && Number.isFinite(r[1])) : []).sort((a, b) => a[0] - b[0]);
/** 오늘과 내일을 이은 시간표: { r(원래 행), s, e(오늘 0시부터 h) } */
function line(plan, next) {
  const a = rows(plan).map(r => ({ r, s: r[0], e: r[1] }));
  return a.concat(rows(next ?? plan).map(r => ({ r, s: r[0] + 24, e: r[1] + 24 })));
}
const joined = (p, q) => !!p && Math.abs(p.e - q.s) < 1e-6;
/** 집을 나서거나 일을 시작하는 행들: { row, at(오늘 0시부터 h, 내일이면 24 넘음), work } (이어지는 근무는 하나로 본다) */
export function departures(plan, next) {
  const L = line(plan, next), out = [], n0 = rows(plan).length;
  for (let i = 0; i < L.length; i++) {
    const x = L[i], p = i ? L[i - 1] : n0 ? { ...L[n0 - 1], e: L[n0 - 1].e - 24 } : null; // 오늘 첫 행 앞은 오늘 마지막 행(어제로 어림)
    const j = joined(p, x), work = atWork(x.r) && !(j && atWork(p.r)), dep = leavesHome(x.r) && !(j && leavesHome(p.r));
    if (work || dep) out.push({ row: x.r, at: x.s, work });
  }
  return out;
}
const at = (L, h) => L.find(x => h >= x.s - 1e-9 && h < x.e - 1e-9);
/** h가 근무 안이면 그 근무 덩어리가 끝나는 시각(오늘 0시부터, 24 넘을 수 있음), 아니면 null */
function blockEnd(L, h) {
  let x = at(L, h); if (!atWork(x?.r)) return null;
  for (let k = 0; k < L.length; k++) { const y = L.find(z => Math.abs(z.s - x.e) < 1e-6); if (!atWork(y?.r)) break; x = y; }
  return x.e;
}
/** 지금(h0) 일하는 중이면 그 근무가 끝나는 시각 (0 ~ 24), 아니면 null */
export const workEnd = (plan, h0, next) => { const e = blockEnd(line(plan, next), h0); return e == null ? null : e % 24; };
/**
 * 시계를 한 번 누를 때 넘길 15분 칸 수.
 * @param plan 오늘 일과
 * @param h0 지금 시각 (0 ~ 24)
 * @param band 시간대 들머리까지의 칸 수 (이만큼이 최대)
 * @param sure 근무를 넘기겠다고 한 번 더 확인했는지
 * @param next 내일 일과 (없으면 오늘 것)
 * @returns {{ n: number, stop?: { row, at, work }, confirm?: { row, end }, work?: { end } }} n 0이고 confirm이 있으면 넘기지 않고 확인을 묻는다
 */
export function skipStop(plan, h0, band, sure = false, next) {
  const max = Math.max(1, band | 0), L = line(plan, next), ev = departures(plan, next).filter(e => e.at > h0 + 1e-9);
  let best = null;
  for (const e of ev) {
    const k = Math.floor((e.at - h0 - LEAD) / STEP + 1e-6);
    if (k >= 1 && k <= max && (!best || k < best.k)) best = { k, e };
  }
  if (best) return { n: best.k, stop: { ...best.e, at: best.e.at % 24 } };
  // 멈출 곳 없이 시간대 끝까지 가면 근무를 지나는가: 지금 근무 중(15분 넘게 남음)이거나 근무가 그 안에 시작된다
  const we = blockEnd(L, h0), inWork = we != null && we - h0 > STEP;
  const soon = !inWork && ev.find(e => e.work && e.at - h0 < max * STEP);
  if (!inWork && !soon) return { n: max };
  const end = inWork ? we : blockEnd(L, soon.at + 1e-6) ?? soon.row[1];
  const row = inWork ? at(L, h0).r : soon.row;
  if (!sure) return { n: 0, confirm: { row, end: end % 24 } };
  return { n: Math.max(1, Math.min(96, Math.ceil((end - h0) / STEP - 1e-6))), work: { end: end % 24 } };
}
