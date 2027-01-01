// 비눗방울 (DOM 없음, three 없음, node 테스트 가능): 지방 도시(서울 빼고) 공원 잔디,학교 운동장(coverAt 2,4)에서 비,눈이 안 오고 바람이 너무 세지 않을 때
// 비눗방울을 불어 날림. 한 번 불면 방울 PUFF 개가 입 높이(MOUTH_Y)에서 보는 쪽으로 퍼져 나가고, 곧 바람(날씨 getWindVector 의 10 m 바람에 땅 가까이라 WIND_K 배)을 따라감.
// 방울은 천천히 가라앉으며(SINK) 흔들리고, 수명(LIFE_S, 큰 방울일수록 짧음)이 다하거나 땅,건물에 닿거나 비,눈이 오면 터짐.
// 터질 때 분 자리에서 잰 수평 거리로 도시마다 가장 멀리 간 거리를 남기고, 처음 GOAL_M 넘게 간 도시면 XP(도시 도장)
// saved.bubble = { cities: { 도시: { d: 가장 먼 거리 m(소수 1자리), t: 처음 GOAL_M 넘긴 시각 또는 0 } }, puffs: 분 수 }
export const PUFF = 7, MAX_LIVE = 28, COOL_MS = 900, MOUTH_Y = 1.45, R_MIN = .04, R_MAX = .16, LIFE_S = [5, 16], SINK = .06, WIND_K = .55, DRAG = 1.6, WOBBLE = .35,
  GOAL_M = 20, BUBBLE_XP = 10, TOO_WINDY = 9, BUBBLE_COVER = new Set([2, 4]), POP_S = .2, STEP_S = .05;
// 무지개 빛 엷은 색(방울마다 하나)
export const BUBBLE_COL = [0xd8f0ff, 0xffe0f4, 0xe8ffe0, 0xfff4d0, 0xe4e0ff];

export function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const unit = (s, k) => (hash(s + '|' + k) % 100000) / 100000;

// 방울 수명(s): 작은 방울이 오래 감. u(0..1)로 같은 크기에서도 조금씩 다름
export const lifeOf = (r, u) => (LIFE_S[1] + (LIFE_S[0] - LIFE_S[1]) * (r - R_MIN) / (R_MAX - R_MIN)) * (.7 + .6 * u);

export function createBubbles(saved) {
  if (!saved.bubble || typeof saved.bubble !== 'object' || Array.isArray(saved.bubble)) saved.bubble = {};
  const S = saved.bubble;
  if (!S.cities || typeof S.cities !== 'object' || Array.isArray(S.cities)) S.cities = {};
  for (const k of Object.keys(S.cities)) { const c = S.cities[k]; if (!c || !Number.isFinite(c.d) || c.d < 0) delete S.cities[k]; else if (!Number.isFinite(c.t)) c.t = 0; }
  if (!Number.isInteger(S.puffs) || S.puffs < 0) S.puffs = 0;
  let live = [], run = null, lastBlow = -Infinity, n = 0;
  // 불기: 발 자리(x, z), 땅 높이 gy, 보는 쪽 dir(단위 [dx, dz]). 돌려줌 { type: 'blow', n } 또는 null(쉬는 중, 도시 아님)
  function blow(city, x, z, gy, dir, now) {
    if (!city || now - lastBlow < COOL_MS) return null;
    lastBlow = now;
    if (!run || !live.length) run = { city, best: 0, startBest: S.cities[city]?.d || 0 };
    const seed = `${city}|${Math.round(x)}|${Math.round(z)}|${now}`, a0 = Math.atan2(dir[1], dir[0]), mx = x + dir[0] * .35, mz = z + dir[1] * .35;
    for (let i = 0; i < PUFF; i++) {
      const u = k => unit(seed, k + i), r = R_MIN + (R_MAX - R_MIN) * u('r') ** 1.5, a = a0 + (u('a') - .5), sp = 1.2 + u('s') * .8;
      live.push({ id: n++, city, x: mx, y: gy + MOUTH_Y, z: mz, x0: x, z0: z, vx: Math.cos(a) * sp, vy: .15 + u('v') * .2, vz: Math.sin(a) * sp, r, age: 0, life: lifeOf(r, u('l')), ph: u('p') * Math.PI * 2, col: i % BUBBLE_COL.length });
    }
    // 너무 많으면 오래된 방울부터 그냥 사라짐(거리 안 잼)
    if (live.length > MAX_LIVE) live = live.slice(-MAX_LIVE);
    S.puffs++;
    return { type: 'blow', n: PUFF };
  }
  // 터짐: 거리 재고 기록. 돌려줌 { type: 'pop', b, why, d, goal? }
  function pop(b, why) {
    const d = Math.round(Math.hypot(b.x - b.x0, b.z - b.z0) * 10) / 10, c = S.cities[b.city] ||= { d: 0, t: 0 };
    if (run && b.city === run.city && d > run.best) run.best = d;
    if (d > c.d) c.d = d;
    const ev = { type: 'pop', b, why, d };
    if (d >= GOAL_M && !c.t) { c.t = Date.now(); ev.goal = { first: true, city: b.city, d, n: Object.values(S.cities).filter(v => v.t).length }; }
    return ev;
  }
  // 시간 dt(s) 진행. env = { wind(x, y, z) -> [wx, wy, wz] (10 m 바람), ground(x, z) -> y, blocked(x, y, z) -> bool, wet: bool }.
  // 돌려줌 사건 목록: pop 들, 마지막 방울이 터지면 { type: 'done', best, rec, city }
  function step(dt, env) {
    if (!live.length) return [];
    const out = [];
    let left = Math.min(Math.max(dt, 0), 1);
    while (left > 1e-9 && live.length) {
      const h = Math.min(STEP_S, left); left -= h;
      const k = Math.min(1, DRAG * h), keep = [];
      for (const b of live) {
        if (env.wet) { out.push(pop(b, 'wet')); continue; }
        const w = env.wind?.(b.x, b.y, b.z) || [0, 0, 0];
        b.vx += (w[0] * WIND_K - b.vx) * k; b.vz += (w[2] * WIND_K - b.vz) * k; b.vy += (w[1] * WIND_K * .5 - SINK - b.vy) * k;
        // 흔들림: 방울마다 다른 위상
        const s = b.age * 2.3 + b.ph;
        b.x += (b.vx + Math.cos(s) * WOBBLE) * h; b.z += (b.vz + Math.sin(s * 1.3) * WOBBLE) * h; b.y += (b.vy + Math.sin(s * .7) * WOBBLE * .4) * h;
        b.age += h;
        let why = null;
        if (b.age >= b.life) why = 'life';
        else if (b.y - b.r <= (env.ground?.(b.x, b.z) ?? -Infinity)) why = 'ground';
        else if (env.blocked?.(b.x, b.y, b.z)) why = 'wall';
        if (why) out.push(pop(b, why)); else keep.push(b);
      }
      live = keep;
    }
    if (!live.length && run) { out.push({ type: 'done', best: run.best, rec: run.best > run.startBest, city: run.city }); run = null; }
    return out;
  }
  // 두고 감(차를 탐, 도시를 떠남): 거리 안 잼
  function clear() { const had = live.length; live = []; run = null; return had; }
  return { blow, step, clear, get live() { return live; }, get run() { return run; }, saved: S };
}
