// 종이비행기 (DOM 없음, three 없음, node 테스트 가능): 지방 도시(서울 빼고) 공원 잔디, 학교 운동장, 모래사장(coverAt 2, 4, 8)에서 걸을 때 비, 눈이 안 오고
// 바람이 너무 세지 않으면 종이비행기를 접어 던짐. '살짝'은 활공 속도 가까이 수평으로 곧게, '세게'는 빠르고 위로 던져 솟았다 출렁이며 두 배쯤 멀리 가지만
// 손이 흔들려 옆으로 더 휨(HARD_TURN 배: 나무, 건물에 박히기 쉬움).
// 날기: 세로면 활공(양력 = 속도 제곱에 비례해 활공 속도(접을 때마다 TRIM_V 사이, 느린 것은 머리가 들려 잘 돎)에서 무게와 같음, 항력 = 양력 / 활공비, 진동은 PITCH_D 로 줄어듦), 접은 솜씨(던질 때마다 조금씩
// 다른 활공비 LD, 옆으로 도는 빠르기 TURN)와 날씨 바람(땅 가까이 WIND_K 배)이 더해짐. 너무 느려지면 실속(STALL_V): 앞이 숙여져 다시 속도를 얻음.
// 끝: 땅, 건물, 물, 비, 시간(MAX_S). 던진 자리에서 잰 수평 거리로 도시마다 가장 멀리 난 거리를 남기고, 처음 GOAL_M 넘게 난 도시면 XP(도시 도장)
// 높은 데(언덕 비탈, 다리 위)에서 던지면 땅이 멀어져 더 멀리 감. 값은 모두 놀이용 추정(종이비행기 실측 아님)
// saved.plane = { cities: { 도시: { d: 가장 먼 거리 m(소수 1자리), t: 처음 GOAL_M 넘긴 시각 또는 0 } }, throws: 던진 수 }
export const G0 = 9.81, TRIM_V = [4.4, 6.4], LD = [4.2, 6.2], TURN = 0.16, HARD_TURN = 2.5, PITCH_D = 0.9, STALL_V = 1.6, HAND_Y = 1.6, MAX_S = 40, WIND_K = 0.7,
  GOAL_M = 20, PLANE_XP = 10, TOO_WINDY = 11, PLANE_COVER = new Set([2, 4, 8]), COOL_MS = 1200, STEP_S = 0.02, REST_S = 4;
// 던지기: 속도 m/s, 위로 든 각(도)
export const THROWS = { soft: { v: 6, up: -4 }, hard: { v: 11, up: 22 } };
// 종이 색(던질 때마다 하나)
export const PLANE_COL = [0xfafaf5, 0xffe7a8, 0xbfe3ff, 0xffc9d6, 0xd2f2c4];

export function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const unit = (s, k) => (hash(s + '|' + k) % 100000) / 100000;
const glideA = ld => -Math.atan(1 / ld);

export function createPlanes(saved) {
  if (!saved.plane || typeof saved.plane !== 'object' || Array.isArray(saved.plane)) saved.plane = {};
  const S = saved.plane;
  if (!S.cities || typeof S.cities !== 'object' || Array.isArray(S.cities)) S.cities = {};
  for (const k of Object.keys(S.cities)) {
    const c = S.cities[k];
    if (!c || !Number.isFinite(c.d) || c.d < 0) { delete S.cities[k]; continue; }
    if (!Number.isFinite(c.t)) c.t = 0;
  }
  if (!Number.isInteger(S.throws) || S.throws < 0) S.throws = 0;
  let p = null, last = -Infinity, n = 0;
  // 던지기: 발 자리(x, z), 발 높이 gy, 보는 쪽 dir(단위 [dx, dz]), kind 'soft' | 'hard'. 돌려줌 비행기 또는 null(날고 있음, 쉬는 중, 도시 아님)
  function toss(city, x, z, gy, dir, kind, now) {
    const T = THROWS[kind];
    if (!city || !T || p || now - last < COOL_MS) return null;
    last = now;
    const seed = `${city}|${Math.round(x)}|${Math.round(z)}|${now}`, u = k => unit(seed, k);
    const ld = LD[0] + (LD[1] - LD[0]) * u('ld'), tv = TRIM_V[0] + (TRIM_V[1] - TRIM_V[0]) * u('tv'), turn = (u('turn') - .5) * 2 * TURN * (kind === 'hard' ? HARD_TURN : 1), psi = Math.atan2(dir[1], dir[0]) + (u('aim') - .5) * .2;
    p = { id: n++, city, kind, x: x + dir[0] * .3, y: gy + HAND_Y, z: z + dir[1] * .3, x0: x, z0: z, v: T.v * (.95 + .1 * u('v')), g: T.up * Math.PI / 180, psi, ld, tv, turn,
      age: 0, gMax: 0, roll: 0, col: S.throws % PLANE_COL.length };
    S.throws++;
    return p;
  }
  // 내림: 거리 재고 기록. 돌려줌 { type: 'land', p, why, d, rec, goal? }
  function land(why) {
    const b = p, d = Math.round(Math.hypot(b.x - b.x0, b.z - b.z0) * 10) / 10, c = S.cities[b.city] ||= { d: 0, t: 0 };
    const rec = d > c.d;
    if (rec) c.d = d;
    const ev = { type: 'land', p: b, why, d, rec };
    if (d >= GOAL_M && !c.t) { c.t = Date.now(); ev.goal = { first: true, city: b.city, d, n: Object.values(S.cities).filter(v => v.t).length }; }
    p = null;
    return ev;
  }
  // 시간 dt(s) 진행. env = { wind(x, y, z) -> [wx, wy, wz] (10 m 바람), ground(x, z) -> y, blocked(x, y, z) -> bool, water(x, z) -> bool, wet: bool }.
  // 돌려줌 사건 목록: 내리면 land 하나
  function step(dt, env) {
    if (!p) return [];
    const out = [];
    let left = Math.min(Math.max(dt, 0), 1);
    while (left > 1e-9 && p) {
      const h = Math.min(STEP_S, left); left -= h;
      if (env.wet) { out.push(land('wet')); break; }
      const k = G0 / (p.tv * p.tv), L = k * p.v * p.v, g0 = glideA(p.ld);
      // 활공: 속도는 무게(경사)와 항력으로, 길 각은 양력과 무게의 차로. 출렁임은 PITCH_D 로 줄어듦
      const gw = p.g;
      p.v += (-G0 * Math.sin(p.g) - L / p.ld) * h;
      p.g += ((L - G0 * Math.cos(p.g)) / Math.max(p.v, .5) - PITCH_D * (gw - g0) * Math.min(1, p.v / p.tv)) * h;
      // 실속: 앞이 숙여짐
      if (p.v < STALL_V) { p.v = STALL_V; p.g = Math.min(p.g, -1.1); p.stalls = (p.stalls || 0) + 1; }
      p.g = Math.max(-1.45, Math.min(1.45, p.g));
      p.psi += p.turn * h;
      const w = env.wind?.(p.x, p.y, p.z) || [0, 0, 0], hv = p.v * Math.cos(p.g);
      p.x += (Math.cos(p.psi) * hv + w[0] * WIND_K) * h; p.z += (Math.sin(p.psi) * hv + w[2] * WIND_K) * h; p.y += (p.v * Math.sin(p.g) + w[1] * WIND_K * .5) * h;
      p.age += h; p.gMax = Math.max(p.gMax, p.y);
      p.roll = p.turn * 2.2 + Math.sin(p.age * 3 + p.id) * .05;
      let why = null;
      const gy = env.ground?.(p.x, p.z) ?? -Infinity;
      if (p.y <= gy) { p.y = gy; why = env.water?.(p.x, p.z) ? 'water' : 'ground'; }
      else if (env.blocked?.(p.x, p.y, p.z)) why = 'wall';
      else if (p.age >= MAX_S) why = 'time';
      if (why) out.push(land(why));
    }
    return out;
  }
  // 두고 감(차를 탐, 도시를 떠남): 거리 안 잼
  function clear() { const had = !!p; p = null; return had; }
  return { toss, step, clear, get plane() { return p; }, saved: S };
}
