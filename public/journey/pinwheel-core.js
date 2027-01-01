// 바람개비 (DOM 없음, three 없음, node 테스트 가능): 지방 도시 연날리기 자리(바닷가,호숫가,강변 공원,언덕 위 공원: kite-core kiteSites) PW_R m 안을
// 낮(KST DAY_H)에 걸을 때, 비,눈이 아니면 바람개비를 들 수 있음. 도는 빠르기는 실제 날씨 바람과 내 걸음으로 정함(물리 근사, 수치는 추정):
// - 손 높이 바람 = 날씨 10 m 바람 x ln(HAND_H / z0) / ln(10 / z0) (로그 바람 분포, 땅 거칠기 z0: 모래,물 0.0005 m, 풀밭 0.03 m, 숲 0.8 m, 그 밖 0.5 m)
// - 바람개비는 들고 선 사람의 앞을 봄. 받는 바람 = 손 높이 바람 - 내 걸음 속도(걸으면 맞바람). 앞에서 오는 성분 a(m/s, 앞에서 불면 +)
// - 뒤에서 불면 BACK_K 만큼만 거꾸로 돎. 멈춘 바람개비는 |a| 가 A_START 를 넘어야 돌기 시작하고, 돌던 것은 A_STOP 밑에서 서서히 멈춤
// - 목표 각속도 = TSR x a / R (끝 속도비 TSR: 종이 바람개비 약 1, 날개 반지름 R m), 실제 각속도는 TAU 초로 따라감, MAX_RPM 까지
// GOAL_RPM 을 HOLD_S 초 이어 돌리면(AVG_S 초 평균) 도시마다 처음 한 번 도장 +PW_XP, 도시마다 가장 빨리 돈 rpm 기록.
// saved.pinwheel = { cities: { 도시: { r: 가장 빠른 rpm, t: 처음 목표 넘긴 시각(0 = 아직) } }, holds: 든 수 }
export const PW_R = 200, DAY_H = [7, 18], HAND_H = 1.4, R = .11, TSR = 1.1, A_START = .9, A_STOP = .5, TAU = .7, BACK_K = .45, MAX_RPM = 1500;
export const GOAL_RPM = 400, HOLD_S = 2, AVG_S = .5, PW_XP = 10;
export const Z0 = { 3: .0005, 8: .0005, 2: .03, 4: .03, 1: .8 }, Z0_OTHER = .5;
export const PW_COL = [0xe8413c, 0xf2c230, 0x2f7de1, 0x3dbb5a];
const RPM = 60 / (2 * Math.PI), W_MAX = MAX_RPM / RPM;

// 손 높이 바람(m/s): 10 m 바람 u10, 서 있는 땅 coverAt 값
export const handWind = (u10, cover) => { const z0 = Z0[cover] ?? Z0_OTHER; return u10 * Math.log(HAND_H / z0) / Math.log(10 / z0); };
// 앞에서 오는 바람 성분(m/s): wind = 손 높이 바람 [x, z], vel = 내 속도 [x, z], yaw = 앞(x = sin yaw, z = cos yaw)
export const axial = (wind, vel, yaw) => -((wind[0] - vel[0]) * Math.sin(yaw) + (wind[1] - vel[1]) * Math.cos(yaw));

export function createPinwheels(saved) {
  if (!saved.pinwheel || typeof saved.pinwheel !== 'object' || Array.isArray(saved.pinwheel)) saved.pinwheel = {};
  const S = saved.pinwheel;
  if (!S.cities || typeof S.cities !== 'object' || Array.isArray(S.cities)) S.cities = {};
  for (const k of Object.keys(S.cities)) {
    const c = S.cities[k];
    if (!c || typeof c !== 'object' || !(Number.isFinite(c.r) && c.r > 0)) { delete S.cities[k]; continue; }
    S.cities[k] = { r: Math.round(c.r), t: Number.isFinite(c.t) && c.t > 0 ? c.t : 0 };
  }
  if (!Number.isInteger(S.holds) || S.holds < 0) S.holds = 0;
  let h = null;
  return {
    get held() { return h; },
    saved: S,
    // 들기: 도시 하나에서 한 번에 하나
    hold(city, now) {
      if (h || !city) return null;
      S.holds++;
      h = { city, w: 0, ang: 0, spin: false, avg: 0, run: 0, best: 0, goal: false, prev: S.cities[city]?.r || 0, t0: now };
      return h;
    },
    // dt 초 진행, a = 앞에서 오는 바람 성분. 사건: { type: 'goal', first, n }
    step(dt, a, now) {
      if (!h || !(dt > 0)) return [];
      const ev = [], eff = a >= 0 ? a : a * BACK_K, m = Math.abs(eff);
      if (!h.spin && m >= A_START) h.spin = true;
      const tgt = h.spin && m >= A_STOP ? Math.max(-W_MAX, Math.min(W_MAX, TSR * eff / R)) : 0;
      h.w += (tgt - h.w) * (1 - Math.exp(-dt / TAU));
      if (h.spin && tgt === 0 && Math.abs(h.w) < TSR * A_STOP / R / 4) { h.spin = false; h.w = 0; }
      h.ang += h.w * dt;
      const rpm = Math.abs(h.w) * RPM;
      h.avg += (rpm - h.avg) * (1 - Math.exp(-dt / AVG_S));
      if (h.avg > h.best) h.best = h.avg;
      h.run = h.avg >= GOAL_RPM ? h.run + dt : 0;
      const C = S.cities[h.city] || (h.avg >= 1 ? (S.cities[h.city] = { r: 0, t: 0 }) : null);
      if (C && h.avg > C.r) C.r = Math.round(h.avg);
      if (!h.goal && h.run >= HOLD_S) {
        h.goal = true;
        const first = !C.t; if (first) C.t = now || 1;
        ev.push({ type: 'goal', first, n: Object.values(S.cities).filter(c => c.t).length });
      }
      return ev;
    },
    get rpm() { return h ? Math.abs(h.w) * RPM : 0; },
    // 내려놓기: 이번에 가장 빨리 돈 rpm, 도시 기록을 넘겼는지
    stop() {
      if (!h) return null;
      const r = { city: h.city, best: Math.round(h.best), rec: h.best >= 50 && Math.round(h.best) > h.prev };
      h = null;
      return r;
    },
    cities() { return Object.keys(S.cities).filter(k => S.cities[k].t); },
  };
}
