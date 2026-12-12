// 장날 흥정 (DOM 없음, node 테스트 가능): 오일장 노점 가까이에서 Shift+H 로 짧은 흥정 한 장면. 정해 둔 다정한 말 두 줄(내가 묻고 상인이 답함)과
// 기념품 하나의 작은 할인(정가에서 5~12%, 500원 단위). 돈은 오가지 않음(돈 체계 그대로): 깎은 값은 보여 주기만, 장마다 처음 한 번 XP 조금.
// 같은 장, 같은 날(KST)은 같은 물건,같은 말,같은 값(장 이름 + 날짜 해시). 그날 다시 누르면 '오늘은 벌써 깎아 드렸어요'.
// 물건은 상표 없는 흔한 장터 물건. 말은 존댓말, 놀림,낮춤 없음, 한국어 문장에 ', ' 없음(영어 번역이 쉼표에서 나뉨)
export const HAGGLE_R = 6, HAGGLE_XP = 30, CUT_MIN = 0.05, CUT_MAX = 0.12, CUT_STEP = 500, LOG_MAX = 5;
// [그림 글자, 이름, 정가(원)]
export const GOODS = [
  ['🧺', '대나무 바구니', 12000], ['🍯', '꿀 한 병', 15000], ['🌰', '군밤 한 봉지', 5000], ['🧣', '손뜨개 목도리', 18000],
  ['🥢', '나무 수저 세트', 9000], ['🍡', '떡 한 팩', 6000], ['🌶️', '고춧가루 한 봉', 14000], ['🍵', '작은 찻잔', 11000],
  ['🧦', '양말 세 켤레', 6000], ['🪴', '작은 화분', 8000],
];
export const ASK = ['사장님 조금만 깎아 주실 수 있어요?', '처음 와 봤는데 조금만 깎아 주세요', '이거 하나 조금만 싸게 주실 수 있나요?', '구경 잘했어요. 조금만 빼 주실 수 있을까요?'];
export const YES = ['좋아요 이번만 깎아 드릴게요', '멀리서 오셨으니 조금 빼 드릴게요', '웃으면서 물어보시니 깎아 드려야죠', '장날이니까 조금 빼 드릴게요. 또 오세요'];
export const AGAIN = '오늘은 벌써 깎아 드렸어요. 다음 장날에 또 오세요';

// 문자열 해시(FNV-1a)
export const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
// 그날 그 장의 흥정 한 장면
export function dealFor(market, dayKey) {
  const h = hash(market + '|' + dayKey), [icon, name, price] = GOODS[h % GOODS.length];
  const f = CUT_MIN + ((h >>> 8) % 1000) / 999 * (CUT_MAX - CUT_MIN), cut = Math.max(CUT_STEP, Math.round(price * f / CUT_STEP) * CUT_STEP);
  return { icon, name, price, cut, final: price - cut, ask: ASK[(h >>> 4) % ASK.length], yes: YES[(h >>> 12) % YES.length] };
}
// 노점 자리들 [[x, z], ...] 가운데 r 안의 가장 가까운 것의 거리, 없으면 null
export function nearStall(at, x, z, r = HAGGLE_R) {
  let b = null;
  for (const [sx, sz] of at || []) { const d = Math.hypot(sx - x, sz - z); if (d <= r && (b == null || d < b)) b = d; }
  return b;
}
// saved.hag = { [장 이름]: { d: 마지막 날짜, n: 횟수 } }, saved.hagLog = [{ m, icon, name, price, final, d }] (최근 LOG_MAX)
export function createHaggle(saved) {
  if (!saved.hag || typeof saved.hag !== 'object' || Array.isArray(saved.hag)) saved.hag = {};
  if (!Array.isArray(saved.hagLog)) saved.hagLog = [];
  const H = saved.hag;
  // 돌려줌 { again } 또는 { first, ...deal }. 기록은 여기서(저장은 부르는 쪽)
  function haggle(market, dayKey) {
    const r = H[market];
    if (r?.d === dayKey) return { again: true, line: AGAIN };
    const deal = dealFor(market, dayKey), first = !r;
    H[market] = { d: dayKey, n: (r?.n || 0) + 1 };
    saved.hagLog.unshift({ m: market, icon: deal.icon, name: deal.name, price: deal.price, final: deal.final, d: dayKey });
    saved.hagLog.length = Math.min(saved.hagLog.length, LOG_MAX);
    return { first, ...deal };
  }
  const count = () => Object.keys(H).length;
  return { haggle, count, get log() { return saved.hagLog; }, get saved() { return H; } };
}
