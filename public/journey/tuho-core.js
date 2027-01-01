// 투호 (DOM 없음, three 없음, node 테스트 가능): 지방 도시 명소(city-data 종류 l) TH_R m 안 마당에서 항아리를 앞 POT_D m 에 놓고 화살 ARROWS 개를 던짐.
// 방향은 보는 쪽(카메라), 세기는 흔들리는 힘 막대(시각만으로 정함: powerAt)를 누른 순간. 화살은 손(HAND_H m)에서 ANG 도로 나가
// 중력과 공기 저항(바람에 대한 상대 속도의 제곱, 계수 K: 화살 질량,면적 추정)을 받으며 날아감(DT 초 적분). 바람은 손 높이 바람(pinwheel-core handWind).
// 내려오다 항아리 입 높이(POT_H)를 지날 때 입 가운데에서 MOUTH_R 안이면 입(1점), 두 귀(입 옆 EAR_OFF m, 높이 EAR_H, 반지름 EAR_R) 안이면 귀(2점).
// 다 던지면 점수, 도시마다 가장 높은 점수, 처음 GOAL 점 넘긴 도시 +TH_XP. 항아리,화살 크기와 점수 규칙은 놀이용 추정(옛 투호 규칙을 줄임).
// saved.tuho = { cities: { 도시: { s: 가장 높은 점수, t: 처음 목표 넘긴 시각(0 = 아직) } }, games: 놀이 수 }
export const TH_R = 120, DAY_H = [8, 18], POT_D = 3, POT_H = .45, MOUTH_R = .085, EAR_OFF = .14, EAR_H = .4, EAR_R = .035, ARROW_R = .004;
export const HAND_H = 1.25, ANG = 40, V_MIN = 4, V_MAX = 5.8, PERIOD_MS = 2200, K = .02, G = 9.81, DT = 1 / 240, MAX_T = 3;
export const ARROWS = 10, GOAL = 4, TH_XP = 10, AIM_MAX = 25, LEAVE_M = 15;

// 힘 막대(0..1)와 그때 화살 빠르기(m/s): 막대는 PERIOD_MS 마다 한 번 오르내림, t0 = 놀이 시작 시각
export const meterAt = (now, t0) => .5 - .5 * Math.cos(2 * Math.PI * (((now - t0) % PERIOD_MS + PERIOD_MS) % PERIOD_MS) / PERIOD_MS);
export const speedOf = m => V_MIN + (V_MAX - V_MIN) * m;

// 날기: 손 [x, y, z], 방향 단위 [dx, dz], 빠르기 v, 바람 [wx, wz](m/s). 항아리 { x, y(땅), z, ex, ez(귀 쪽 단위) }
// 돌려줌: { hit: 'mouth' | 'ear' | null, pts, path: [[x, y, z]...](1/60 초마다), at: [x, y, z] 끝, vel: 끝 속도, long, side(입 높이에서 항아리 기준 앞뒤,좌우 m) }
export function fly(hand, dir, v, wind, pot) {
  const a = ANG * Math.PI / 180, c = Math.cos(a);
  let x = hand[0], y = hand[1], z = hand[2], vx = dir[0] * v * c, vy = v * Math.sin(a), vz = dir[1] * v * c, t = 0, k = 0;
  const path = [[x, y, z]], my = pot.y + POT_H, ey = pot.y + EAR_H, step = Math.round(1 / 60 / DT);
  let res = null, miss = null;
  while (t < MAX_T) {
    const rx = vx - wind[0], rz = vz - wind[1], s = Math.hypot(rx, vy, rz);
    const nvx = vx - K * s * rx * DT, nvy = vy - (G + K * s * vy) * DT, nvz = vz - K * s * rz * DT;
    const nx = x + nvx * DT, ny = y + nvy * DT, nz = z + nvz * DT;
    // 입,귀 높이를 내려오며 지남: 그 자리를 이어 구함
    for (const [h, kind] of [[my, 'mouth'], [ey, 'ear']]) {
      if (res || (kind === 'mouth' && miss) || !(y >= h && ny < h && nvy < 0)) continue;
      const f = (y - h) / (y - ny), px = x + (nx - x) * f, pz = z + (nz - z) * f, ox = px - pot.x, oz = pz - pot.z;
      if (kind === 'mouth') {
        const fwd = dir[0] * ox + dir[1] * oz, sd = dir[0] * oz - dir[1] * ox;
        if (Math.hypot(ox, oz) <= MOUTH_R - ARROW_R) res = { hit: 'mouth', pts: 1, at: [px, h, pz] };
        else miss = { long: fwd, side: sd };
      } else for (const e of [1, -1]) if (!res && Math.hypot(ox - e * pot.ex * EAR_OFF, oz - e * pot.ez * EAR_OFF) <= EAR_R - ARROW_R) res = { hit: 'ear', pts: 2, at: [px, h, pz] };
    }
    if (res) { path.push(res.at); return { ...res, path, vel: [nvx, nvy, nvz] }; }
    x = nx; y = ny; z = nz; vx = nvx; vy = nvy; vz = nvz; t += DT;
    if (++k % step === 0) path.push([x, y, z]);
    // 땅에 닿음(항아리 몸통에 맞으면 그 옆 땅에 떨어진 것으로 셈)
    if (y <= pot.y) { path.push([x, pot.y, z]); return { hit: null, pts: 0, long: miss?.long ?? 0, side: miss?.side ?? 0, path, at: [x, pot.y, z], vel: [vx, vy, vz], short: !miss }; }
  }
  return { hit: null, pts: 0, long: 0, side: 0, path, at: [x, y, z], vel: [vx, vy, vz] };
}

export function createTuho(saved) {
  if (!saved.tuho || typeof saved.tuho !== 'object' || Array.isArray(saved.tuho)) saved.tuho = {};
  const S = saved.tuho;
  if (!S.cities || typeof S.cities !== 'object' || Array.isArray(S.cities)) S.cities = {};
  for (const k of Object.keys(S.cities)) {
    const c = S.cities[k];
    if (!c || typeof c !== 'object' || !(Number.isInteger(c.s) && c.s >= 0)) { delete S.cities[k]; continue; }
    S.cities[k] = { s: c.s, t: Number.isFinite(c.t) && c.t > 0 ? c.t : 0 };
  }
  if (!Number.isInteger(S.games) || S.games < 0) S.games = 0;
  let g = null;
  return {
    get game() { return g; },
    saved: S,
    // 놀이 시작: 항아리 자리 { x, y, z }, 던지는 쪽 [dx, dz](귀는 그 옆)
    start(city, pot, dir, now) {
      if (g || !city || !pot) return null;
      S.games++;
      g = { city, pot: { x: pot.x, y: pot.y, z: pot.z, ex: -dir[1], ez: dir[0] }, t0: now, left: ARROWS, pts: 0, arrows: [], prev: S.cities[city]?.s ?? -1 };
      return g;
    },
    // 던지기: 손 자리, 보는 쪽, 바람. 돌려줌: fly 결과 + 사건(끝나면 { end, rec, goal: { first, n } })
    throw(hand, dir, wind, now) {
      if (!g || g.left <= 0) return null;
      const m = meterAt(now, g.t0), r = fly(hand, dir, speedOf(m), wind, g.pot);
      g.left--; g.pts += r.pts; r.meter = m; g.arrows.push(r);
      if (g.left === 0) {
        const C = S.cities[g.city] || (S.cities[g.city] = { s: 0, t: 0 }), rec = g.pts > Math.max(0, g.prev);
        if (g.pts > C.s) C.s = g.pts;
        let goal = null;
        if (g.pts >= GOAL) { const first = !C.t; if (first) C.t = now || 1; goal = { first, n: Object.values(S.cities).filter(c => c.t).length }; }
        r.end = { pts: g.pts, rec, goal, city: g.city };
        g = null;
      }
      return r;
    },
    // 그만두기(기록 안 함)
    clear() { const had = !!g; g = null; return had; },
    cities() { return Object.keys(S.cities).filter(k => S.cities[k].t); },
  };
}
