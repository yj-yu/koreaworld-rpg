// 주간 지역 도전 (DOM 없음, node 테스트 가능): 실제 한 주(ISO 주, KST 월요일 0시 ~ 다음 월요일 0시)마다 이미 있는 여행 기능에서 과제 3개.
// 고르기는 ISO 주 이름('2026-W50')만으로 정해짐(FNV-1a 해시 + mulberry32 섞기): 같은 주면 누구나 같은 과제, 버스 도시도 같음.
// 진행은 그 주에 새로 한 것만: 횟수 과제는 고유 열쇠(장마다 하루 한 번 등), 누적 과제는 그 주 처음 본 값과의 차이. 주가 바뀌면 다 비움
export const BUS_CITIES = ['부산', '대구', '인천', '광주', '대전', '울산'];
export const WEEK_REWARD = { task: [50, 500], all: [200, 2000] };
// [id, 아이콘, 목표, 종류('keys' 고유 열쇠 수 | 'delta' 누적값 차이 | 'value' 그 주 값)]. 모두 매주 다시 할 수 있는 것만
// (도시 퀴즈는 도시마다 한 번뿐이라 뺌, 해돋이,역 수집,버스는 주마다 비우는 따로 둔 기록으로 셈)
export const POOL = [
  ['bus', '🚌', 1, 'keys'],
  ['market', '🧺', 2, 'keys'],
  ['sun', '🌅', 1, 'keys'],
  ['night', '🏮', 1, 'keys'],
  ['trips', '🧳', 50, 'delta'],
  ['post', '📮', 2, 'delta'],
  ['tour', '🗺️', 1, 'value'],
  ['metro', '🚇', 5, 'keys'],
];

// KST 기준 ISO 주: { key, start(월요일 0시 KST, ms), end(다음 월요일), endDate [y, m, d] (새 과제가 나오는 KST 날짜) }
export function isoWeek(now = Date.now()) {
  const k = new Date(now + 9 * 36e5), day = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()), D = 864e5;
  const dow = (new Date(day).getUTCDay() + 6) % 7, mon = day - dow * D, thu = mon + 3 * D, y = new Date(thu).getUTCFullYear();
  const j4 = Date.UTC(y, 0, 4), w1 = j4 - ((new Date(j4).getUTCDay() + 6) % 7) * D, w = 1 + Math.round((mon - w1) / (7 * D));
  const nx = new Date(mon + 7 * D);
  return { key: `${y}-W${String(w).padStart(2, '0')}`, year: y, week: w, start: mon - 9 * 36e5, end: mon + 7 * D - 9 * 36e5, endDate: [nx.getUTCFullYear(), nx.getUTCMonth() + 1, nx.getUTCDate()] };
}
const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h; };
const mulberry = a => () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// 그 주의 과제 3개(서로 다름)와 버스 도시
export function pickWeek(key, pool = POOL, n = 3) {
  const r = mulberry(fnv(key)), ids = pool.map(p => p[0]);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  return { ids: ids.slice(0, n), city: BUS_CITIES[Math.floor(r() * BUS_CITIES.length)] };
}

// saved.week = { key, ids, city, base: { id: 처음 값 }, keys: { id: [열쇠] }, val: { id: 값 }, done: { id: 시각 }, all, sub: { 과제별 내부 상태(해돋이 도장 등) } }
export function createWeekly(saved, pool = POOL) {
  const P = new Map(pool.map(p => [p[0], { id: p[0], icon: p[1], goal: p[2], kind: p[3] }]));
  let W = saved.week && typeof saved.week === 'object' && !Array.isArray(saved.week) ? saved.week : null;
  // 주가 바뀌었으면 새로. 돌려줌 true = 새 주 또는 빠진 기록 칸 복구
  function sync(now = Date.now()) {
    const wk = isoWeek(now);
    if (W && W.key === wk.key && Array.isArray(W.ids)) {
      // Older codes can omit empty progress maps. Keep the selected tasks
      // and completed stamps while making the next mark/report safe.
      let changed = false;
      for (const key of ['base', 'keys', 'val', 'done', 'sub']) {
        if (W[key] == null) { W[key] = {}; changed = true; }
      }
      return changed;
    }
    const pk = pickWeek(wk.key, pool);
    W = saved.week = { key: wk.key, ids: pk.ids, city: pk.city, base: {}, keys: {}, val: {}, done: {}, all: 0, sub: {} };
    return true;
  }
  const active = id => !!W && P.has(id) && W.ids.includes(id);
  const count = id => { const t = P.get(id); if (!t || !W) return 0; return t.kind === 'keys' ? (W.keys[id] || []).length : t.kind === 'delta' ? W.val[id] ?? 0 : W.val[id] ?? 0; };
  // 과제 하나를 진행하고, 이번에 끝난 것이면 { task, all } 돌려줌
  function finish(id, now) {
    const t = P.get(id); if (W.done[id] || count(id) < t.goal) return null;
    W.done[id] = now; const all = W.ids.every(i => W.done[i]); if (all) W.all = now;
    return { task: t, all };
  }
  // keys: 고유 열쇠 하나 더함
  function mark(id, key, now = Date.now()) {
    if (!active(id) || P.get(id).kind !== 'keys') return null;
    const a = W.keys[id] || (W.keys[id] = []);
    if (a.includes(key) || W.done[id]) return null;
    a.push(String(key));
    return finish(id, now);
  }
  // delta: 누적값(처음 본 값을 기준으로), value: 그 주 값 그대로
  function report(id, v, now = Date.now()) {
    if (!active(id) || !Number.isFinite(v)) return null;
    const t = P.get(id);
    if (t.kind === 'delta') { if (!(id in W.base)) W.base[id] = v; W.val[id] = Math.max(0, v - W.base[id]); }
    else if (t.kind === 'value') W.val[id] = Math.max(W.val[id] || 0, v);
    else return null;
    return finish(id, now);
  }
  const tasks = () => (W ? W.ids.filter(id => P.has(id)).map(id => ({ ...P.get(id), got: Math.min(count(id), P.get(id).goal), done: !!W.done[id] })) : []);
  const sub = k => (W.sub[k] && typeof W.sub[k] === 'object' ? W.sub[k] : (W.sub[k] = {}));
  return { sync, active, mark, report, tasks, sub, get state() { return W; }, get saved() { return saved; } };
}
