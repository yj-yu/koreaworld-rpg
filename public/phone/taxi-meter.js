// 택시 미터: 여럿이 함께 하는 세계에서 폰 택시가 길을 실제로 달릴 때(phone.js trip.live) 달린 만큼 받는다.
//   요금표(기본요금 base, 기본거리 baseM, 거리요금 step원당 stepM)는 탄 시도의 값(lib/kr-life-economy.js calcTaxiFare, data/city-interact.json taxiRegion)을 그대로 받는다.
//   시간요금: 서울 중형택시 2023-02 고시, 시속 15.72 km 아래에서 30초마다 100원. 15.72 km/h는 131 m / 30 s이므로 느림 기준을 stepM / TIME_S로 셈한다.
//   다른 시도도 30초로 봄(추정, 시도마다 30 ~ 34초). 기본요금 구간에서도 느린 시간이 기본거리를 함께 줄이는 것으로 봄(시간거리 동시병산, 추정).
//   심야 할증 배율은 탈 때 값으로 끝까지 둠(단순화).
export const TIME_S = 30, JUMP_M = 30, GAP_S = 5;
export const newMeter = (x, z, t) => ({ x, z, t, m: 0, slowS: 0 });
// 한 틱: 달린 거리를 더한다. 한 번에 JUMP_M 넘게 뛴 것(순간이동, 청크 다시 놓기)과 GAP_S 넘게 멈춘 틱(탭이 쉼)은 세지 않는다
export function meterTick(M, x, z, t, stepM = 131) {
  const d = Math.hypot(x - M.x, z - M.z), dt = t - M.t;
  M.x = x; M.z = z; M.t = t;
  if (!(d <= JUMP_M) || !(dt > 0 && dt <= GAP_S)) return M;
  M.m += d;
  if (d / dt < stepM / TIME_S) M.slowS += dt;
  return M;
}
// 미터 요금: hopM은 길이 끊겨 건너뛴 나머지(예상 요금과 같은 셈으로 직선거리 x 1.3을 넘겨받음), k는 시계외 할증 몫(1 이상), cap은 탈 때 보여 준 예상 요금
export function meterFare({ m = 0, slowS = 0, hopM = 0 } = {}, { base = 4800, baseM = 1600, stepM = 131, step = 100, nightRate = 1, k = 1, cap = Infinity } = {}) {
  const eq = Math.max(0, m) + Math.max(0, hopM) + Math.max(0, slowS) * stepM / TIME_S;
  const steps = Math.max(0, Math.ceil((eq - baseM) / stepM));
  return Math.min(cap, Math.round((base + steps * step) * nightRate * k / 100) * 100);
}
