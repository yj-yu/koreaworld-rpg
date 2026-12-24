// 레벨과 선물 (docs/GOD-BODY.md): 레벨 계산은 이 파일 한 곳에서만 한다. DOM을 쓰지 않아 어디서든 불러 쓰고 node로 시험한다.
//   레벨이 하나 오를 때마다 신은 선물 하나를 고른다. 선물은 신의 것이라 몸을 바꿔도 따라온다(window.__god.s.gf = { 선물: 단계 }).
//   고르지 않은 수는 따로 저장하지 않는다: 레벨 - 1 - 고른 단계의 합. 그래서 예전부터 하던 사람도 그동안의 몫을 그대로 받는다.
export const STEP_XP = 150; // Lv.n이 되는 데 필요한 경험치 = 150 x (n - 1)^2
export const levelOf = xp => Math.floor(Math.sqrt(Math.max(0, +xp || 0) / STEP_XP)) + 1;
export const xpFor = lv => STEP_XP * (lv - 1) ** 2;
/** 지금 레벨, 이 레벨의 시작과 다음 레벨 경험치, 막대 %, 칭호 */
export function levelInfo(xp) {
  const lv = levelOf(xp), from = xpFor(lv), to = xpFor(lv + 1);
  return { lv, from, to, pct: Math.round((Math.max(0, +xp || 0) - from) / (to - from) * 100), title: titleOf(lv) };
}
// [이 레벨부터, 칭호]. 1 ~ 7은 예전 그대로
export const TITLES = [[1, '서울 새내기'], [2, '동네 탐험가'], [3, '골목 여행자'], [4, '도시 탐험가'], [5, '서울 가이드'], [6, '서울 마스터'], [7, '전국 유랑자'],
  [9, '길 위의 신'], [11, '골목의 수호신'], [13, '바람을 타는 신'], [16, '인연을 잇는 신'], [20, '도시를 지키는 신'], [25, '온 나라의 신']];
export const titleOf = lv => TITLES.reduce((t, r) => lv >= r[0] ? r[1] : t, TITLES[0][1]);

// 선물: [id, 아이콘, 이름, 최대 단계, 한 단계의 몫, 설명({v} = 지금까지 모인 몫)]
export const GIFTS = [
  ['wish', '🙏', '소원의 기쁨', 3, 25, '소원을 이루면 경험치 +{v}%'],
  ['ripple', '🌊', '넓은 파문', 3, 25, '마음이 번질 확률 +{v}%'],
  ['tip', '💰', '손님 복', 3, 25, '일하고 받는 팁 +{v}%'],
  ['door', '🔔', '열리는 문', 3, 15, '모르는 사람도 문을 열어 줄 확률 +{v}%p'],
  ['small', '⭐', '작은 소원 하나 더', 2, 1, '한 번에 뜨는 작은 소원 +{v}개'],
  ['sight', '💗', '멀리 보는 눈', 3, 50, '마음 보기 거리 +{v}m'],
  ['combo', '🔥', '식지 않는 손', 3, 4, '연속으로 일하는 시간 +{v}분'],
  ['body', '🍙', '든든한 몸', 3, 15, '깃든 몸이 덜 배고프고 덜 지침 -{v}%'],
];
const steps = gf => GIFTS.reduce((a, g) => a + Math.min(g[3], Math.max(0, Math.floor(+gf?.[g[0]] || 0))), 0);
export const MAX_STEPS = GIFTS.reduce((a, g) => a + g[3], 0);
export const giftText = (g, n) => [g[5], g[4] * n];
/** 아직 고르지 않은 선물 수 */
export const unspent = (xp, gf) => Math.max(0, Math.min(MAX_STEPS, levelOf(xp) - 1) - steps(gf));
/** 이번에 고를 수 있는 선물 셋. 고른 수로 정해져서 창을 닫았다 열어도 같다. 처음 셋은 바로 티가 나는 것 */
export function offer(gf) {
  const n = steps(gf), out = [], order = ['wish', 'tip', 'sight', 'door', 'combo', 'body', 'ripple', 'small'];
  for (let i = 0; i < order.length && out.length < 3; i++) {
    const g = GIFTS.find(g => g[0] === order[(n * 3 + i) % order.length]);
    if ((+gf?.[g[0]] || 0) < g[3]) out.push(g);
  }
  return out;
}
const own = () => globalThis.__god?.s?.gf;
/** 지금 받은 몫 (단계 x 한 단계의 몫). 안 받았으면 0. 효과를 쓰는 곳은 이것만 부른다 */
export function giftOf(id, gf = own()) {
  const g = GIFTS.find(g => g[0] === id);
  return g ? Math.min(g[3], Math.max(0, Math.floor(+gf?.[id] || 0))) * g[4] : 0;
}
/** 경험치에 '소원의 기쁨'을 더한다 */
export const wishXp = xp => Math.round(xp * (1 + giftOf('wish') / 100));
/** 고르기: 몫이 남아 있고 다 차지 않았을 때만 */
export function take(id, xp, god = globalThis.__god) {
  const g = GIFTS.find(g => g[0] === id), s = god?.s; if (!g || !s) return false;
  const gf = s.gf && typeof s.gf === 'object' ? s.gf : (s.gf = {});
  if ((+gf[id] || 0) >= g[3] || !unspent(xp, gf)) return false;
  gf[id] = Math.floor(+gf[id] || 0) + 1; god.sv?.(); return true;
}
