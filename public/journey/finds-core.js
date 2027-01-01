// 야시장 간식 찾기 (DOM, three 없음, node 테스트 가능): 지방 야시장(night-market.js, 부산 부평깡통 매일, 전주 남부시장 금,토)이 열려 있고
// KST 19시가 넘었을 때 시장 한가운데 FIND_R 안을 걸으면 ROLL_S 초마다 FIND_P 확률로 흔한 길거리 간식 노점 하나를 '찾음'.
// 찾으면 간식 도장(저장, J 창 카드). 시장마다 하룻밤 한 번. 간식 이름은 흔한 일반 이름(상호 없음), 밤참 길(bites-core.js) 노점과 겹치지 않게 고름.
// 노점은 화면에 따로 놓지 않음(글 알림과 카드만, 그리기 0). 찾을 확률,간격은 게임 추정
// saved.finds = { snacks: { 간식 id: 처음 찾은 시각 }, nights: { 시장 id: 마지막으로 찾은 KST 날짜 } }
export const FIND_AFTER_H = 19, FIND_R = 160, ROLL_S = 20, FIND_P = .2, DT_MAX = 2;
// 처음 찾은 간식 snack, 이미 도장이 있는 간식을 또 찾으면 again, 다 모으면 all
export const FIND_REWARD = { snack: [30, 300], again: [10, 0], all: [200, 2000] };
// [id, 아이콘, 이름]
export const SNACKS = [
  ['sweetpotato', '🍠', '군고구마'],
  ['fishbread', '🐟', '붕어빵'],
  ['chestnut', '🌰', '군밤'],
  ['tteokskewer', '🍡', '떡꼬치'],
  ['chickenskewer', '🍗', '닭꼬치'],
  ['squid', '🦑', '오징어구이'],
  ['corn', '🌽', '찐 옥수수'],
  ['eggbread', '🥚', '계란빵'],
].map(([id, icon, name]) => ({ id, icon, name }));

// rnd 는 부를 때마다 Math.random 을 읽음(붙잡아 두지 않음)
export function createFinds(saved, rnd = () => Math.random()) {
  if (!saved.finds || typeof saved.finds !== 'object' || Array.isArray(saved.finds)) saved.finds = {};
  const S = saved.finds;
  if (!S.snacks || typeof S.snacks !== 'object' || Array.isArray(S.snacks)) S.snacks = {};
  if (!S.nights || typeof S.nights !== 'object' || Array.isArray(S.nights)) S.nights = {};
  let t = 0, last = null, at = null;
  // m: 지금 열려 있고 가까운 야시장(nearOpen) 또는 null, h: KST 시, day: KST 날짜, onFoot: 걷거나 달림(나는 중,운전 중,버스 아님)
  // 돌려줌: 찾은 것 { snack, market, first(처음 찾은 간식), got, n, all(이번에 다 모음) } 또는 null
  function step({ m, x, z, h, day, onFoot, now = Date.now() }) {
    const inside = m && h >= FIND_AFTER_H && onFoot && Math.hypot(m.x - x, m.z - z) < FIND_R && S.nights[m.id] !== day;
    if (!inside) { last = null; if (!m || at !== m.id) t = 0; return null; }
    if (at !== m.id) { at = m.id; t = 0; }
    t += last == null ? 0 : Math.max(0, Math.min(DT_MAX, (now - last) / 1e3));
    last = now;
    if (t < ROLL_S) return null;
    t -= ROLL_S;
    if (!(rnd() < FIND_P)) return null;
    // 아직 못 찾은 간식 먼저, 다 찾았으면 아무거나(도장은 그대로)
    const left = SNACKS.filter(s => !S.snacks[s.id]), pool = left.length ? left : SNACKS;
    const snack = pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))], first = !S.snacks[snack.id], before = progress().done;
    if (first) S.snacks[snack.id] = now;
    S.nights[m.id] = day; t = 0; last = null;
    const p = progress();
    return { snack, market: m, first, got: p.got, n: p.n, all: p.done && !before };
  }
  const progress = () => { const got = SNACKS.filter(s => S.snacks[s.id]).length; return { got, n: SNACKS.length, done: got === SNACKS.length }; };
  const found = id => !!S.snacks[id];
  const tonight = (id, day) => S.nights[id] === day;
  return { step, progress, found, tonight, get saved() { return S; } };
}
