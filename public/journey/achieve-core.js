// 여행 업적 요약 (DOM 없음, node 테스트 가능): 지역 여행 놀이마다 모은 수와 전체 수로 배지 단계와 막대, 그리고 가장 가까운
// 아직 못 한 것 하나(다음 추천). 새로 세는 것은 없음: 값은 city-discovery 가 각 모듈의 progress 에서 넘김
// 배지: ⬜ 아직, 🥉 하나 이상, 🥈 절반 이상, 🥇 목표 달성(목표 goal 이 따로 있으면 그것, 없으면 전부)
export const TIERS = ['⬜', '🥉', '🥈', '🥇'];
export function tier(got, n, goal = n) {
  const g = Math.max(1, Math.min(goal || n, n || 1));
  return got >= g ? 3 : got * 2 >= g ? 2 : got > 0 ? 1 : 0;
}
// cats: [{ key, icon, name, got, n, goal? }] → 막대 비율(0..1, 목표 기준), 배지, 전체(금 배지 수, 평균 비율)
export function summarize(cats) {
  const rows = cats.filter(c => c.n > 0).map(c => {
    const goal = Math.min(c.goal || c.n, c.n), t = tier(c.got, c.n, goal);
    return { ...c, goal, frac: Math.min(1, c.got / goal), tier: t, badge: TIERS[t] };
  });
  const gold = rows.filter(r => r.tier === 3).length, frac = rows.length ? rows.reduce((s, r) => s + r.frac, 0) / rows.length : 0;
  return { rows, gold, total: rows.length, pct: Math.round(frac * 100) };
}
// cands: [{ key, icon, label, x, z }] 중 (x, z)에서 가장 가까운 것. 지금 진행 중인 것(tour 처럼 prefer: true)은 거리와 상관없이 먼저
export function suggest(cands, x, z) {
  let b = null, bd = Infinity;
  for (const c of cands) {
    if (!c || !Number.isFinite(c.x) || !Number.isFinite(c.z)) continue;
    const d = Math.hypot(c.x - x, c.z - z) - (c.prefer ? 1e9 : 0);
    if (d < bd) { bd = d; b = c; }
  }
  return b && { ...b, d: Math.hypot(b.x - x, b.z - z) };
}
// HTML 막대 한 줄(카드 설명 안, 이름은 따로 감싸 영어 화면 번역이 맞게)
// 좁은 칸(J 창 카드 약 207 px)에서도 숫자가 막대 위로 밀리지 않게: 배지, 아이콘, 이름, 숫자를 한 줄(ach-h, flex)에 두고 이름만 줄임표로 줄임,
// 숫자는 오른쪽에 고정(줄바꿈 없음), 막대는 그 아래 따로
export const barHtml = r => `<div class="ach-row"><div class="ach-h"><b>${r.badge}</b> ${r.icon} <span>${r.name}</span> <em>${r.got}/${r.goal}</em></div><div class="ach-bar"><i style="width:${Math.round(r.frac * 100)}%"></i></div></div>`;
