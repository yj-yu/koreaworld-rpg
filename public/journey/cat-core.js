// 길고양이 (DOM 없음, three 없음, node 테스트 가능): 지방 도시(cityAt 이 잡는 도시) 길을 걸으면 SPAWN_S 초마다 SPAWN_P 확률로
// 둘레 7~11 m 빈 땅(차도,물,건물,비탈 아님: ok(x, z) 로 받음)에 길고양이 한 마리가 앉음. 천천히(SLOW 미만) PET_R 안으로 다가가면
// 친해짐(털 무늬 도감 도장, 처음이면 XP), 빨리(FAST 넘게) SPOOK_R 안으로 오면 놀라 달아남. 멀어지거나(GONE_R) LIFE_S 가 지나면 떠남.
// 털 무늬는 흔한 일반 이름(이름 붙인 고양이,상표 없음). 확률,거리는 게임 추정
// saved.cats = { coats: { 무늬 id: 처음 친해진 시각 }, cities: { 도시: 친해진 수 } }
export const SPAWN_S = 30, SPAWN_P = .25, LIFE_S = 120, GONE_R = 45, PET_R = 2.5, SPOOK_R = 6, SLOW = 2.2, FAST = 4, DT_MAX = 2, STAY_S = 6;
export const CAT_REWARD = { coat: [20, 0], all: [100, 1000] };
// [id, 이름, 몸 색, 무늬 색(머리,꼬리,귀), 발,가슴 색]
export const COATS = [
  ['cheese', '치즈 고양이', 0xe0a050, 0xc97b2c, 0xf3e3c8],
  ['mackerel', '고등어 고양이', 0x8a8f96, 0x55595f, 0xd9dadc],
  ['calico', '삼색 고양이', 0xf4efe6, 0xd98a3a, 0x2b2b2b],
  ['tuxedo', '턱시도 고양이', 0x1f1f22, 0x1f1f22, 0xf4f4f4],
  ['black', '검은 고양이', 0x18181b, 0x18181b, 0x26262a],
  ['white', '흰 고양이', 0xf6f6f2, 0xf6f6f2, 0xf0d6d6],
].map(([id, name, body, mark, paw]) => ({ id, name, body, mark, paw }));
const RINGS = [7, 9, 11];

export function createCats(saved, rnd = () => Math.random()) {
  const ok0 = saved.cats && typeof saved.cats === 'object' && !Array.isArray(saved.cats);
  if (!ok0) saved.cats = {};
  const S = saved.cats;
  for (const k of ['coats', 'cities']) if (!S[k] || typeof S[k] !== 'object' || Array.isArray(S[k])) S[k] = {};
  let acc = 0, last = null, cat = null;
  const progress = () => { const got = COATS.filter(c => S.coats[c.id]).length; return { got, n: COATS.length, done: got === COATS.length }; };
  // 놓을 자리: 처음 각도는 운, 8방향 x 3거리 가운데 ok 인 첫 자리
  function place(x, z, ok) {
    const a0 = rnd() * Math.PI * 2;
    for (const r of RINGS) for (let k = 0; k < 8; k++) {
      const a = a0 + k * Math.PI / 4, cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r;
      if (!ok || ok(cx, cz)) return [cx, cz];
    }
    return null;
  }
  // 새 고양이 무늬: 아직 못 만난 무늬를 조금 더 자주(둘 중 하나는 새 무늬에서)
  function coat() {
    const fresh = COATS.filter(c => !S.coats[c.id]);
    const pool = fresh.length && rnd() < .5 ? fresh : COATS;
    return pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))];
  }
  // o: { city, x, z, speed(m/s), onFoot, now, ok(x, z) }. 돌려줌: null 또는 { type: spawn|pet|spook|gone, cat, ... }
  function step(o) {
    const now = o.now, dt = last == null ? 0 : Math.min(DT_MAX, Math.max(0, (now - last) / 1000));
    last = now;
    if (cat) {
      const d = Math.hypot(cat.x - o.x, cat.z - o.z);
      if (cat.petAt != null) { if (now - cat.petAt > STAY_S * 1000 || d > GONE_R) { const c = cat; cat = null; return { type: 'gone', cat: c }; } return null; }
      if (!o.city || d > GONE_R || now - cat.t > LIFE_S * 1000) { const c = cat; cat = null; return { type: 'gone', cat: c }; }
      if (o.onFoot && d < SPOOK_R && o.speed > FAST) { const c = cat; cat = null; return { type: 'spook', cat: c }; }
      if (o.onFoot && d < PET_R && o.speed < SLOW) {
        cat.petAt = now;
        const first = !S.coats[cat.coat.id];
        if (first) S.coats[cat.coat.id] = now;
        S.cities[cat.city] = (Number.isInteger(S.cities[cat.city]) ? S.cities[cat.city] : 0) + 1;
        const p = progress();
        return { type: 'pet', cat, first, got: p.got, n: p.n, all: first && p.done };
      }
      return null;
    }
    if (!o.city || !o.onFoot) { acc = 0; return null; }
    acc += dt;
    if (acc < SPAWN_S) return null;
    acc = 0;
    if (rnd() >= SPAWN_P) return null;
    const at = place(o.x, o.z, o.ok);
    if (!at) return null;
    const c = coat();
    cat = { x: at[0], z: at[1], yaw: Math.atan2(o.x - at[0], o.z - at[1]), coat: c, city: o.city, t: now, petAt: null };
    return { type: 'spawn', cat };
  }
  const clear = () => { cat = null; acc = 0; };
  const met = id => !!S.coats[id];
  return { step, clear, progress, met, get cat() { return cat; }, saved: S };
}

// 앉은 고양이 상자들(몸 좌표계: +z 가 얼굴 쪽, 땅 0): [가로, 높이, 길이, x, y, z, 색 키]
export const CAT_PARTS = [
  [.2, .2, .34, 0, .14, -.02, 'body'],
  [.18, .22, .12, 0, .2, .12, 'paw'],
  [.18, .16, .15, 0, .36, .16, 'mark'],
  [.05, .07, .03, -.06, .47, .15, 'mark'],
  [.05, .07, .03, .06, .47, .15, 'mark'],
  [.045, .14, .045, -.06, .07, .17, 'paw'],
  [.045, .14, .045, .06, .07, .17, 'paw'],
  [.05, .05, .3, .1, .03, -.28, 'mark'],
];
