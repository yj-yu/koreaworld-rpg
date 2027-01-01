// 메아리(야호) (DOM 없음, three 없음, 소리 없음, node 테스트 가능): 지방 도시 숲, 모래사장이나 둘레보다 높은 데(언덕 위)에서 '야호'를 외치면
// 둘레 산비탈과 건물 벽에 부딪혀 돌아오는 메아리를 땅 높이로 셈. 입(발 + MOUTH_Y)에서 수평으로 RAYS 방향, NEAR_M ~ FAR_M 을 STEP_M 씩 나가며
// 땅(또는 건물 지붕) 높이가 귀 높이 + EAR_TOL 까지 올라와 앞을 막는 첫 자리를 반사면으로 봄. 돌아오는 때 = 2d / 소리 빠르기(343 m/s),
// 크기 = 반사 정도(맞은 자리 비탈 가파름(앞뒤,좌우 SLOPE_W m) x SLOPE_K, 1 까지 x 마주 보는 정도의 네제곱(비스듬하면 딴 데로 튐)) x REF_M / (REF_M + 2d)(퍼지며 줄어듦).
// 지방 지형은 매끈해서(비탈 기울기 0.08 ~ 0.15, 봉우리 낮아짐) 기울기 0.25 면 다 튕김(SLOPE_K 4). 가파름은 그쪽으로 선 땅의 오르막을 뺀 만큼(같은 비탈에 서서
// 올려다보면 소리가 비탈을 스쳐 안 돌아옴). 건물 벽은 맞은 자리 반 칸 앞에서 잰 기울기(벽 안은 평평)라 마주 보면 1. 크기 MIN_GAIN 넘는 것만, 더 센 메아리와 GAP_S 초 넘게 떨어진 것만, 많아야 MAX_ECHO 개.
// 처음 GOAL_M 넘게 먼 데서 돌아온 메아리가 들린 도시면 XP(도시 도장). 값은 놀이용 추정(실제 음향 계산 아님: 땅 흡음, 나무, 바람 무시)
// saved.echo = { cities: { 도시: { d: 가장 먼 메아리 m, n: 한 번에 가장 많은 메아리 수, t: 처음 GOAL_M 넘긴 시각 또는 0 } }, shouts: 외친 수 }
export const SOUND = 343, RAYS = 32, NEAR_M = 30, FAR_M = 2500, STEP_M = 10, MOUTH_Y = 1.6, EAR_TOL = 2, SLOPE_W = 15, SLOPE_K = 4, REF_M = 300, MIN_GAIN = 0.05,
  GAP_S = 0.18, MAX_ECHO = 4, GOAL_M = 250, ECHO_XP = 10, COOL_MS = 3000, ECHO_COVER = new Set([1, 8]), RISE_LOOK = 300, HILL_M = 8;
// 8 방위(북 = -z, 동 = +x)
export const DIRS = ['북쪽', '북동쪽', '동쪽', '남동쪽', '남쪽', '남서쪽', '서쪽', '북서쪽'];
export const dirName = (dx, dz) => DIRS[((Math.round(Math.atan2(dx, -dz) / (Math.PI / 4)) % 8) + 8) % 8];

// 언덕 위인가: 발 땅이 RISE_LOOK m 둘레 8곳 땅 평균보다 HILL_M 넘게 높음
export function prominence(x, z, ground) {
  const g0 = ground(x, z); let s = 0;
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; s += ground(x + Math.cos(a) * RISE_LOOK, z + Math.sin(a) * RISE_LOOK); }
  return g0 - s / 8;
}

// 메아리 찾기: ground(x, z) -> 땅 높이, solid(x, z) -> 건물 지붕 높이 또는 -Infinity(없으면 땅만). 돌려줌 [{ d, delay, gain, dx, dz, dir, wall }] (센 순)
export function echoesAt(x, z, ground, solid = null) {
  const g0 = ground(x, z), ear = g0 + MOUTH_Y, found = [];
  for (let r = 0; r < RAYS; r++) {
    const a = r * 2 * Math.PI / RAYS, dx = Math.sin(a), dz = -Math.cos(a), up = Math.max(0, (ground(x + dx * SLOPE_W, z + dz * SLOPE_W) - ground(x - dx * SLOPE_W, z - dz * SLOPE_W)) / (2 * SLOPE_W));
    for (let d = NEAR_M; d <= FAR_M; d += STEP_M) {
      const px = x + dx * d, pz = z + dz * d, gh = ground(px, pz), bh = solid ? solid(px, pz) : -Infinity, h = Math.max(gh, bh);
      if (h >= ear + EAR_TOL) {
        const wall = bh > gh, H = (u, v) => Math.max(ground(u, v), solid ? solid(u, v) : -Infinity), w = wall ? STEP_M : SLOPE_W;
        const cx = wall ? px - dx * STEP_M / 2 : px, cz = wall ? pz - dz * STEP_M / 2 : pz;
        const gx = (H(cx + w, cz) - H(cx - w, cz)) / (2 * w), gz = (H(cx, cz + w) - H(cx, cz - w)) / (2 * w), gm = Math.hypot(gx, gz);
        const al = gm > 0 ? Math.max(0, (gx * dx + gz * dz) / gm) : 0;
        const refl = Math.min(1, Math.max(0, gm - up) * SLOPE_K) * al ** 4, gain = refl * REF_M / (REF_M + 2 * d);
        if (gain >= MIN_GAIN) found.push({ d, delay: 2 * d / SOUND, gain: Math.min(1, gain), dx, dz, dir: dirName(dx, dz), wall });
        break; // 막힘: 그 뒤는 안 들림
      }
    }
  }
  found.sort((p, q) => q.gain - p.gain);
  const out = [];
  for (const e of found) { if (out.length >= MAX_ECHO) break; if (out.every(o => Math.abs(o.delay - e.delay) > GAP_S)) out.push(e); }
  return out.sort((p, q) => p.delay - q.delay);
}

export function createEcho(saved) {
  if (!saved.echo || typeof saved.echo !== 'object' || Array.isArray(saved.echo)) saved.echo = {};
  const S = saved.echo;
  if (!S.cities || typeof S.cities !== 'object' || Array.isArray(S.cities)) S.cities = {};
  for (const k of Object.keys(S.cities)) {
    const c = S.cities[k];
    if (!c || !Number.isFinite(c.d) || c.d < 0) { delete S.cities[k]; continue; }
    if (!Number.isInteger(c.n) || c.n < 0) c.n = 0;
    if (!Number.isFinite(c.t)) c.t = 0;
  }
  if (!Number.isInteger(S.shouts) || S.shouts < 0) S.shouts = 0;
  let last = -Infinity;
  // 외치기: 돌려줌 { echoes, far, rec, goal? } 또는 null(쉬는 중, 도시 아님)
  function shout(city, x, z, ground, solid, now) {
    if (!city || now - last < COOL_MS) return null;
    last = now; S.shouts++;
    const echoes = echoesAt(x, z, ground, solid), far = echoes.reduce((m, e) => Math.max(m, e.d), 0), c = S.cities[city] ||= { d: 0, n: 0, t: 0 };
    const rec = far > c.d;
    if (rec) c.d = far;
    if (echoes.length > c.n) c.n = echoes.length;
    const ev = { echoes, far, rec };
    if (far >= GOAL_M && !c.t) { c.t = Date.now(); ev.goal = { first: true, city, d: far, n: Object.values(S.cities).filter(v => v.t).length }; }
    return ev;
  }
  return { shout, saved: S };
}
