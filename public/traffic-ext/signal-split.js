// 줄이 긴 쪽에 초록불을 조금 더 준다(estimate). signal-plan.js가 길 모양으로 정한 배분에서 시작해, 한 주기 동안 한 차로에
// 평균 몇 대가 서 있었는지를 두 축에서 비교하고 다음 주기의 나누는 시각(L.s1)을 옮긴다. 주기 42초와 현시 순서는 그대로다.
// 바꾸는 때는 주기가 막 시작한 순간뿐이라 켜져 있던 불이 건너뛰지 않고, 건너는 사람의 시간은 MIN_S 아래로 줄지 않는다.
// 실제 신호 자리가 있는 서울 신호(L.real)만 다룬다. 서울 밖 신호는 길 그래프를 다시 만들 때 signal-plan.js가 기억한 값을 쓴다.
// 쓰는 곳: src/traffic/index.js. 시험: tests/signal-split.mjs
const CYCLE = 42, ARROW_S = 3.5;
export const MIN_S = 14.5;               // 화살표가 없는 축의 최소 몫(s): 직진과 보행 녹색 10.5초 + 황색과 전적색 4초 (signal-plan.js CROSS_S)
const GAP = .2, GAIN = 2, STEP = 4;      // 한 차로에 서 있는 차의 차이(대), 그 한 대당 옮기는 초, 한 번에 옮기는 최대 초
const SPARE = .5, BACK = 1;              // 짧은 줄이 긴 줄의 이 비율을 넘으면 내줄 시간이 없다고 본다. 돌아갈 때는 한 주기에 1초씩
const SLOW = 2, FRESH = 2, FORGET = 3;   // 서 있는 차로 볼 속도(m/s), 주기가 막 시작했다고 볼 시간(s), 줄이 없으면 처음으로 돌아가는 주기 수

const arrow = (L, ax) => L[6] & 1 && !((L.na || 0) >> ax & 1);
const least = (L, ax) => MIN_S + (arrow(L, ax) ? ARROW_S : 0);

export function createSplit({ agents, lights, laneCount }) {
  const seen = new Map(); // 신호 번호 -> { base: 계획한 s1, cyc: 마지막으로 정한 주기, q: 간선별로 선 차, idle }
  let next = 0;
  const settle = (L, r) => {
    const m = [0, 0];
    for (const [e, n] of r.q) if (n / CYCLE > m[e.ea]) m[e.ea] = n / CYCLE;
    r.idle = r.q.size ? 0 : r.idle + 1;
    r.q.clear();
    const ax = m[0] > m[1] ? 0 : 1, d = m[ax] - m[1 - ax], s = L.s1;
    // 양쪽 다 길게 섰으면 어느 쪽도 내줄 시간이 없다. 이때와 줄이 짧을 때는 계획한 배분으로 천천히 돌아간다
    if (d < GAP || m[1 - ax] > m[ax] * SPARE) { L.s1 = r.idle >= FORGET ? r.base : s + Math.max(-BACK, Math.min(BACK, r.base - s)); return; }
    const low = Math.min(least(L, 0), r.base), high = Math.max(CYCLE - least(L, 1), r.base), step = Math.min(STEP, d * GAIN);
    L.s1 = Math.max(low, Math.min(high, s + (ax ? -step : step)));
  };
  return {
    seen,
    // now: 신호 시계(s). 1초에 한 번만 센다
    update(now) {
      if (now < next && next - now < 2) return;
      next = now + 1;
      for (const a of agents) {
        const e = a.active && a.motion[1] < SLOW ? a.edge : null;
        if (!e || !(e.el >= 0) || a.bx === e.el) continue;
        const L = lights[e.el];
        if (!L?.real || !L.s1 || L[6] & 2) continue;
        let r = seen.get(e.el);
        if (!r) seen.set(e.el, r = { base: L.s1, cyc: Math.floor((now + L[4]) / CYCLE), q: new Map(), idle: 0 });
        r.q.set(e, (r.q.get(e) || 0) + 1 / laneCount(e));
      }
      for (const [id, r] of seen) {
        const L = lights[id], t = now + L[4], c = Math.floor(t / CYCLE);
        if (c === r.cyc || t - c * CYCLE > FRESH) continue;
        r.cyc = c;
        settle(L, r);
        if (r.idle >= FORGET) seen.delete(id);
      }
    },
  };
}
